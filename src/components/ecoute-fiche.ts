/**
 * Le branchement des commandes d'`EcouteFiche.astro` sur la synthèse vocale.
 *
 * Les commandes n'apparaissent que si la page peut tenir sa promesse : l'API
 * existe, et le système a une voix française. Beaucoup de navigateurs rendent
 * d'abord une liste de voix vide, puis émettent `voiceschanged`. On attend
 * donc un court moment ; si la liste reste vide, on montre le bouton : une
 * liste vide dit « je ne sais pas », pas « je n'en ai pas », et la langue
 * posée sur l'énoncé suffit à la plupart des moteurs. Une liste qui arrive
 * plus tard sans voix française le retire.
 */
import { choisirVoix, creerLecteurDeFiche, type Etat } from '../lib/ecoute';
import { evenement } from '../lib/mesure';
import { quandLEcranDeLAppSeCache } from '../lib/page';

const ATTENTE_DES_VOIX = 1000;

const LIBELLES: Record<Etat, string> = {
  repos: 'Écouter la fiche',
  lecture: 'Pause',
  pause: 'Reprendre',
};

export function monterEcoute(lieu: HTMLElement): void {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
  const synthese = window.speechSynthesis;
  const lire = lieu.querySelector<HTMLButtonElement>('.ecoute__lire')!;
  const arreter = lieu.querySelector<HTMLButtonElement>('.ecoute__arreter')!;
  const annonce = lieu.querySelector<HTMLElement>('[role="status"]')!;
  const morceaux = JSON.parse(lieu.dataset.morceaux ?? '[]') as string[];

  const lecteur = creerLecteurDeFiche(
    morceaux,
    synthese,
    (texte) => new SpeechSynthesisUtterance(texte),
    (etat, fini) => {
      lire.textContent = LIBELLES[etat];
      // « Arrêter » disparaît : le clavier et VoiceOver ne doivent pas perdre leur place.
      if (etat === 'repos' && document.activeElement === arreter) lire.focus();
      arreter.hidden = etat === 'repos';
      // L'état seul, jamais le texte lu : la voix du système le dit déjà.
      annonce.textContent =
        etat === 'lecture' ? 'Lecture en cours' : etat === 'pause' ? 'En pause' : fini ? 'Fin de la fiche' : 'Lecture arrêtée';
    },
  );

  lire.addEventListener('click', () => {
    if (lecteur.etat === 'lecture') {
      lecteur.pause();
      return;
    }
    if (lecteur.etat === 'repos') evenement('fiche-ecoute', { theme: lieu.dataset.ecoute });
    lecteur.lire();
  });
  arreter.addEventListener('click', () => lecteur.arreter());

  const trancher = (attendre: boolean) => {
    const voix = synthese.getVoices();
    if (voix.length === 0 && attendre) return;
    lieu.hidden = voix.length > 0 && !choisirVoix(voix);
  };
  const surVoix = () => trancher(true);
  // Safari 16.0 n'a pas toujours fait de `speechSynthesis` une cible d'événements.
  synthese.addEventListener?.('voiceschanged', surVoix);
  const minuterie = window.setTimeout(() => trancher(false), ATTENTE_DES_VOIX);
  trancher(true);

  // Sans ça, la voix continue sur la page suivante. Le site recharge tout ;
  // la coquille échange le corps (`<ClientRouter />`) et garde la fenêtre.
  const couper = () => lecteur.arreter();
  window.addEventListener('pagehide', couper);
  // Changer d'onglet dans l'app ne quitte pas la fiche : en pause, elle se reprend au retour.
  const detacher = quandLEcranDeLAppSeCache(() => lecteur.pause());
  document.addEventListener(
    'astro:before-swap',
    () => {
      couper();
      window.clearTimeout(minuterie);
      window.removeEventListener('pagehide', couper);
      detacher();
      synthese.removeEventListener?.('voiceschanged', surVoix);
    },
    { once: true },
  );
}
