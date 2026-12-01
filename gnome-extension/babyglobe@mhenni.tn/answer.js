// Moteur de réponses (GJS) : recherche Wikipédia, reformulation par Gemini, DeepSeek ou Claude si une clé est configurée.
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';

// Wikimedia exige un User-Agent identifiable : sans lui, les requêtes sont plus vite limitées (HTTP 429).
const UA = 'BabyGlobeCompagnon/0.3 (extension GNOME personnelle; compagnon de bureau Wikimedia)';
const HISTORY_TURNS = 3;

const SYSTEM = `Tu es Baby Globe, la mascotte des 25 ans de Wikipédia, compagnon de bureau d'un contributeur Wikimedia.
Tu réponds aux questions sur Wikipédia et les projets Wikimedia (Commons, Wikidata, Wikisource, Wiktionnaire, Wikivoyage, Wikiquote, Wikibooks, Wikinews, Wikiversité, Wikispecies, Meta, MediaWiki, la Wikimedia Foundation), sur la contribution et les licences libres.
Règles : réponds en français, en 4 phrases courtes au maximum, ton amical. Texte brut uniquement : pas de Markdown, pas de titres, pas de gras.
Appuie-toi sur les extraits fournis. Si tu ne sais pas, dis-le. N'invente jamais de chiffre, de date ou de source.
Si la question sort du monde Wikimedia, réponds brièvement et ramène gentiment la discussion vers les projets Wikimedia.`;

export class Answerer {
    constructor() {
        this._session = new Soup.Session({user_agent: UA, timeout: 45, idle_timeout: 45});
        this._cancellable = null;
        this._history = [];   // [{q, a}] derniers échanges, pour les questions de suite
    }

    destroy() {
        this._cancellable?.cancel();
        this._session?.abort();
        this._session = null;
    }

    resetHistory() {
        this._history = [];
    }

    _request(method, url, headers = {}, body = null) {
        return new Promise((resolve, reject) => {
            if (!this._session) {
                reject(new Error('extension arrêtée'));
                return;
            }
            const msg = Soup.Message.new(method, url);
            if (!msg) {
                reject(new Error('URL invalide'));
                return;
            }
            for (const [k, v] of Object.entries(headers))
                msg.request_headers.append(k, v);
            if (body !== null) {
                const bytes = new GLib.Bytes(new TextEncoder().encode(body));
                msg.set_request_body_from_bytes('application/json', bytes);
            }
            this._session.send_and_read_async(msg, GLib.PRIORITY_DEFAULT, this._cancellable, (s, res) => {
                try {
                    const bytes = s.send_and_read_finish(res);
                    let status = 0;
                    try {
                        status = msg.get_status();
                    } catch (_e) {
                        status = msg.status_code ?? 0;   // code absent de l'énumération Soup (ex. 429)
                    }
                    const text = new TextDecoder().decode(bytes.get_data() ?? new Uint8Array());
                    if (status < 200 || status >= 300) {
                        let detail = '';
                        try {
                            const errJson = JSON.parse(text);
                            detail = errJson?.error?.message ? ` — ${errJson.error.message}` : '';
                        } catch (_parseErr) {
                            detail = text ? ` — ${text.slice(0, 200)}` : '';
                        }
                        const err = new Error(`HTTP ${status}${detail}`);
                        err.status = status;
                        reject(err);
                    } else {
                        resolve(JSON.parse(text));
                    }
                } catch (e) {
                    reject(e);
                }
            });
        });
    }

