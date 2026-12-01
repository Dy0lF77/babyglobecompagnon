// Textes de Baby Globe en 4 langues. GÉNÉRÉ depuis gnome-extension/babyglobe@mhenni.tn/i18n.js : modifier l'original.
// Pour ajouter une langue : copier un bloc, traduire, et l'ajouter à UI_LANGS.

const UI_LANGS = {fr: 'Français', en: 'English', ar: 'العربية', es: 'Español'};
const WIKI_LANGS = {fr: 'Français', en: 'English', ar: 'العربية', es: 'Español', de: 'Deutsch', it: 'Italiano', pt: 'Português'};
const RTL = new Set(['ar']);

// nom de la langue, tel qu'on le donne au modèle d'IA
const LANG_FOR_AI = {fr: 'French', en: 'English', ar: 'Arabic (Modern Standard Arabic)', es: 'Spanish'};

const T = {
    fr: {
        ask: 'Poser une question',
        wander: 'Se promener',
        uiLang: 'Langue de Baby Globe',
        wikiLang: 'Langue de Wikipédia',
        openSettings: 'Ouvrir les paramètres',
        reloadSettings: 'Recharger les paramètres',
        testSound: 'Tester le son',
        quit: 'Quitter',
        hint: 'Pose ta question sur Wikimedia…',
        chatWelcome: 'Que veux-tu savoir sur Wikipédia ou les projets Wikimedia ?',
        searching: 'Je cherche dans Wikipédia…',
        writing: 'Je rédige la réponse…',
        readArticle: t => `📖 Lire « ${t} »`,
        woke: 'Hein ? Je ne dormais pas, je réfléchissais !',
        noResult: "Je n'ai rien trouvé sur Wikipédia pour ça. Essaie avec d'autres mots ?",
        wikiDown: 'Wikipédia ne répond pas pour l’instant (connexion ou limite de requêtes). Réessaie dans un moment.',
        aiDown: (name, msg) => `Je n'arrive pas à joindre ${name} (${msg}). Voici ce que dit Wikipédia :`,
        nothing: 'rien trouvé.',
        oops: msg => `Oups, une erreur : ${msg}`,
        extracts: 'Extraits Wikipédia trouvés',
        none: '(aucun)',
        question: 'Question',
        tips: [
            'Salut ! Je suis Baby Globe, la mascotte des 25 ans de Wikipédia. Clique sur moi pour poser une question.',
            'Wikipédia a été lancée le 15 janvier 2001.',
            'Wikimedia Commons héberge des images, sons et vidéos libres. Tu peux y téléverser tes propres photos.',
            'Wikidata est une base de connaissances libre, lisible par les humains et par les machines.',
            'Les textes de Wikipédia sont sous licence CC BY-SA : on peut les réutiliser en citant la source.',
            'Le Wiktionnaire est le dictionnaire libre et multilingue de Wikimédia.',
            'Wikisource rassemble des textes du domaine public ou publiés sous licence libre.',
            'Wikivoyage est un guide de voyage libre que tout le monde peut améliorer.',
            'Chaque information sur Wikipédia doit pouvoir être vérifiée grâce à une source fiable.',
            'Le bouton « Prévisualiser » évite bien des erreurs avant de publier une modification.',
        ],
    },
    en: {
        ask: 'Ask a question',
        wander: 'Walk around',
        uiLang: 'Baby Globe language',
        wikiLang: 'Wikipedia language',
        openSettings: 'Open settings',
        reloadSettings: 'Reload settings',
        testSound: 'Test sound',
        quit: 'Quit',
        hint: 'Ask your question about Wikimedia…',
        chatWelcome: 'What would you like to know about Wikipedia or the Wikimedia projects?',
        searching: 'Searching Wikipedia…',
        writing: 'Writing the answer…',
        readArticle: t => `📖 Read “${t}”`,
        woke: "Huh? I wasn't sleeping, I was thinking!",
        noResult: "I couldn't find anything on Wikipedia for that. Try other words?",
        wikiDown: "Wikipedia isn't responding right now (connection or rate limit). Try again in a moment.",
        aiDown: (name, msg) => `I can't reach ${name} (${msg}). Here is what Wikipedia says:`,
        nothing: 'nothing found.',
        oops: msg => `Oops, an error: ${msg}`,
        extracts: 'Wikipedia extracts found',
        none: '(none)',
        question: 'Question',
        tips: [
            "Hi! I'm Baby Globe, the mascot of Wikipedia's 25th birthday. Click me to ask a question.",
            'Wikipedia was launched on 15 January 2001.',
            'Wikimedia Commons hosts free images, sounds and videos. You can upload your own photos there.',
            'Wikidata is a free knowledge base that both humans and machines can read.',
            'Wikipedia text is licensed under CC BY-SA: you can reuse it as long as you credit the source.',
            'Wiktionary is the free, multilingual dictionary of Wikimedia.',
            'Wikisource collects texts that are in the public domain or under a free licence.',
            'Wikivoyage is a free travel guide that anyone can improve.',
            'Every statement on Wikipedia should be verifiable with a reliable source.',
            'Previewing your edit before publishing avoids many mistakes.',
        ],
    },
    ar: {
        ask: 'اطرح سؤالًا',
        wander: 'التجوّل',
        uiLang: 'لغة بيبي غلوب',
        wikiLang: 'لغة ويكيبيديا',
        openSettings: 'فتح الإعدادات',
        reloadSettings: 'إعادة تحميل الإعدادات',
        testSound: 'تجربة الصوت',
        quit: 'خروج',
        hint: 'اطرح سؤالك عن ويكيميديا…',
        chatWelcome: 'ماذا تريد أن تعرف عن ويكيبيديا أو مشاريع ويكيميديا؟',
        searching: 'أبحث في ويكيبيديا…',
        writing: 'أكتب الإجابة…',
        readArticle: t => `📖 اقرأ «${t}»`,
        woke: 'هاه؟ لم أكن نائمًا، كنت أفكّر!',
        noResult: 'لم أجد شيئًا في ويكيبيديا عن هذا. هل تجرّب كلمات أخرى؟',
        wikiDown: 'ويكيبيديا لا تستجيب حاليًا (مشكلة اتصال أو حدّ للطلبات). حاول مجددًا بعد قليل.',
        aiDown: (name, msg) => `لا أستطيع الوصول إلى ${name} (${msg}). إليك ما تقوله ويكيبيديا:`,
        nothing: 'لم أجد شيئًا.',
        oops: msg => `عذرًا، حدث خطأ: ${msg}`,
        extracts: 'مقتطفات ويكيبيديا',
        none: '(لا شيء)',
        question: 'السؤال',
        tips: [
            'مرحبًا! أنا بيبي غلوب، تميمة الذكرى الخامسة والعشرين لويكيبيديا. انقر عليّ لتطرح سؤالًا.',
            'انطلقت ويكيبيديا في 15 يناير 2001.',
            'تستضيف ويكيميديا كومنز صورًا وأصواتًا ومقاطع فيديو حرّة، ويمكنك رفع صورك الخاصة إليها.',
            'ويكي بيانات قاعدة معرفة حرّة يقرؤها البشر والآلات على حدّ سواء.',
            'نصوص ويكيبيديا مرخّصة بموجب CC BY-SA: يمكنك إعادة استخدامها مع ذكر المصدر.',
            'ويكاموس هو القاموس الحرّ متعدد اللغات من ويكيميديا.',
            'ويكي مصدر يجمع نصوصًا في الملك العام أو منشورة برخصة حرّة.',
            'ويكي رحلة دليل سفر حرّ يمكن لأي شخص تحسينه.',
            'يجب أن تكون كل معلومة في ويكيبيديا قابلة للتحقق من خلال مصدر موثوق.',
            'معاينة التعديل قبل نشره تجنّبك كثيرًا من الأخطاء.',
        ],
    },
    es: {
        ask: 'Hacer una pregunta',
        wander: 'Pasear',
        uiLang: 'Idioma de Baby Globe',
        wikiLang: 'Idioma de Wikipedia',
        openSettings: 'Abrir los ajustes',
        reloadSettings: 'Recargar los ajustes',
        testSound: 'Probar el sonido',
        quit: 'Salir',
        hint: 'Haz tu pregunta sobre Wikimedia…',
        chatWelcome: '¿Qué quieres saber sobre Wikipedia o los proyectos Wikimedia?',
        searching: 'Busco en Wikipedia…',
        writing: 'Redacto la respuesta…',
        readArticle: t => `📖 Leer «${t}»`,
        woke: '¿Eh? No estaba durmiendo, ¡estaba pensando!',
        noResult: 'No encontré nada en Wikipedia sobre eso. ¿Pruebas con otras palabras?',
        wikiDown: 'Wikipedia no responde en este momento (conexión o límite de peticiones). Vuelve a intentarlo en un rato.',
        aiDown: (name, msg) => `No consigo conectar con ${name} (${msg}). Esto es lo que dice Wikipedia:`,
        nothing: 'no encontré nada.',
        oops: msg => `Vaya, un error: ${msg}`,
        extracts: 'Extractos de Wikipedia encontrados',
        none: '(ninguno)',
        question: 'Pregunta',
        tips: [
            '¡Hola! Soy Baby Globe, la mascota del 25.º aniversario de Wikipedia. Haz clic en mí para hacer una pregunta.',
            'Wikipedia se lanzó el 15 de enero de 2001.',
            'Wikimedia Commons aloja imágenes, sonidos y vídeos libres. Puedes subir tus propias fotos.',
            'Wikidata es una base de conocimiento libre que pueden leer tanto las personas como las máquinas.',
            'Los textos de Wikipedia tienen licencia CC BY-SA: puedes reutilizarlos citando la fuente.',
            'Wikcionario es el diccionario libre y multilingüe de Wikimedia.',
            'Wikisource reúne textos de dominio público o publicados con licencia libre.',
            'Wikiviajes es una guía de viaje libre que cualquiera puede mejorar.',
            'Toda información en Wikipedia debe poder verificarse con una fuente fiable.',
            'Previsualizar tu edición antes de publicarla evita muchos errores.',
        ],
    },
};

function tr(lang) {
    return T[lang] ?? T.fr;
}

// Consigne donnée au modèle d'IA : rédigée en anglais, réponse dans la langue de l'interface.
function systemPrompt(lang) {
    const L = LANG_FOR_AI[lang] ?? LANG_FOR_AI.fr;
    return `You are Baby Globe, the mascot of Wikipedia's 25th birthday, a desktop companion for a Wikimedia contributor.
You answer questions about Wikipedia and the Wikimedia projects (Commons, Wikidata, Wikisource, Wiktionary, Wikivoyage, Wikiquote, Wikibooks, Wikinews, Wikiversity, Wikispecies, Meta, MediaWiki, the Wikimedia Foundation), about contributing and about free licences.
Rules: always answer in ${L}, whatever the language of the question or of the extracts. At most 4 short sentences, friendly tone. Plain text only: no Markdown, no headings, no bold.
Rely on the Wikipedia extracts provided. If you do not know, say so. Never invent a number, a date or a source.
If the question is outside the Wikimedia world, answer briefly and gently bring the conversation back to the Wikimedia projects.`;
}

module.exports = {UI_LANGS, WIKI_LANGS, RTL, tr, systemPrompt};
