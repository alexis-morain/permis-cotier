/**
 * Ce qu'un petit iPhone voit d'une question illustrée, mesuré sur `dist-app/`.
 *
 * Sous une image, le texte de la question et la barre du haut prennent la
 * moitié d'un écran de 667 pt (iPhone SE 3, 8) : l'audit du 22 décembre y a vu
 * une seule proposition sans défiler, sous un chrono de 20 s. Le défilement
 * coûte des secondes, et un bouton grisé ne dit pas qu'il y a une suite. Ce
 * script rejoue des questions illustrées à 375 × 667 et compte les
 * propositions entièrement au-dessus de la barre du bas : il en faut deux.
 *
 * La zone sûre du haut (20 pt sur SE) n'existe pas dans Chromium : elle est
 * posée en `padding-top` sur `html`, ce qui décale tout de la même façon. Le
 * Dynamic Type ne se mesure que sur l'écran de départ de l'examen et sur la
 * Fiche : la taille de base y est posée à la main, aux trois plus grands
 * réglages d'iOS.
 *
 *   node scripts/verifier-petit-ecran.mjs [dossier]   # dist-app par défaut
 *   node scripts/verifier-petit-ecran.mjs --bas dist dist-app   # dans le gate
 *
 * `--bas` ne joue que les fenêtres de 330 px de haut (un écran zoomé à 200 %),
 * tous les énoncés remplacés par le plus long de la banque : la barre du bas ne
 * doit pas couvrir l'énoncé, et « Valider » ou « Passer » doit s'atteindre au
 * défilement. Quelques secondes, d'où sa place dans la CI et `check.sh`.
 *
 * Navigateur : la variable `CHROME` (chemin d'un exécutable), sinon le Chrome
 * installé. Sans `--bas`, une minute environ : hors du gate, à la main après un
 * changement de `app-jeu.css` ou de `bienvenue.css`. Sort en échec si une
 * question illustrée montre moins de `MINIMUM` propositions, ou si trop peu de
 * questions illustrées ont été vues pour que la mesure vaille.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));

export const LARGEUR = 375;
export const HAUTEUR = 667;
/** La barre d'état de l'iPhone SE, que Chromium n'a pas. */
export const ZONE_SURE_HAUT = 20;
/** Propositions à voir sans défiler sous une image. */
export const MINIMUM = 2;
/** Questions illustrées à voir au moins, sinon la mesure ne dit rien. */
export const VUES_AU_MOINS = 20;
// Les séries sont tirées au hasard : chaque passage voit d'autres questions, et c'est voulu.
/** Les écrans parcourus : des thèmes à visuels (feux, balisage, carte, barre et route), puis un examen entier. */
export const PARCOURS = [
  ...['feux-marques', 'balisage', 'carte-marine', 'barre-route', 'feux-marques', 'balisage', 'carte-marine', 'feux-marques'].map((t) => ({ chemin: `/entrainement/${t}`, questions: 14 })),
  { chemin: '/examen', questions: 40, examen: true },
];

/** Les mesures dont le compte de propositions visibles est trop bas, chacune une phrase. */
export function defauts(mesures, minimum = MINIMUM) {
  return mesures
    .filter((m) => m.visibles < Math.min(minimum, m.total))
    .map((m) => `${m.parcours} #${m.rang} : ${m.visibles} proposition(s) visible(s) sur ${m.total}, il en faut ${minimum} (visuel ${m.visuel} pt, énoncé ${m.enonce} pt)`);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

function servir(dist) {
  return createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const candidats = [chemin, `${chemin}.html`, join(chemin, 'index.html')].map((c) => join(dist, c));
    const fichier = candidats.find((c) => c.startsWith(dist) && existsSync(c) && statSync(c).isFile());
    if (!fichier) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(fichier)] ?? 'application/octet-stream' });
    res.end(readFileSync(fichier));
  });
}

/** Ce que la page montre de la question affichée, ou `null` si elle n'a pas de visuel. */
function lire(zoneSure) {
  const visuel = document.querySelector('.jeu__visuel:not(.jeu__visuel--absent)');
  if (!visuel) return null;
  const barre = document.querySelector('.jeu__pied, .jeu__actions--collant');
  const limite = barre ? barre.getBoundingClientRect().top : innerHeight;
  const rangees = [...document.querySelectorAll('.jeu > .propositions .proposition')].map((e) => e.getBoundingClientRect());
  return {
    visibles: rangees.filter((r) => r.bottom <= limite + 0.5).length,
    total: rangees.length,
    visuel: Math.round(visuel.getBoundingClientRect().height),
    enonce: Math.round(document.querySelector('.jeu__enonce').getBoundingClientRect().height),
    zoneSure,
  };
}

