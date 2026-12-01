// Moteur de réponses : recherche Wikipédia (sans clé), reformulation par Claude si une clé est configurée.
const UA = 'BabyGlobeCompagnon/0.1 (compagnon de bureau; contact: utilisateur Wikimedia)';

async function getJSON(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal, headers: { 'User-Agent': UA, 'Api-User-Agent': UA, ...(opts.headers || {}) } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function wikiSearch(q, lang) {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${encodeURIComponent(q)}`;
  const j = await getJSON(u);
  return (j.query && j.query.search) || [];
}

async function wikiSummary(title, lang) {
  const u = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
  const j = await getJSON(u);
  return {
    title: j.title,
    extract: j.extract || '',
    url: (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page) || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
  };
}

function shorten(text, max = 420) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const dot = cut.lastIndexOf('. ');
  return (dot > 150 ? cut.slice(0, dot + 1) : cut + '…');
}

const SYSTEM = `Tu es Baby Globe, la mascotte des 25 ans de Wikipédia, compagnon de bureau d'un contributeur Wikimedia.
Tu réponds aux questions sur Wikipédia et les projets Wikimedia (Commons, Wikidata, Wikisource, Wiktionnaire, Wikivoyage, Wikiquote, Wikibooks, Wikinews, Wikiversité, Wikispecies, Meta, MediaWiki, la Wikimedia Foundation), sur la contribution et les licences libres.
Règles : réponds en français, en 4 phrases courtes au maximum, ton amical. Appuie-toi sur les extraits fournis. Si tu ne sais pas, dis-le. N'invente jamais de chiffre, de date ou de source.
Si la question sort du monde Wikimedia, réponds brièvement et ramène gentiment la discussion vers les projets Wikimedia.`;

async function askClaude(question, context, settings) {
  const body = {
    model: settings.model || 'claude-haiku-5-5',
    max_tokens: 400,
    system: SYSTEM,
    messages: [{ role: 'user', content: `Extraits Wikipédia trouvés :\n${context || '(aucun)'}\n\nQuestion : ${question}` }]
  };
  const j = await getJSON('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': settings.anthropicApiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body)
  });
  return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
}

async function answer(question, settings) {
  const lang = settings.lang || 'fr';
  let hits = [];
  try { hits = await wikiSearch(question, lang); } catch (e) { /* hors ligne ou limite */ }
  let top = null;
  if (hits.length) { try { top = await wikiSummary(hits[0].title, lang); } catch (e) {} }

  if (settings.anthropicApiKey) {
    const ctx = [top ? `${top.title} : ${top.extract}` : '',
      ...hits.slice(1).map(h => `${h.title} : ${h.snippet.replace(/<[^>]+>/g, '')}`)].filter(Boolean).join('\n');
    try {
      const text = await askClaude(question, ctx, settings);
      if (text) return { text, link: top ? top.url : null, linkTitle: top ? top.title : null };
    } catch (e) {
      return { text: `Je n'arrive pas à joindre Claude (${e.message}). Voici ce que dit Wikipédia :\n` + (top ? shorten(top.extract) : 'rien trouvé.'), link: top && top.url, linkTitle: top && top.title };
    }
  }
  if (!top) {
    return { text: hits.length === 0 ? "Je n'ai rien trouvé sur Wikipédia pour ça. Essaie avec d'autres mots ?" : "Wikipédia ne répond pas pour l'instant. Réessaie dans un moment.", link: null };
  }
  return { text: shorten(top.extract), link: top.url, linkTitle: top.title };
}

module.exports = { answer };
