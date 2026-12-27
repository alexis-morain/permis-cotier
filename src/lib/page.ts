import { POUR_APP } from './cible';
import { cheminServi } from './seo';
import { PREFIXE_STOCKAGE } from './stockage';
import { PROGRESSION_CHANGEE } from './vivant';

/**
 * Quand la page est prête à recevoir ses écouteurs.
 *
 * Sur le site, chaque page est un chargement complet : le script tourne une
 * fois, au bon moment, et `faire()` s'appelle tout de suite. Dans la coquille,
 * `<ClientRouter />` remplace le `<main>` sans recharger la page : le script
 * ne retourne pas, mais Astro émet `astro:page-load` à chaque navigation, et
 * c'est là qu'il faut se rattacher. Le premier chargement l'émet aussi.
 *
 * Un seul point d'entrée pour les deux cas, pour qu'aucun script de page ne
 * doive connaître la cible.
 *
 * Mais `astro:page-load` part après la capture du nouvel écran : ce que le
 * script y posait (la reprise d'un cours, « Tes erreurs ») arrivait pendant le
 * fondu d'entrée et poussait la page. D'où `astro:after-swap`, qui part juste
 * après l'échange du corps, avant que l'écran ne soit capturé ni peint.
 * `astro:page-load` reste le filet : au premier chargement, qui n'a pas
 * d'échange, et à la première visite d'un écran dont le module n'était pas
 * encore chargé, et n'écoutait donc pas l'échange. Jamais deux fois pour un
 * même écran.
 */
export function quandLaPageEstPrete(faire: () => void): void {
  if (!POUR_APP) {
    faire();
    return;
  }
  let faitALEchange = false;
  document.addEventListener('astro:after-swap', () => {
    faitALEchange = true;
    faire();
  });
  document.addEventListener('astro:page-load', () => {
    if (!faitALEchange) faire();
    faitALEchange = false;
  });
}

/**
 * Dans la coquille, quand l'écran cesse d'être vu : un autre onglet, ou l'app
 * en arrière-plan. Chaque onglet garde sa webview vivante, sans `pagehide` ni
 * échange de page : une voix lancée ici parlerait par-dessus un examen ouvert
 * à côté. Sur le site, rien : écouter en lisant un autre onglet du navigateur
 * est un usage normal. Rend de quoi se détacher.
 */
export function quandLEcranDeLAppSeCache(faire: () => void): () => void {
  if (!POUR_APP) return () => {};
  const siCache = () => {
    if (document.visibilityState === 'hidden') faire();
  };
  document.addEventListener('visibilitychange', siCache);
  return () => document.removeEventListener('visibilitychange', siCache);
}

/** Une miette du fil d'Ariane, telle que `Base.astro` la reçoit. */
interface Miette {
  nom: string;
  chemin: string;
}

/**
 * Les racines des cinq onglets de la coquille. On y arrive par la barre
 * d'onglets, pas par un lien : un bouton « Retour » n'y mènerait nulle part
 * de sensé.
 */
const RACINES_D_ONGLET = new Set(['/', '/accueil', '/cours', '/examen', '/entrainement', '/profil']);

/**
 * Le seul lien que le fil d'Ariane garde dans l'app : l'échelon du dessus.
 *
 * Les miettes arrivent sans l'accueil, qui est ajouté en tête du fil. Une
 * seule miette, c'est donc l'accueil qui est au-dessus. Aucune miette, ou une
 * racine d'onglet : pas de bouton.
 */
export function lienRetour(chemin: string, miettes: readonly Miette[]): Miette | null {
  const nu = chemin.length > 1 ? chemin.replace(/\/+$/, '') : chemin;
  if (miettes.length === 0 || RACINES_D_ONGLET.has(nu)) return null;
  return miettes.length === 1 ? { nom: 'Accueil', chemin: '/' } : (miettes[miettes.length - 2] ?? null);
}

/**
 * La valeur d'`aria-current` d'une entrée de navigation : `'page'` quand la
 * page est dans l'une de ses sections, rien sinon.
 *
 * `Astro.url.pathname` donne le nom du fichier construit, pas l'adresse
 * servie : `/profil.html` sur le site, en format `file`, et `/profil` ou
 * `/profil/` dans la coquille, en format `directory`. Comparé tel quel à
 * `/profil`, il ne marquait aucune page de premier niveau. `cheminServi()`
 * ramène les deux formats à l'adresse que le lien porte.
 */
export function pageCourante(chemin: string, ...sections: string[]): 'page' | undefined {
  const servi = cheminServi(chemin);
  return sections.some((s) => servi === s || servi.startsWith(`${s}/`)) ? 'page' : undefined;
}


/**
 * Les racines où l'on relit la progression quand elle a bougé ailleurs. Toutes,
 * sauf l'examen : l'épreuve s'y joue et son résultat s'y affiche, et rien de
 * ce qu'un autre onglet écrit ne change son écran de départ. Le toucher
 * effacerait le résultat qu'on vient de quitter des yeux.
 */
const RACINES_A_RELIRE = new Set([...RACINES_D_ONGLET].filter((r) => r !== '/examen'));

/**
 * Tout ce que l'app garde, nom et valeur, en une chaîne comparable. `null`
 * quand le stockage manque ou refuse d'être lu.
 */
function photographierLeStockage(): string | null {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return null;
    const cles: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const cle = localStorage.key(i);
      if (cle?.startsWith(PREFIXE_STOCKAGE)) cles.push(cle);
    }
    cles.sort();
    return JSON.stringify(cles.map((cle) => [cle, localStorage.getItem(cle)]));
  } catch {
    // Navigation privée, données de site bloquées : on ne compare rien.
    return null;
  }
}

/**
 * Dire aux îlots d'une racine d'onglet que la progression a changé dans un
 * autre onglet.
 *
 * Chaque onglet de la coquille est sa propre webview, chargée une fois : une
 * leçon faite dans Cours ou une date posée dans la Fiche ne se voyait dans
 * Accueil qu'après avoir tué l'app. La coquille émet `app:onglet` sur
 * `window` chaque fois qu'un onglet revient à l'écran ; on compare alors le
 * stockage à la photo prise quand l'écran a été rendu. S'il a bougé et que
 * l'écran est une racine d'onglet, `window` reçoit `app:progression` : chaque
 * îlot concerné relit `localStorage` et se rend à nouveau (`vivant.ts`).
 * Rien ne recharge la page, donc ni flash, ni îlot relancé, ni défilement perdu.
 *
 * La photo se reprend à chaque écran que le routeur affiche : un écran rendu
 * après une écriture la montre déjà, il n'a rien à relire pour elle. Une page
 * profonde (une leçon, une série) n'est jamais touchée : on y perdrait sa place.
 * L'événement `storage` double `app:onglet` : il ne part pas toujours entre
 * deux webviews, mais quand il part il évite d'attendre le retour de l'onglet.
 */
export function annoncerSiLaProgressionAChange(): void {
  let photo = photographierLeStockage();
  document.addEventListener('astro:page-load', () => {
    photo = photographierLeStockage();
  });

  const comparer = () => {
    const maintenant = photographierLeStockage();
    if (photo === null || maintenant === null || maintenant === photo) return;
    const nu = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, '') : location.pathname;
    if (!RACINES_A_RELIRE.has(nu)) return;
    photo = maintenant;
    window.dispatchEvent(new Event(PROGRESSION_CHANGEE));
  };

  window.addEventListener('app:onglet', comparer);
  window.addEventListener('storage', comparer);
  window.addEventListener('pageshow', (evenement) => {
    if ((evenement as PageTransitionEvent).persisted) comparer();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') comparer();
  });
}
