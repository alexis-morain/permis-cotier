/**
 * La reconstruction du lundi : fait naître l'article du jour.
 *
 * Les articles du guide sont datés (`publieLe`), et c'est le build qui les fait
 * exister. Un article daté du lundi n'existe donc qu'à partir du premier build
 * de ce lundi : ce script le provoque, attend qu'il soit en ligne, vérifie, et
 * prévient les moteurs.
 *
 *   1. relance le build Cloudflare Workers de `main` (Workers Builds, API) ;
 *   2. attend sa fin ;
 *   3. vérifie que l'adresse de chaque article du jour répond 200, et que
 *      `POST {}` sur `/api/signaler` rend 400 (le Worker est bien celui de
 *      `main`, avec ses secrets) ;
 *   4. envoie ces adresses à IndexNow, avec la clé publique de la racine.
 *
 * Lancé par `.github/workflows/guide-lundi.yml`. Il ne commite rien et ne
 * pousse rien : aucun passage de `ci.yml`, donc aucune version de l'app.
 *
 * Variables : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` (secrets du
 * dépôt), `SITE_URL` (domaine, par défaut le site), `JOUR` (AAAA-MM-JJ, pour
 * rejouer un lundi), `A_BLANC=1` (ni build ni IndexNow : seulement les
 * vérifications du site en ligne).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dateValide, publiesLe } from '../src/lib/guide-publication.ts';
import { aujourdhui } from '../src/lib/jour.ts';

const SITE = (process.env.SITE_URL ?? 'https://lepermiscotier.fr').replace(/\/$/, '');
const WORKER = 'permis-cotier';
const BRANCHE = 'main';
const API = 'https://api.cloudflare.com/client/v4';
const A_BLANC = process.env.A_BLANC === '1';
const ATTENTE_BUILD_MS = 25 * 60_000;
const ATTENTE_SITE_MS = 10 * 60_000;
const PAUSE_MS = 15_000;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const echec = (message) => {
  console.error(`ROUGE : ${message}`);
  process.exit(1);
};

const jour = process.env.JOUR || aujourdhui();
if (!dateValide(jour)) echec(`JOUR illisible : « ${jour} »`);

// Les articles qui sortent ce jour-là, lus dans leurs fiches (sans Vite).
const dossier = new URL('../src/articles-guide/', import.meta.url);
const articles = [];
for (const f of readdirSync(dossier).filter((f) => f.endsWith('.ts'))) {
  const { article } = await import(new URL(f, dossier).href);
  articles.push({ slug: article.slug, publieLe: article.publieLe });
}
const duJour = publiesLe(articles, jour);
const adresses = duJour.map((a) => `${SITE}/guide/${a.slug}`);
console.log(`Jour ${jour} : ${duJour.length ? duJour.map((a) => a.slug).join(', ') : 'aucun article à sortir'}.`);

// --- 1 et 2. Le build -------------------------------------------------------

async function cloudflare(chemin, options = {}) {
  const { CLOUDFLARE_API_TOKEN: jeton, CLOUDFLARE_ACCOUNT_ID: compte } = process.env;
  if (!jeton || !compte) echec('CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID sont requis');
  const reponse = await fetch(`${API}/accounts/${compte}/${chemin}`, {
    ...options,
    headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' },
  });
  const corps = await reponse.json().catch(() => ({}));
  if (!reponse.ok || corps.success === false) {
    const raison = (corps.errors ?? []).map((e) => `${e.code} ${e.message}`).join(' ; ') || reponse.statusText;
    echec(`Cloudflare ${options.method ?? 'GET'} ${chemin.split('?')[0]} : ${reponse.status} ${raison}`);
  }
  return corps.result;
}

if (!A_BLANC) {
  const scripts = await cloudflare('workers/scripts');
  const tag = scripts.find((s) => s.id === WORKER)?.tag;
  if (!tag) echec(`Worker « ${WORKER} » introuvable`);
  const declencheurs = await cloudflare(`builds/workers/${tag}/triggers`);
  const production = declencheurs.find((t) => t.branch_includes?.includes(BRANCHE) && !t.branch_excludes?.includes(BRANCHE));
  if (!production) echec(`aucun déclencheur de build pour la branche ${BRANCHE}`);

  const { build_uuid: build } = await cloudflare(`builds/triggers/${production.trigger_uuid}/builds`, {
    method: 'POST',
    body: JSON.stringify({ branch: BRANCHE }),
  });
  console.log(`Build ${build} lancé sur ${BRANCHE}.`);

  const limite = Date.now() + ATTENTE_BUILD_MS;
  for (;;) {
    const etat = await cloudflare(`builds/builds/${build}`);
    if (etat.status === 'stopped') {
      if (etat.build_outcome !== 'success') echec(`build ${build} terminé en « ${etat.build_outcome} »`);
      console.log(`Build ${build} réussi.`);
      break;
    }
    if (Date.now() > limite) echec(`build ${build} toujours « ${etat.status} » après ${ATTENTE_BUILD_MS / 60_000} min`);
    await pause(PAUSE_MS);
  }
}

// --- 3. Le site en ligne ----------------------------------------------------

/** Rejoue `essai` jusqu'à ce qu'il rende `true`, le temps que le déploiement se propage. */
async function jusqua(nom, essai) {
  const limite = Date.now() + ATTENTE_SITE_MS;
  let dernier = '';
  for (;;) {
    try {
      dernier = await essai();
      if (dernier === 'ok') return console.log(`ok : ${nom}`);
    } catch (e) {
      dernier = e.message;
    }
    if (Date.now() > limite) echec(`${nom} : ${dernier}`);
    await pause(PAUSE_MS);
  }
}

for (const adresse of adresses) {
  await jusqua(`${adresse} répond 200`, async () => {
    const r = await fetch(adresse, { redirect: 'manual', headers: { 'Cache-Control': 'no-cache' } });
    return r.status === 200 ? 'ok' : `HTTP ${r.status}`;
  });
}
await jusqua('POST {} sur /api/signaler rend 400', async () => {
  const r = await fetch(`${SITE}/api/signaler`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  return r.status === 400 ? 'ok' : `HTTP ${r.status}`;
});

// --- 4. IndexNow ------------------------------------------------------------

if (adresses.length === 0) {
  console.log('Rien à signaler à IndexNow.');
} else if (A_BLANC) {
  console.log(`À blanc : ${adresses.length} adresse(s) iraient à IndexNow.`);
} else {
  // La clé est le nom d'un fichier .txt de la racine dont le contenu est la clé.
  const racine = new URL('../public/', import.meta.url);
  const fichierCle = readdirSync(racine).find(
    (f) => /^[0-9a-f]{32}\.txt$/.test(f) && readFileSync(new URL(f, racine), 'utf-8').trim() === f.replace('.txt', ''),
  );
  if (!fichierCle) echec('clé IndexNow introuvable à la racine de public/');
  const cle = fichierCle.replace('.txt', '');
  const reponse = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: new URL(SITE).hostname,
      key: cle,
      keyLocation: `${SITE}/${fichierCle}`,
      urlList: [...adresses, `${SITE}/guide`],
    }),
  });
  // 200 : reçu ; 202 : reçu, clé en cours de validation. Le reste est un échec.
  if (reponse.status !== 200 && reponse.status !== 202) echec(`IndexNow a répondu ${reponse.status}`);
  console.log(`IndexNow : ${adresses.length + 1} adresse(s) envoyées (HTTP ${reponse.status}).`);
}

console.log('Reconstruction du lundi terminée.');
