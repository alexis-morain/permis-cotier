/**
 * Remonter la page quand l'écran change sous le doigt.
 *
 * Un écran qui en remplace un autre sur place (la leçon pas à pas, la question
 * suivante) laisse la page là où le pouce l'avait menée : en bas du texte
 * précédent. Deux défauts en sortaient. La page se raccourcit, le navigateur
 * la ramène d'un coup à sa nouvelle hauteur, puis un défilement doux finissait
 * le trajet : un saut, puis une glissade. Et viser le haut du bloc faisait
 * **descendre** une page déjà en haut ; dans l'app, l'en-tête collé passait
 * alors sur le titre de l'écran.
 *
 * D'où deux règles. On ne descend jamais : on remonte au plus jusqu'au haut du
 * bloc, ou on ne bouge pas. Et on remonte sec, dans la même image que le
 * changement d'écran : c'est le fondu d'entrée de l'écran qui fait la
 * transition, pas le défilement.
 *
 * Une exception : `degagerLEnonce`, sur le site zoomé.
 */

/**
 * Où mettre la page : le haut du bloc moins sa marge, jamais plus bas qu'on
 * n'est, jamais au-dessus du haut de la page.
 */
export function hauteurDeReprise(defilement: number, hautDuBloc: number, marge: number): number {
  return Math.max(0, Math.min(defilement, hautDuBloc - marge));
}

/**
 * Défile sans glisser. `global.css` pose `scroll-behavior: smooth` sur
 * `<html>`, que suit tout `scrollTo` sans option ; `behavior: 'instant'`
 * n'est pas sûr sous Safari 16. On coupe donc le style le temps de l'appel,
 * et on le fait recalculer avant : Chrome lit le style calculé, qui sans cela
 * dit encore `smooth`, et la page glissait quand même.
 */
export function defilerSec(y: number, doc: Document = document): void {
  const fenetre = doc.defaultView;
  if (!fenetre || Math.round(fenetre.scrollY) === Math.round(y)) return;
  const racine = doc.documentElement;
  const avant = racine.style.scrollBehavior;
  racine.style.scrollBehavior = 'auto';
  void fenetre.getComputedStyle(racine).scrollBehavior;
  fenetre.scrollTo(0, y);
  racine.style.scrollBehavior = avant;
}

/**
 * Ramène en vue le haut d'un bloc qui vient de changer : sec, et seulement
 * vers le haut. `marge` est l'espace laissé au-dessus du bloc.
 */
export function remonterAuBloc(bloc: Element, marge: number, doc: Document = document): void {
  const fenetre = doc.defaultView;
  if (!fenetre) return;
  const haut = bloc.getBoundingClientRect().top + fenetre.scrollY;
  const cible = hauteurDeReprise(fenetre.scrollY, haut, marge);
  if (cible < fenetre.scrollY) defilerSec(cible, doc);
}

/**
 * À 200 % de zoom, l'en-tête du site et la barre du bas ne laissaient pas la
 * place d'un énoncé long : sa fin passait sous « Valider », chrono lancé. Dans
 * ce seul cas on descend, jusqu'au haut du jeu : l'en-tête du site sort de
 * l'écran, le compteur et le chrono y restent.
 */
export function degagerLEnonce(enonce: Element, bloc: Element, marge: number, doc: Document = document): void {
  const fenetre = doc.defaultView;
  if (!fenetre || !barreSurLEnonce(enonce, bloc)) return;
  defilerSec(bloc.getBoundingClientRect().top + fenetre.scrollY - marge, doc);
}

/** La barre du bas commence-t-elle au-dessus de la fin de l'énoncé ? */
function barreSurLEnonce(enonce: Element, bloc: Element): boolean {
  const barre = bloc.querySelector('.jeu__actions--collant');
  return !!barre && enonce.getBoundingClientRect().bottom > barre.getBoundingClientRect().top;
}

/**
 * Quand descendre ne suffit pas (fenêtre de 330 px, énoncé de six lignes), la
 * barre ne colle plus pour cette question : elle vient après les propositions,
 * `[data-barre-libre]` dans `quiz.css` et `app-jeu.css`. Mesuré à chaque
 * question plutôt que par `max-height` : une question courte garde « Valider »
 * sous la main, téléphone couché compris. On mesure barre collée, donc
 * l'attribut de la question d'avant part d'abord. Dans l'app, le visuel précède
 * l'énoncé et le pousse en arrivant : on remesure alors.
 */
export function libererLaBarre(enonce: Element, bloc: Element): void {
  const mesurer = () => {
    // Un visuel lent peut arriver après la question suivante.
    if (!enonce.isConnected) return;
    bloc.removeAttribute('data-barre-libre');
    bloc.toggleAttribute('data-barre-libre', barreSurLEnonce(enonce, bloc));
  };
  mesurer();
  bloc.querySelector('.jeu__visuel')?.addEventListener('load', mesurer, { once: true });
}