async function parcourir(navigateur, origine, { chemin, questions, examen }) {
  const contexte = await navigateur.newContext({
    viewport: { width: LARGEUR, height: HAUTEUR },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const mesures = [];
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(15_000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    await page.addInitScript((z) => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.paddingTop = `${z}px`; });
    }, ZONE_SURE_HAUT);
    await page.goto(origine + chemin, { waitUntil: 'load', timeout: 30_000 });
    if (examen) await page.getByRole('button', { name: /Commencer/ }).or(page.getByRole('link', { name: /Commencer/ })).first().click();
    await page.waitForSelector('.jeu > .propositions .proposition');
    for (let rang = 1; rang <= questions; rang++) {
      await page.waitForTimeout(60);
      // La série est finie avant le nombre demandé : plus de proposition à l'écran.
      if (!(await page.locator('.jeu > .propositions .proposition').count())) break;
      const m = await page.evaluate(lire, ZONE_SURE_HAUT);
      if (m) mesures.push({ parcours: chemin, rang, ...m });
      // PETIT_ECRAN_CAPTURES=<dossier> : une capture de chaque question qui échoue.
      if (m && m.visibles < Math.min(MINIMUM, m.total) && process.env.PETIT_ECRAN_CAPTURES) {
        await page.screenshot({ path: join(process.env.PETIT_ECRAN_CAPTURES, `${chemin.replaceAll('/', '_')}-${rang}.png`) });
      }
      if (rang === questions) break;
      // Examen : « Passer » rend la main sans corriger. Entraînement : cocher, valider, continuer.
      if (examen) {
        await page.getByRole('button', { name: /^(Passer|Valider et passer)/ }).first().click();
      } else {
        await page.locator('.jeu > .propositions .proposition').first().click();
        await page.getByRole('button', { name: /^Valider/ }).first().click();
        await page.getByRole('button', { name: /^(Question suivante|Continuer|Suivante)/ }).first().click();
      }
    }
  } finally {
    await contexte.close();
  }
  return mesures;
}

/**
 * L'étape 3 de la présentation : une question illustrée, avec « Valider »
 * dans un pied fixe. Mêmes mesures, autres éléments. `null` si l'étape ne
 * s'est pas montrée (la mesure est alors à refaire, pas à passer sous silence).
 */
async function presentation(navigateur, origine) {
  const contexte = await navigateur.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(15_000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    await page.addInitScript((z) => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.paddingTop = `${z}px`; });
    }, ZONE_SURE_HAUT);
    await page.goto(`${origine}/bienvenue`, { waitUntil: 'load', timeout: 30_000 });
    for (let i = 0; i < 2; i++) await page.locator('.bienvenue__etape--active .bienvenue__principal').click();
    await page.waitForSelector('.bienvenue__etape--active .propositions .proposition');
    await page.waitForTimeout(400);
    if (process.env.PETIT_ECRAN_CAPTURES) await page.screenshot({ path: join(process.env.PETIT_ECRAN_CAPTURES, 'presentation-3.png') });
    return await page.evaluate(() => {
      const etape = document.querySelector('.bienvenue__etape--active');
      const limite = etape.querySelector('.bienvenue__pied').getBoundingClientRect().top;
      const rangees = [...etape.querySelectorAll('.propositions .proposition')].map((e) => e.getBoundingClientRect());
      const visuel = etape.querySelector('.jeu__visuel');
      return {
        visibles: rangees.filter((r) => r.bottom <= limite + 0.5).length,
        total: rangees.length,
        visuel: visuel ? Math.round(visuel.getBoundingClientRect().height) : 0,
        enonce: Math.round(etape.querySelector('.bienvenue__enonce').getBoundingClientRect().height),
      };
    });
  } finally {
    await contexte.close();
  }
}

/** Les corps de texte d'iOS aux tailles d'accessibilité 3 à 5, en points. */
export const GRANDS_CORPS = [40, 47, 53];

/** Les bords gauche et droit des boutons du départ qui sortent de l'écran, chacun une phrase. */
export function debordements(boutons, largeur = LARGEUR) {
  return boutons
    .filter((b) => b.gauche < 0 || b.droite > largeur)
    .map((b) => `départ de l’examen à ${b.corps} pt : « ${b.texte} » va de ${b.gauche} à ${b.droite} sur ${largeur}`);
}

