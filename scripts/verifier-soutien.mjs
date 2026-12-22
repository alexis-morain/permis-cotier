#!/usr/bin/env node
/**
 * Le soutien : la page `/soutenir` est sur le site seulement ; les quatre
 * adresses de don sont partout.
 *
 * Relit les deux builds : `dist/` doit porter `soutenir.html` avec ses quatre
 * liens, et un « Soutenir » dans le pied de page ; `dist-app/` n'a pas de page
 * `soutenir` ni de lien vers `/soutenir`, mais sa Fiche (`profil`) porte les
 * quatre mêmes adresses (choix d'Alexis, décembre 2026 : les dons sont aussi
 * dans l'app ; Apple peut s'y opposer en revue, 3.1.1) et aucune autre page
 * de l'app n'en porte.
 *
 * Usage : node scripts/verifier-soutien.mjs [dist] [dist-app]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2] ?? 'dist';
const app = process.argv[3] ?? 'dist-app';

// Les quatre adresses, relues dans la liste commune du site et de l'app.
const source = readFileSync(new URL('../src/lib/soutien.ts', import.meta.url), 'utf-8');
const LIENS = [...source.matchAll(/url: '(https:[^']+)'/g)].map((m) => m[1]);
if (LIENS.length !== 4) throw new Error(`src/lib/soutien.ts : ${LIENS.length} adresses, 4 attendues`);

function fichiers(dossier) {
  const out = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) out.push(...fichiers(chemin));
    else if (/\.(html|js|json|css)$/.test(nom)) out.push(chemin);
  }
  return out;
}

const erreurs = [];

const page = join(site, 'soutenir.html');
if (!existsSync(page)) erreurs.push(`${page} absente`);
else {
  const html = readFileSync(page, 'utf-8');
  for (const lien of LIENS) if (!html.includes(`href="${lien}"`)) erreurs.push(`${page} : lien manquant ${lien}`);
  if (/<script[^>]+src="https?:\/\/(?!lepermiscotier)/.test(html)) erreurs.push(`${page} : script tiers`);
}
const accueil = join(site, 'index.html');
if (!readFileSync(accueil, 'utf-8').includes('href="/soutenir"')) erreurs.push(`${accueil} : lien de pied de page absent`);

if (existsSync(join(app, 'soutenir')) || existsSync(join(app, 'soutenir.html'))) erreurs.push(`${app} : une page soutenir existe`);
const fiche = join(app, 'profil', 'index.html');
for (const f of fichiers(app)) {
  const texte = readFileSync(f, 'utf-8');
  if (texte.includes('href="/soutenir')) erreurs.push(`${f} : lien vers /soutenir dans l'app`);
  if (f === fiche) {
    for (const lien of LIENS) if (!texte.includes(`href="${lien}"`)) erreurs.push(`${f} : lien de soutien manquant ${lien}`);
  } else {
    for (const lien of LIENS) if (texte.includes(lien)) erreurs.push(`${f} : adresse de soutien hors de la Fiche (${lien})`);
  }
}

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Soutien : page sur le site seulement, liens de don sur le site et dans la Fiche de l’app.');
