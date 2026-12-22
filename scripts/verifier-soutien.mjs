#!/usr/bin/env node
/**
 * La page de soutien est sur le site et jamais dans l'app (App Store 3.1.1).
 *
 * Relit les deux builds : `dist/` doit porter `soutenir.html` avec ses quatre
 * liens, et un « Soutenir » dans le pied de page ; `dist-app/` ne doit avoir ni
 * page `soutenir`, ni aucune des quatre adresses de don, ni lien vers `/soutenir`.
 *
 * Usage : node scripts/verifier-soutien.mjs [dist] [dist-app]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2] ?? 'dist';
const app = process.argv[3] ?? 'dist-app';

const LIENS = [
  'https://github.com/sponsors/alexis-morain',
  'https://ko-fi.com/alexismorain',
  'https://buymeacoffee.com/alexismorain',
  'https://paypal.me/alexmorain2612',
];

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
for (const f of fichiers(app)) {
  const texte = readFileSync(f, 'utf-8');
  if (texte.includes('href="/soutenir')) erreurs.push(`${f} : lien vers /soutenir dans l'app`);
  for (const lien of LIENS) if (texte.includes(lien)) erreurs.push(`${f} : adresse de soutien dans l'app (${lien})`);
}

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Soutien : sur le site, absent de l’app.');
