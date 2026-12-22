import { jourPlus } from './jour';
import { TAILLE_SERIE_PAR_DEFAUT } from './quiz';
import type { Progression } from './quiz';
import { ecrire, lire, stockageParDefaut, type Stockage } from './stockage';

/**
 * Le rappel des questions à revoir : une notification locale, à 18 h, le jour
 * où assez de questions sont dues. Opt-in, coupé par défaut.
 *
 * Il parle de ce qui attend, jamais de la régularité : aucune série, aucun
 * jour d'affilée, aucun « tu nous manques » (décision du 14 octobre, voir
 * `badges.ts`). Ce module est pur ; `natif.ts` pose la notification.
 */

/** Hors de la plage 1700-1707 des rappels d'examen. */
export const ID_RAPPEL_REVISION = 1800;

/**
 * Cinq questions : une série de cinq minutes qui vaut qu'on sorte le
 * téléphone. En dessous, la notification dérangerait pour presque rien ; au
 * dessus (dix, vingt), elle n'arriverait qu'après des jours de retard.
 */
export const SEUIL_RAPPEL = 5;

const HEURE_RAPPEL = 18;

export const CLE_RAPPEL_REVISION = 'permis-cotier:rappel-a-revoir';
const ACTIF = 'oui';

export function rappelActif(stockage: Stockage | null = stockageParDefaut()): boolean {
  return lire(CLE_RAPPEL_REVISION, stockage) === ACTIF;
}

export function reglerRappel(actif: boolean, stockage: Stockage | null = stockageParDefaut()): void {
  ecrire(CLE_RAPPEL_REVISION, actif ? ACTIF : null, stockage);
}

/** L'événement que le réglage envoie à la coquille, qui arme ou coupe le rappel. */
export const EVENEMENT_RAPPEL_REVISION = 'permis-cotier:rappel-a-revoir';

/**
 * `demander` : la permission des notifications ne se demande que quand la
 * personne vient d'activer le réglage, jamais en arrière-plan.
 */
export function annoncerRappelRevision(demander = false): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<boolean>(EVENEMENT_RAPPEL_REVISION, { detail: demander }));
}

export interface RappelRevision {
  quand: Date;
  /** Questions dues ce jour-là, bornées à une série (le rythme choisi). */
  nombre: number;
}

/**
 * Le prochain rappel : le premier jour où au moins `SEUIL_RAPPEL` questions
 * sont dues, à 18 h heure locale. Les échéances passées comptent d'emblée ;
 * si 18 h est déjà passée, ce sera demain. Rien si la progression n'atteint
 * jamais le seuil. `jour` est le jour parisien (`aujourdhui()`).
 */
export function prochainRappel(
  progression: Progression,
  maintenant: Date,
  jour: string,
  rythme: number = TAILLE_SERIE_PAR_DEFAUT,
): RappelRevision | null {
  const echeances = Object.values(progression)
    .map((e) => e.revoirLe)
    .filter((d): d is string => d !== undefined)
    .sort();
  if (echeances.length < SEUIL_RAPPEL) return null;

  const atteint = echeances[SEUIL_RAPPEL - 1]!;
  let cible = atteint > jour ? atteint : jour;
  const [a, m, j] = cible.split('-').map(Number) as [number, number, number];
  let quand = new Date(a, m - 1, j, HEURE_RAPPEL, 0);
  if (quand.getTime() <= maintenant.getTime()) {
    cible = jourPlus(cible, 1);
    const [a2, m2, j2] = cible.split('-').map(Number) as [number, number, number];
    quand = new Date(a2, m2 - 1, j2, HEURE_RAPPEL, 0);
  }

  // Tout ce qui est dû à la date du rappel, la série du jour en jouant au plus `rythme`.
  const dues = echeances.filter((d) => d <= cible).length;
  return { quand, nombre: Math.min(dues, rythme) };
}

export function textesDuRappel(nombre: number): { title: string; body: string } {
  return {
    title: `${nombre} question${nombre > 1 ? 's' : ''} à revoir`,
    body: 'Cinq minutes suffisent pour les repasser.',
  };
}