    async _search(q, lang) {
        const u = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${encodeURIComponent(q)}`;
        const j = await this._request('GET', u, {'Api-User-Agent': UA});
        return j?.query?.search ?? [];
    }

    async _summary(title, lang) {
        const u = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
        const j = await this._request('GET', u, {'Api-User-Agent': UA});
        return {
            title: j.title ?? title,
            extract: j.extract ?? '',
            url: j?.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
        };
    }

    _userPrompt(question, context) {
        return `Extraits Wikipédia trouvés :\n${context || '(aucun)'}\n\nQuestion : ${question}`;
    }

    async _claude(question, context, settings) {
        const model = settings.anthropicModel
            || (String(settings.model || '').startsWith('claude') ? settings.model : 'claude-haiku-5-5');
        const messages = [];
        for (const h of this._history) {
            messages.push({role: 'user', content: h.q});
            messages.push({role: 'assistant', content: h.a});
        }
        messages.push({role: 'user', content: this._userPrompt(question, context)});
        const j = await this._request('POST', 'https://api.anthropic.com/v1/messages', {
            'x-api-key': settings.anthropicApiKey.trim(),
            'anthropic-version': '2023-06-01',
        }, JSON.stringify({model, max_tokens: 400, system: SYSTEM, messages}));
        return (j.content ?? []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    }

    // DeepSeek : API au format OpenAI (https://api.deepseek.com/chat/completions)
    async _deepseek(question, context, settings) {
        const primary = String(settings.deepseekModel || 'deepseek-flash').trim();
        const candidates = [...new Set([this._deepseekAuto, primary, 'deepseek-flash', 'deepseek-v4-pro'].filter(Boolean))];
        const messages = [{role: 'system', content: SYSTEM}];
        for (const h of this._history) {
            messages.push({role: 'user', content: h.q});
            messages.push({role: 'assistant', content: h.a});
        }
        messages.push({role: 'user', content: this._userPrompt(question, context)});
        let lastErr;
        for (const model of candidates) {
            try {
                const j = await this._request('POST', 'https://api.deepseek.com/chat/completions', {
                    'Authorization': `Bearer ${settings.deepseekApiKey.trim()}`,
                }, JSON.stringify({model, messages, max_tokens: 1500, stream: false}));
                const text = String(j?.choices?.[0]?.message?.content ?? '').trim();
                if (text) {
                    if (model !== primary && model !== this._deepseekAuto) {
                        this._deepseekAuto = model;
                        log(`BabyGlobe: « ${primary} » refusé par DeepSeek, j'utilise « ${model} ». Mets "deepseekModel": "${model}" dans settings.json.`);
                    }
                    return text;
                }
                throw new Error(`DeepSeek n'a rien renvoyé (${j?.choices?.[0]?.finish_reason ?? 'réponse vide'})`);
            } catch (err) {
                lastErr = err;
                // modèle inconnu (400/404) ou serveur saturé (429/503) : on essaie le nom suivant
                const modelProblem = [400, 404].includes(err.status) && /model/i.test(err.message);
                if (!modelProblem && ![429, 503].includes(err.status))
                    throw err;   // clé refusée (401), solde épuisé (402)… : inutile d'insister
                if (model === this._deepseekAuto)
                    this._deepseekAuto = null;
                log(`BabyGlobe: DeepSeek ${model} indisponible (${err.status}), essai du suivant`);
            }
        }
        throw lastErr;
    }

    // Liste des modèles Gemini réellement ouverts à cette clé, du plus récent au plus ancien.
    async _discoverGeminiModels(apiKey) {
        const j = await this._request('GET',
            'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {'x-goog-api-key': apiKey});
        const version = n => (n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1] * 1;
        return (j.models ?? [])
            .filter(m => (m.supportedGenerationMethods ?? []).includes('generateContent'))
            .map(m => String(m.name).replace(/^models\//, ''))
            .filter(n => /^gemini-[\d.]+-flash/.test(n) && !/(image|tts|audio|live|embedding|thinking|exp)/.test(n))
            .sort((a, b) => version(b) - version(a)
                || Number(/preview/.test(a)) - Number(/preview/.test(b))
                || Number(/lite/.test(a)) - Number(/lite/.test(b)));
    }

    async _gemini(question, context, settings) {
        const primary = String(settings.geminiModel
            || (String(settings.model || '').startsWith('gemini') ? settings.model : '')
            || 'gemini-flash-latest').trim();
        const apiKey = (settings.geminiApiKey || '').trim();
        // repli si le modèle choisi a disparu (404), est surchargé (503) ou limité (429)
        const candidates = [...new Set([this._geminiAuto, primary, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(Boolean))];

        const contents = [];
        for (const h of this._history) {
            contents.push({role: 'user', parts: [{text: h.q}]});
            contents.push({role: 'model', parts: [{text: h.a}]});
        }
        contents.push({role: 'user', parts: [{text: this._userPrompt(question, context)}]});
        const body = JSON.stringify({
            systemInstruction: {parts: [{text: SYSTEM}]},
            contents,
            generationConfig: {maxOutputTokens: 400},
        });

        let lastErr;
        let discovered = false;
        for (let i = 0; i < candidates.length; i++) {
            const modelName = candidates[i];
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
            try {
                const j = await this._request('POST', url, {'x-goog-api-key': apiKey}, body);
                const cand = j?.candidates?.[0];
                const text = (cand?.content?.parts ?? []).map(p => p?.text ?? '').join('').trim();
                if (text) {
                    if (modelName !== primary && modelName !== this._geminiAuto) {
                        this._geminiAuto = modelName;   // retenu pour les questions suivantes
                        log(`BabyGlobe: « ${primary} » indisponible, j'utilise « ${modelName} ». Mets "geminiModel": "${modelName}" dans settings.json.`);
                    }
                    return text;
                }
                // réponse vide : expliquer pourquoi au lieu d'afficher une bulle muette
                const reason = cand?.finishReason || j?.promptFeedback?.blockReason || 'réponse vide';
                throw new Error(`Gemini n'a rien renvoyé (${reason})`);
            } catch (err) {
                lastErr = err;
                if (![404, 429, 503].includes(err.status))
                    throw err;   // clé refusée (400/401/403) : inutile d'essayer d'autres modèles
                if (modelName === this._geminiAuto)
                    this._geminiAuto = null;
                log(`BabyGlobe: ${modelName} indisponible (${err.status}), essai du modèle suivant`);
            }
            if (i === candidates.length - 1 && !discovered) {
                discovered = true;
                try {
                    const avail = await this._discoverGeminiModels(apiKey);
                    log(`BabyGlobe: modèles Flash disponibles : ${avail.slice(0, 6).join(', ') || 'aucun'}`);
                    for (const m of avail.slice(0, 3))
                        if (!candidates.includes(m))
                            candidates.push(m);
                } catch (e) {
                    logError(e, 'BabyGlobe: liste des modèles Gemini');
                }
            }
        }
        throw lastErr;
    }

    // onStep(texte) : affiche l'étape en cours dans la bulle
    async ask(question, settings, onStep = () => {}) {
        this._cancellable = new Gio.Cancellable();
        const lang = settings.lang || 'fr';
        onStep('Je cherche dans Wikipédia…');
        let hits = [];
        let searchFailed = false;
        try {
            hits = await this._search(question, lang);
        } catch (e) {
            searchFailed = true;
            logError(e, 'BabyGlobe: recherche');
        }
        let top = null;
        if (hits.length) {
            try {
                top = await this._summary(hits[0].title, lang);
            } catch (e) {
                logError(e, 'BabyGlobe: résumé');
                top = {   // repli : extrait de la recherche
                    title: hits[0].title,
                    extract: `${cleanSnippet(hits[0].snippet)}…`,
                    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(hits[0].title.replace(/ /g, '_'))}`,
                };
            }
        }
        const provider = PROVIDERS[settings.provider] ? settings.provider
            : Object.keys(PROVIDERS).find(p => settings[PROVIDERS[p].key]?.trim()) ?? 'gemini';
        const {key, name: nom, fn} = PROVIDERS[provider];
        const hasKey = !!settings[key]?.trim();
        if (hasKey) {
            const ctx = [top ? `${top.title} : ${top.extract}` : '',
                ...hits.slice(1).map(h => `${h.title} : ${cleanSnippet(h.snippet)}`)].filter(Boolean).join('\n');
            onStep('Je rédige la réponse…');
            try {
                const raw = await this[fn](question, ctx, settings);
                const text = stripMarkdown(raw);
                if (text) {
                    this._history.push({q: question, a: text});
                    this._history = this._history.slice(-HISTORY_TURNS);
                    return {text, link: top?.url ?? null, linkTitle: top?.title ?? null};
                }
            } catch (e) {
                return {
                    text: `Je n'arrive pas à joindre ${nom} (${e.message}). Voici ce que dit Wikipédia :\n${top ? shorten(top.extract) : 'rien trouvé.'}`,
                    link: top?.url ?? null, linkTitle: top?.title ?? null,
                };
            }
        }
        if (!top) {
            return {
                text: searchFailed
                    ? 'Wikipédia ne répond pas pour l’instant (connexion ou limite de requêtes). Réessaie dans un moment.'
                    : "Je n'ai rien trouvé sur Wikipédia pour ça. Essaie avec d'autres mots ?",
                link: null,
            };
        }
        return {text: shorten(top.extract), link: top.url, linkTitle: top.title};
    }
}

// fournisseurs : clé de réglage contenant la clé API, nom affiché, méthode
const PROVIDERS = {
    gemini: {key: 'geminiApiKey', name: 'Gemini', fn: '_gemini'},
    deepseek: {key: 'deepseekApiKey', name: 'DeepSeek', fn: '_deepseek'},
    anthropic: {key: 'anthropicApiKey', name: 'Claude', fn: '_claude'},
};

function cleanSnippet(s) {
    return String(s ?? '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&');
}

// La bulle affiche du texte brut : on retire la mise en forme Markdown que les modèles ajoutent souvent.
export function stripMarkdown(t) {
    return String(t ?? '')
        .replace(/```[\s\S]*?```/g, m => m.replace(/```\w*\n?/g, ''))
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/__(.+?)__/g, '$1')
        .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1$2')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1')
        .replace(/^\s*[-*+]\s+/gm, '• ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function shorten(text, max = 420) {
    if (text.length <= max)
        return text;
    const cut = text.slice(0, max);
    const dot = cut.lastIndexOf('. ');
    return dot > 150 ? cut.slice(0, dot + 1) : `${cut}…`;
}