/** L'écran de départ, neuf puis avec un examen à reprendre, à un très grand corps. */
async function departAgrandi(navigateur, origine, corps) {
  const contexte = await navigateur.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(15_000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    await page.addInitScript((c) => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('font-size', `${c}px`, 'important'); });
    }, corps);
    const lireBoutons = () => page.evaluate((c) => [...document.querySelectorAll('.depart > .jeu__actions--collant .bouton')].map((e) => {
      const r = e.getBoundingClientRect();
      return { corps: c, texte: e.textContent.trim(), gauche: Math.round(r.left), droite: Math.round(r.right) };
    }), corps);
    await page.goto(`${origine}/examen`, { waitUntil: 'load', timeout: 30_000 });
    await page.getByRole('button', { name: 'Commencer l’examen' }).waitFor();
    const neuf = await lireBoutons();
    await page.getByRole('button', { name: 'Commencer l’examen' }).click();
    await page.waitForSelector('.jeu > .propositions .proposition');
    await page.goto(`${origine}/examen`, { waitUntil: 'load', timeout: 30_000 });
    await page.getByRole('button', { name: /^Reprendre/ }).waitFor();
    return [...neuf, ...(await lireBoutons())];
  } finally {
    await contexte.close();
  }
}

/** Une Fiche remplie : cinq examens blancs, une épreuve dans vingt jours, des questions vues, dont des ratées. */
function progression(ids) {
  const jour = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const questions = Object.fromEntries(ids.map((id, i) => [id, {
    vues: 2, ratees: i % 3 ? 0 : 2, derniereReussie: i % 3 > 0, succes: i % 3, revoirLe: jour(0), vueLe: jour(-1 - (i % 9)),
  }]));
  const examens = [39, 38, 36, 30, 28].map((bonnes, i) => ({ date: jour(-1 - i), bonnes, total: 40, reussi: bonnes >= 35 }));
  return { version: 1, questions, examens, dateExamen: jour(20), activite: { [jour(-1)]: 12, [jour(-2)]: 20 } };
}

/** La Fiche à un très grand corps : ce qui sort de l'écran, et les étiquettes posées sur un texte. */
async function ficheAgrandie(navigateur, origine, corps) {
  const contexte = await navigateur.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(15_000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    const ids = ['balisage', 'feux-marques', 'meteo', 'vhf'].flatMap((t) => [1, 2, 3, 4].map((n) => `${t}-000${n}`));
    await page.addInitScript(([c, etat]) => {
      localStorage.setItem('permis-cotier:progression', etat);
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('font-size', `${c}px`, 'important'); });
    }, [corps, JSON.stringify(progression(ids))]);
    await page.goto(`${origine}/profil`, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('.barres__barre');
    return await page.evaluate(([c, largeur]) => {
      for (const d of document.querySelectorAll('main details')) d.open = true;
      const visibles = [...document.querySelectorAll('main *')].filter((e) => !e.closest('.visuellement-cache') && e.getBoundingClientRect().width);
      const mot = (e) => `« ${e.textContent.trim().slice(0, 40)} »`;
      const sortis = visibles
        .filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > largeur + 0.5; })
        .map((e) => `Fiche à ${c} pt : ${mot(e)} sort de l’écran`);
      const couverts = [...document.querySelectorAll('.barres__barre')].filter((b) => {
        const d = b.querySelector('.barres__date').getBoundingClientRect();
        const s = b.querySelector('.etiquette').getBoundingClientRect();
        return s.left < d.right && s.top < d.bottom && d.top < s.bottom;
      }).map((b) => `Fiche à ${c} pt : le score couvre la date, ${mot(b)}`);
      return [...sortis, ...couverts];
    }, [corps, LARGEUR]);
  } finally {
    await contexte.close();
  }
}

/** Une fenêtre de 1280 × 660 zoomée à 200 %, et deux téléphones zoomés. */
export const FENETRES_BASSES = [[640, 330], [375, 330], [320, 330]];

/** Ce qui manque à une fenêtre basse, chacun une phrase. */
export function defautsBas(mesures) {
  return mesures.flatMap((m) => {
    const ou = `${m.dossier} ${m.chemin} à ${m.largeur} × ${m.hauteur}`;
    return [
      ...(m.basEnonce > m.hautBarre ? [`${ou} : l’énoncé finit à ${m.basEnonce}, la barre du bas commence à ${m.hautBarre}`] : []),
      ...(m.bouton ? [] : [`${ou} : le bouton de validation ne s’atteint pas au défilement`]),
    ];
  });
}

/** L'énoncé le plus long de la banque que sert ce build. */
function enonceLePlusLong(dist) {
  const dossier = join(dist, 'banque/v');
  const fichier = readdirSync(dossier).find((f) => f.endsWith('.json'));
  const { questions } = JSON.parse(readFileSync(join(dossier, fichier), 'utf8'));
  return questions.reduce((long, q) => (q.enonce.length > long.length ? q.enonce : long), '');
}

