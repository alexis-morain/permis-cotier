// Captures de D10 (lignes collées en haut de l'app). Hors du gate : un outil de preuve.
//   node docs/captures-ergonomie-app-2/d10/captures.mjs <dist-app> <étiquette> [sortie]
// Sert un `dist-app/` en HTTP, pose `html[data-app]` (déjà dans le HTML construit)
// et simule la zone sûre d'un iPhone (47 pt en haut, 34 en bas) en remplaçant
// `env(safe-area-inset-*)` dans le CSS servi : Chromium les rend à zéro.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const [racine, etiquette, sortie = 'docs/captures-ergonomie-app-2/d10'] = process.argv.slice(2);
mkdirSync(sortie, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const serveur = createServer((req, rep) => {
  const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(resolve(racine), chemin);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) f = join(resolve(racine), chemin, 'index.html');
  if (!existsSync(f)) { rep.writeHead(404); return rep.end('404'); }
  let corps = readFileSync(f);
  const type = extname(f);
  if (type === '.css' || type === '.html') {
    corps = Buffer.from(corps.toString().replaceAll('env(safe-area-inset-top)', '47px').replaceAll('env(safe-area-inset-bottom)', '34px'));
  }
  rep.writeHead(200, { 'content-type': TYPES[type] ?? 'application/octet-stream' });
  rep.end(corps);
});
await new Promise((ok) => serveur.listen(0, ok));
const base = `http://127.0.0.1:${serveur.address().port}`;
const exe = `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const navigateur = await chromium.launch({ executablePath: exe });

async function page(largeur, hauteur, corps) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  if (corps) await p.addStyleTag({ content: '' }).catch(() => {});
  return { p, ctx };
}
const cliquerTexte = (p, re) => p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button,a')].find((e) => e.offsetParent && r.test(e.innerText.trim())); if (!b) return false; b.click(); return true; }, re.source);

/** Une série d'entraînement jusqu'à la correction d'une question dont l'explication est longue. */
async function serie(p, grand = false) {
  await p.goto(`${base}/entrainement/melange`);
  await p.waitForSelector('.proposition');
  await p.waitForSelector('.jeu__pied button');
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.proposition').click());
  await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('.jeu__pied .bouton--principal, .jeu__pied button').click());
  await p.waitForSelector('.jeu__pied .verdict');
  await p.waitForTimeout(500);
  // allonge la correction comme une explication longue : trois paragraphes de plus
  await p.evaluate(() => {
    const v = document.querySelector('.verdict');
    for (let i = 0; i < 4; i++) { const q = document.createElement('p'); q.textContent = 'Une explication longue qui allonge la page, pour que la correction défile. '.repeat(4); v.appendChild(q); }
  });
  // À la taille AX5 l'énoncé et les propositions seuls remplissent plusieurs écrans : on les imite.
  if (grand) await p.evaluate(() => { const c = document.createElement('div'); c.style.height = '2400px'; document.querySelector('.propositions').after(c); });
}

async function lecon(p) {
  await p.goto(`${base}/cours/balisage/balisage-cardinal`);
  await p.waitForSelector('.lecon__suite');
  for (let i = 0; i < 30; i++) {
    const verif = await p.evaluate(() => !!document.querySelector('.ecran--courant .proposition, .ecran--courant [role=radio], .ecran--courant input'));
    if (verif) break;
    if (!(await cliquerTexte(p, /^(Continuer|Suite|Commencer|C.est parti|Compris|Vérifier)/i))) break;
    await p.waitForTimeout(250);
  }
}

/** La vérification de fin de leçon, question 2 : une proposition cochée, puis corrigée. */
async function verification(p, sh) {
  await p.goto(`${base}/cours/balisage/balisage-lateral`);
  await p.waitForSelector('.lecon__suite');
  for (let i = 0; i < 30; i++) {
    if (await p.evaluate(() => !!document.querySelector('.ecran--courant .verification'))) break;
    if (!(await cliquerTexte(p, /^(Continuer|Suite|Commencer|C.est parti|Compris|Vérifier)/i))) break;
    await p.waitForTimeout(250);
  }
  const cocher = async () => { await p.evaluate(() => document.querySelector('.verification .proposition:not([disabled])').click()); await p.waitForTimeout(200); };
  const valider = async () => { await p.evaluate(() => document.querySelector('.verification .jeu__actions .bouton--principal').click()); await p.waitForTimeout(500); };
  await cocher(); await valider();
  await cliquerTexte(p, /^Question suivante/); await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollTo(0, 0));
  await cocher();
  await sh('verif-q2-coche');
  await valider();
  await sh('verif-q2-correction');
}

async function defiler(p, y) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(250); }
const sh = (p, nom) => p.screenshot({ path: join(sortie, `${etiquette}-${nom}.png`) });

for (const [l, h, suf] of [[402, 874, ''], [375, 667, '-se']]) {
  { const { p, ctx } = await page(l, h); await serie(p); await defiler(p, 400); await sh(p, `serie-correction${suf}`); await ctx.close(); }
  { const { p, ctx } = await page(l, h); await lecon(p); await defiler(p, 300); await sh(p, `lecon-verification${suf}`); await ctx.close(); }
  { const { p, ctx } = await page(l, h); await verification(p, (nom) => sh(p, nom + suf)); await ctx.close(); }
  { const { p, ctx } = await page(l, h); await p.goto(`${base}/parametres`); await p.waitForTimeout(500); await defiler(p, 600); await sh(p, `reglages${suf}`); await ctx.close(); }
}
// AX5 : corps de 53 px (sans -apple-system-body, qui n'existe pas dans Chromium).
for (const [l, h, suf] of [[402, 874, ''], [375, 667, '-se']]) {
  const { p, ctx } = await page(l, h);
  await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = 'html[data-app]{font-size:53px !important}'; document.addEventListener('DOMContentLoaded', () => document.head.append(s)); });
  await serie(p, true); await defiler(p, 600); await sh(p, `serie-ax5${suf}`); await ctx.close();
}
// La leçon à AX5, défilée : seul le Retour colle (Retour et ligne de leçon dépassent 20 %).
for (const [l, h, suf] of [[402, 874, ''], [375, 667, '-se']]) {
  const { p, ctx } = await page(l, h);
  await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = 'html[data-app]{font-size:53px !important}'; document.addEventListener('DOMContentLoaded', () => document.head.append(s)); });
  await p.goto(`${base}/cours/balisage/balisage-lateral`);
  await p.waitForSelector('.lecon__suite');
  await p.evaluate(() => { const c = document.createElement('div'); c.style.height = '2400px'; document.querySelector('.lecon').append(c); });
  await defiler(p, 700); await sh(p, `lecon-ax5${suf}`); await ctx.close();
}
await navigateur.close();
serveur.close();
