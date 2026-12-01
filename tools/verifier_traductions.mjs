#!/usr/bin/env node
// Vérifie les traductions de Baby Globe et produit un tableau de relecture.
//   node tools/verifier_traductions.mjs
// Contrôles automatiques : mêmes clés dans chaque langue, même nombre d'astuces, aucun texte vide,
// textes restés en français, écriture arabe dans la version arabe, paramètres (%s) conservés,
// copie Windows identique à l'original GNOME.
// Sortie : docs/traductions.md (une ligne par texte, les 4 langues côte à côte) pour une relecture humaine.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'gnome-extension/babyglobe@mhenni.tn/i18n.js');
const tmp = path.join(os.tmpdir(), `babyglobe-i18n-${process.pid}.mjs`);
fs.copyFileSync(src, tmp);
const {UI_LANGS, tr} = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);

const langs = Object.keys(UI_LANGS);
const ref = tr('fr');
const errors = [];
const warnings = [];
const SAMPLE = '«EXEMPLE»';

// valeur affichable d'une clé (les fonctions sont appelées avec des exemples)
function show(v) {
    if (typeof v === 'function')
        return v.length >= 2 ? v('Gemini', SAMPLE) : v(SAMPLE);
    return v;
}

for (const l of langs) {
    const t = tr(l);
    const missing = Object.keys(ref).filter(k => !(k in t));
    const extra = Object.keys(t).filter(k => !(k in ref));
    if (missing.length) errors.push(`${l} : clés manquantes ${missing.join(', ')}`);
    if (extra.length) errors.push(`${l} : clés en trop ${extra.join(', ')}`);
    if (t.tips.length !== ref.tips.length)
        errors.push(`${l} : ${t.tips.length} astuces au lieu de ${ref.tips.length}`);
    for (const [k, v] of Object.entries(t)) {
        const values = k === 'tips' ? v : [show(v)];
        values.forEach((s, i) => {
            const id = k === 'tips' ? `tips[${i}]` : k;
            if (typeof s !== 'string' || !s.trim())
                errors.push(`${l}.${id} : texte vide`);
            if (typeof v === 'function' && !s.includes(SAMPLE))
                errors.push(`${l}.${id} : le paramètre n'est pas repris dans le texte`);
            if (l !== 'fr' && s === show(k === 'tips' ? ref.tips[i] : ref[k]) && !/^[\s(]*[a-z]*\)?$/i.test(s))
                warnings.push(`${l}.${id} : identique au français (non traduit ?)`);
            if (l === 'ar' && !/[؀-ۿ]/.test(s.replace(SAMPLE, '')))
                warnings.push(`ar.${id} : pas d'écriture arabe`);
        });
    }
}

// la copie Windows doit être générée depuis l'original
const win = path.join(root, 'desktop-electron/i18n.js');
if (fs.existsSync(win)) {
    const strip = s => s.replace(/export /g, '').replace(/^\/\/.*\n/gm, '').replace(/\nmodule\.exports.*\n?$/, '').trim();
    if (strip(fs.readFileSync(win, 'utf8')) !== strip(fs.readFileSync(src, 'utf8')))
        errors.push('desktop-electron/i18n.js diffère de la version GNOME : régénère-le');
}

// tableau de relecture
const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const rows = [];
for (const k of Object.keys(ref)) {
    if (k === 'tips')
        ref.tips.forEach((_, i) => rows.push([`tips[${i}]`, ...langs.map(l => tr(l).tips[i])]));
    else
        rows.push([k, ...langs.map(l => show(tr(l)[k]))]);
}
const md = [
    '# Relecture des traductions de Baby Globe',
    '',
    `Généré par \`node tools/verifier_traductions.mjs\` depuis \`gnome-extension/babyglobe@mhenni.tn/i18n.js\`. Ne pas modifier ce fichier : corriger \`i18n.js\`, puis relancer l'outil.`,
    '',
    `${SAMPLE} marque l'endroit où s'insère un titre d'article, un message d'erreur ou le nom du modèle d'IA.`,
    '',
    'Pour chaque ligne, vérifier : le sens par rapport au français, le ton (amical, tutoiement en français), le nom local des projets Wikimedia, et pour les astuces l\'exactitude des faits.',
    '',
    `| Clé | ${langs.map(l => UI_LANGS[l]).join(' | ')} | Relu |`,
    `|---|${langs.map(() => '---').join('|')}|---|`,
    ...rows.map(r => `| \`${r[0]}\` | ${r.slice(1).map(esc).join(' | ')} | ☐ |`),
    '',
].join('\n');
fs.writeFileSync(path.join(root, 'docs/traductions.md'), md);

console.log(`${langs.length} langues, ${rows.length} textes chacune → docs/traductions.md`);
for (const w of warnings) console.log(`attention : ${w}`);
for (const e of errors) console.log(`ERREUR : ${e}`);
console.log(errors.length ? `${errors.length} erreur(s)` : 'aucune erreur');
process.exit(errors.length ? 1 : 0);