async function fenetreBasse(navigateur, origine, enonce, chemin, [largeur, hauteur]) {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, serviceWorkers: 'block' });
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(15_000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    await page.route(/\/banque\/v\/.*\.json$/, async (route) => {
      const reponse = await route.fetch();
      const banque = await reponse.json();
      for (const q of banque.questions) if (q.enonce) q.enonce = enonce;
      await route.fulfill({ response: reponse, json: banque });
    });
    await page.goto(origine + chemin, { waitUntil: 'load', timeout: 30_000 });
    if (chemin === '/examen') await page.getByRole('button', { name: /^Commencer/ }).first().click();
    await page.waitForSelector('.jeu > .propositions .proposition');
    await page.waitForTimeout(200);
    return await page.evaluate(() => {
      const barre = document.querySelector('.jeu__pied, .jeu__actions--collant');
      const mesure = {
        basEnonce: Math.round(document.querySelector('.jeu__enonce').getBoundingClientRect().bottom),
        hautBarre: Math.round(barre.getBoundingClientRect().top),
      };
      const bouton = barre.querySelector('.bouton');
      document.documentElement.style.scrollBehavior = 'auto';
      bouton.scrollIntoView({ block: 'center' });
      const r = bouton.getBoundingClientRect();
      const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { ...mesure, bouton: r.top >= 0 && r.bottom <= innerHeight && bouton.contains(dessus) };
    });
  } finally {
    await contexte.close();
  }
}

async function principalBas(dossiers) {
  const { chromium } = await import('playwright-core');
  const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  const mesures = [];
  try {
    for (const dossier of dossiers) {
      const dist = resolve(RACINE, dossier);
      const enonce = enonceLePlusLong(dist);
      const serveur = servir(dist);
      await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
      const origine = `http://127.0.0.1:${serveur.address().port}`;
      try {
        for (const chemin of ['/examen', '/entrainement/barre-route']) {
          for (const fenetre of FENETRES_BASSES) {
            const m = await fenetreBasse(navigateur, origine, enonce, chemin, fenetre);
            mesures.push({ dossier, chemin, largeur: fenetre[0], hauteur: fenetre[1], ...m });
          }
        }
      } finally {
        serveur.close();
      }
    }
  } finally {
    await navigateur.close();
  }
  const fautes = defautsBas(mesures);
  for (const f of fautes) console.log(`  DÉFAUT : ${f}`);
  if (!fautes.length) console.log(`${mesures.length} écrans de 330 px de haut : l’énoncé le plus long n’est pas couvert, le bouton s’atteint.`);
  process.exitCode = fautes.length ? 1 : 0;
}

async function principal() {
  const dist = resolve(RACINE, process.argv[2] ?? 'dist-app');
  if (!existsSync(join(dist, 'examen.html')) && !existsSync(join(dist, 'examen/index.html'))) {
    console.error(`${dist} n’a pas de build : lancer \`npm run build:app\` d’abord.`);
    process.exitCode = 1;
    return;
  }
  const { chromium } = await import('playwright-core');
  const serveur = servir(dist);
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const origine = `http://127.0.0.1:${serveur.address().port}`;
  const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  const toutes = [];
  const departs = [];
  const fiches = [];
  try {
    for (const p of PARCOURS) {
      const m = await parcourir(navigateur, origine, p);
      toutes.push(...m);
      const pire = m.length ? Math.min(...m.map((x) => x.visibles)) : '-';
      console.log(`${p.chemin.padEnd(30)} ${String(m.length).padStart(2)} illustrées, au moins ${pire} proposition(s) visible(s)`);
    }
    const etape3 = await presentation(navigateur, origine);
    console.log(`${'/bienvenue (étape 3)'.padEnd(30)}  1 illustrée, ${etape3.visibles} proposition(s) visible(s) sur ${etape3.total}`);
    toutes.push({ parcours: '/bienvenue (étape 3)', rang: 1, ...etape3 });
    for (const corps of GRANDS_CORPS) departs.push(...(await departAgrandi(navigateur, origine, corps)));
    console.log(`${'/examen (départ, AX3 à AX5)'.padEnd(30)} ${departs.length} boutons mesurés`);
    for (const corps of GRANDS_CORPS) fiches.push(...(await ficheAgrandie(navigateur, origine, corps)));
    console.log(`${'/profil (AX3 à AX5)'.padEnd(30)} ${fiches.length} débordement(s)`);
  } finally {
    await navigateur.close();
    serveur.close();
  }
  const fautes = [...defauts(toutes), ...debordements(departs), ...fiches];
  for (const f of fautes) console.log(`  DÉFAUT : ${f}`);
  if (toutes.length < VUES_AU_MOINS) {
    console.log(`  DÉFAUT : ${toutes.length} questions illustrées vues, il en faut ${VUES_AU_MOINS} pour que la mesure vaille`);
    process.exitCode = 1;
    return;
  }
  if (!fautes.length) console.log(`${toutes.length} questions illustrées à ${LARGEUR} × ${HAUTEUR} : au moins ${MINIMUM} propositions visibles sans défiler.`);
  process.exitCode = fautes.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === '--bas') await principalBas(args.slice(1));
  else await principal();
}
