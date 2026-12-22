import { POUR_APP } from './cible';
import { lienAppStore } from './seo';

/** Ce que le test lit du navigateur : de quoi se passer d'un vrai `navigator`. */
interface Navigateur {
  userAgent: string;
}

/**
 * Le navigateur tourne-t-il sur un iPhone, un iPad ou un Mac ? C'est là que
 * l'app s'installe. iPadOS 13 et après se présente comme un Mac : le cas se
 * confond avec celui d'un vrai Mac, et les deux sont servis. Android, Windows
 * et Linux ne le sont pas : le lien n'y mènerait nulle part.
 */
export function appareilApple(nav: Navigateur | null = typeof navigator === 'undefined' ? null : navigator): boolean {
  if (!nav) return false;
  // L'agent seul : `platform` ment quand l'agent est remplacé (outils de test),
  // et iPadOS 13+ dit « Macintosh » dans l'un comme dans l'autre.
  return /iPhone|iPad|iPod|Macintosh/.test(nav.userAgent);
}

/**
 * Faut-il dire à ce lecteur que l'app existe ? Sur le site seulement, et sur
 * un appareil Apple. Dans l'app, la page est déjà l'app : la branche part au
 * build. Le test est ici plutôt que dans les composants, dont les mentions de
 * `POUR_APP` sont comptées (`docs/budgets.md`).
 */
export function proposerLApp(): boolean {
  return !POUR_APP && appareilApple();
}

/** La phrase, et son lien : le même texte sur le verdict et en fin de cours. */
export const LIEN_APP = {
  verdict: lienAppStore('site-verdict'),
  finDeCours: lienAppStore('site-fin-cours'),
  texte: 'Révise aussi hors ligne avec l’app, sur iPhone, iPad et Mac.',
} as const;
