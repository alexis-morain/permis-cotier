/**
 * L'historique d'un onglet de la coquille iOS.
 *
 * Chaque onglet est sa propre webview, et le routeur d'Astro y numérote les
 * entrées d'historique (`history.state.index`) sans dire quelle page se cache
 * derrière. Or deux gestes en ont besoin :
 *
 * - la croix d'une série doit revenir à l'écran d'où l'on vient, dans le même
 *   onglet. Un lien vers `/entrainement` y voyait une racine d'onglet et
 *   basculait, laissant l'onglet quitté sur sa série, sans barre ;
 * - « Retour » monte d'un échelon fixe : depuis l'Accueil, une leçon renvoyait
 *   au chapitre du Cours, puis au Cours, tous sous l'onglet Accueil.
 *
 * On note donc la page de chaque entrée dans `sessionStorage` (une webview,
 * une session) à chaque page affichée. « Revenir » n'est qu'un
 * `history.back()` quand l'entrée d'avant est connue ; sinon (arrivée directe,
 * app relancée) le lien hiérarchique ou le repli fait le travail.
 *
 * Rien ici ne sert sur le site : seule la coquille appelle `noterLaPage`
 * (`Coquille.astro`), et l'écran de jeu ne s'en sert que dans l'app.
 */

const CLE = 'permis-cotier:historique-onglet';

type Carte = Record<string, string>;

function lire(stockage: Storage): Carte {
  try {
    const brut = JSON.parse(stockage.getItem(CLE) ?? '{}');
    return brut && typeof brut === 'object' ? (brut as Carte) : {};
  } catch {
    return {};
  }
}

function ecrire(stockage: Storage, carte: Carte): void {
  try {
    stockage.setItem(CLE, JSON.stringify(carte));
  } catch {
    // Quota ou stockage fermé : on ne saura pas d'où l'on vient, le repli sert.
  }
}

function normaliser(chemin: string): string {
  return chemin.length > 1 ? chemin.replace(/\/(index\.html)?(?=$|\?)/, '') : chemin;
}

function indexDe(hist: Pick<History, 'state'>): number | null {
  const i = (hist.state as { index?: unknown } | null)?.index;
  return typeof i === 'number' && Number.isInteger(i) && i >= 0 ? i : null;
}

/**
 * La page affichée est celle de l'entrée courante : on la range sous son
 * numéro, et on oublie les entrées d'après, que cette page vient de remplacer.
 */
export function noterLaPage(
  hist: Pick<History, 'state'> = history,
  adresse: Pick<Location, 'pathname' | 'search'> = location,
  stockage: Storage = sessionStorage,
): void {
  const index = indexDe(hist);
  if (index === null) return;
  const carte = lire(stockage);
  for (const cle of Object.keys(carte)) {
    if (Number(cle) > index) delete carte[cle];
  }
  carte[String(index)] = normaliser(adresse.pathname) + adresse.search;
  ecrire(stockage, carte);
}

/** La page de l'entrée d'avant, ou `null` si l'on est arrivé là directement. */
export function cheminPrecedent(
  hist: Pick<History, 'state'> = history,
  stockage: Storage = sessionStorage,
): string | null {
  const index = indexDe(hist);
  if (index === null || index === 0) return null;
  return lire(stockage)[String(index - 1)] ?? null;
}

/**
 * La croix d'une série : revient à l'écran d'origine si l'on sait d'où l'on
 * vient, sinon va au repli. Rend ce qui a été fait.
 */
export function revenirOuAller(
  repli: string,
  hist: Pick<History, 'state' | 'back'> = history,
  aller: (chemin: string) => void = (chemin) => location.assign(chemin),
): 'arriere' | 'repli' {
  if (cheminPrecedent(hist) !== null) {
    hist.back();
    return 'arriere';
  }
  aller(repli);
  return 'repli';
}

/**
 * Le clic sur « Retour » d'une page : suit l'historique de l'onglet quand
 * l'écran d'avant est une page du site, laisse le lien hiérarchique faire
 * sinon. À poser en bulle sur `document`. Rend `true` si le clic a été pris.
 */
export function suivreLeRetour(clic: MouseEvent, hist: Pick<History, 'state' | 'back'> = history): boolean {
  if (clic.defaultPrevented || clic.button !== 0) return false;
  if (clic.metaKey || clic.ctrlKey || clic.shiftKey || clic.altKey) return false;
  const cible = clic.target;
  if (!(cible instanceof Element)) return false;
  if (cible.closest('.retour__lien')) {
    if (cheminPrecedent(hist) === null) return false;
    clic.preventDefault();
    hist.back();
    return true;
  }
  // « Revenir à ta série » : le lien posé par la leçon (`lecon-site.ts`).
  const serie = cible.closest<HTMLAnchorElement>('a[data-mesure="lecon-retour-serie"]');
  if (serie && suivreLeRetourDeLaSerie(new URL(serie.href, 'https://app.invalid').pathname, hist)) {
    clic.preventDefault();
    return true;
  }
  return false;
}

/**
 * « Revenir à ta série », depuis la leçon d'une question ratée : si l'entrée
 * d'avant est cette série, on y revient par l'historique, au lieu d'empiler
 * une seconde copie de la série (que la croix ramènerait ensuite à la leçon).
 */
export function suivreLeRetourDeLaSerie(
  chemin: string,
  hist: Pick<History, 'state' | 'back'> = history,
): boolean {
  // La série d'avant peut porter une requête (`/revoir?examen=…`) : on compare les pages.
  const avant = cheminPrecedent(hist)?.split('?')[0];
  if (avant === undefined || avant !== normaliser(chemin)) return false;
  hist.back();
  return true;
}
