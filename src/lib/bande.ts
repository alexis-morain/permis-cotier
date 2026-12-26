/**
 * La bande d'ouverture de l'accueil, choisie dans la progression.
 *
 * Le nouveau venu garde la bande que le serveur rend. Qui a déjà une trace
 * dans ce navigateur voit à la place la suite logique, avec son dernier état :
 * l'épreuve toute proche, le dernier examen blanc, le cours en cours, ou les
 * questions jouées à l'entraînement. Cette fonction ne fait que choisir ; le
 * rendu est dans `bande-rendu.ts`.
 *
 * Elle tourne avant le premier rendu, dans un script en ligne empaqueté au
 * build (`scripts/bande-avant-rendu.mjs`) : elle n'importe donc que ce que ce
 * script peut porter sans peser, la progression, le jour et `estDue`. Pas la
 * fiche (`profil.ts`), qui tire les notions et le parcours.
 *
 * L'ordre, du plus pressant au plus général :
 *
 * 0. un examen blanc laissé en route, tant que `/examen` sait le reprendre :
 *    le finir passe avant tout, et l'accueil ne propose pas d'en ouvrir un
 *    autre par-dessus. Puis, sauf le jour J et après l'épreuve, la série
 *    d'entraînement quittée en route, tant que son écran sait la reprendre ;
 * 1. l'épreuve a une date : le jour J, le mois qui suit, ou les gestes du plan
 *    (`regle-du-jour.ts`), les mêmes que sur la fiche. Sans autre trace que la
 *    date, seulement à trois jours ou moins ;
 * 2. le dernier examen blanc, reçu ou recalé, sauf si une leçon a été finie
 *    après lui et que le cours n'est pas fini : alors c'est le cours qui
 *    continue, et l'examen est redit dans la phrase ;
 * 3. le cours commencé, puis le cours fini sans examen ;
 * 4. des questions jouées à l'entraînement, sans leçon ni examen ;
 * 5. rien : le nouveau venu. Le questionnaire rempli seul n'est pas une
 *    trace : il n'y a rien à reprendre.
 */
import type { Etat, ExamenPasse } from './progression';
import { TAILLE_SERIE_PAR_DEFAUT, estDue } from './quiz';
import { joursAvant } from './jour';
import { horsPlan, momentDeLEpreuve, regleDuJour, type ActionDuJour } from './regle-du-jour';

/** Une leçon dans l'ordre du parcours, telle que la page la passe. */
export interface LeconBande {
  code: string;
  nom: string;
  chemin: string;
}

export interface ExamenBande {
  bonnes: number;
  total: number;
  erreurs: number;
  /** Jours écoulés depuis, zéro le jour même. */
  depuis: number;
}

export type Bande =
  | { cas: 'nouveau' }
  | { cas: 'enCours'; question: number; total: number }
  | { cas: 'serie'; question: number; total: number; href: string; prochaine: LeconBande | null; coursEntame: boolean }
  | { cas: 'jourJ' | 'apres' }
  | {
      cas: 'echeance';
      jours: number;
      examen: (ExamenBande & { reussi: boolean }) | null;
      /** Les gestes du plan ; vide, la part du jour est faite. */
      aujourdhui: readonly ActionDuJour[];
      /** Le bouton quand la part du jour est faite. */
      enPlus: ActionDuJour;
      /** Le conseil de la veille d'un recalé. */
      veille: string | null;
    }
  | { cas: 'recale' | 'recu'; examen: ExamenBande; aRevoir: number; prochaine: LeconBande | null; coursEntame: boolean }
  | { cas: 'cours'; faites: number; total: number; prochaine: LeconBande; examen: (ExamenBande & { reussi: boolean }) | null; aRevoir: number }
  | { cas: 'coursFini'; total: number; aRevoir: number }
  | { cas: 'entrainement'; vues: number; aRevoir: number; premiere: LeconBande | null };

/**
 * La durée de vie d'une sauvegarde d'examen, celle de `session.ts`. Recopiée :
 * importer `session.ts` ferait porter la correction et le mélange au script en
 * ligne de l'accueil. `bande.test.ts` tient les deux valeurs égales.
 */
export const EXAMEN_REPRIS_MS = 24 * 60 * 60 * 1000;

/** Sans autre trace que la date, l'épreuve prend la bande à ce nombre de jours ou moins. */
const JOURS_D_ECHEANCE = 3;

/** La fiche nomme le thème le plus faible ; ce script n'a pas de quoi le trouver. */
const THEME: ActionDuJour = { type: 'theme', href: '/entrainement', texte: 'S’entraîner par thème', dit: 'un thème à l’entraînement' };

function examenBande(e: ExamenPasse, jour: string): ExamenBande & { reussi: boolean } {
  const avant = joursAvant(e.date, jour);
  return {
    bonnes: e.bonnes,
    total: e.total,
    reussi: e.reussi,
    erreurs: e.total - e.bonnes,
    depuis: avant === null ? 0 : Math.max(0, -avant),
  };
}

/**
 * Les `n` derniers examens blancs terminés, le plus récent en premier : ce
 * que le panneau de la bande montre à droite, sur grand écran. Un examen
 * quitté avant toute réponse (`total` à zéro) ne compte pas.
 */
export function derniersExamens(etat: Etat, n = 3): ExamenPasse[] {
  return etat.examens.filter((x) => x.total > 0).slice(0, n);
}

/**
 * Où en est une sauvegarde qui se reprend encore. Les mêmes refus que
 * `restaurerSession` : proposer de reprendre ce que l'écran de jeu écarterait
 * mènerait à un écran de départ tout neuf.
 */
function reprenable(
  s: NonNullable<Etat['enCours']>,
  ids: readonly string[],
  maintenant: number,
): { question: number; total: number } | null {
  if (maintenant - s.majLe > EXAMEN_REPRIS_MS) return null;
  if (!Array.isArray(s.ids) || !Number.isInteger(s.index) || s.index < 0 || s.index >= s.ids.length) return null;
  const publiees = new Set(ids);
  if (!s.ids.every((id) => publiees.has(id))) return null;
  return { question: s.index + 1, total: s.ids.length };
}

/** L'examen blanc laissé en route, s'il se reprend encore. */
export function examenLaisse(
  etat: Etat,
  ids: readonly string[],
  maintenant: number = Date.now(),
): { question: number; total: number } | null {
  const s = etat.enCours;
  if (!s || s.mode !== 'examen' || (s.theme ?? null) !== null) return null;
  return reprenable(s, ids, maintenant);
}

/** Les adresses des séries : la sauvegarde ne devient un lien que si elle en porte une. */
const ADRESSE_DE_SERIE = /^\/(?:revoir|entrainement\/(?:notion\/)?[a-z0-9-]+)$/;

/**
 * La série d'entraînement quittée en route, et l'adresse qui la reprend. Pas
 * avant la première réponse : l'écran de jeu (`offreReprise` de `Quiz.tsx`)
 * ne la proposerait pas non plus.
 */
export function serieLaissee(
  etat: Etat,
  ids: readonly string[],
  maintenant: number = Date.now(),
): { question: number; total: number; href: string } | null {
  const s = etat.enCoursSerie;
  if (!s || s.mode !== 'entrainement' || !s.theme || !ADRESSE_DE_SERIE.test(s.theme)) return null;
  if (s.index === 0 && !(s.corrigee && s.selections[0]?.length)) return null;
  const ou = reprenable(s, ids, maintenant);
  return ou && { ...ou, href: s.theme };
}

export function choisirBande(
  etat: Etat,
  lecons: readonly LeconBande[],
  ids: readonly string[],
  jour: string,
  /** Le poids de chaque thème à l'examen blanc, pour l'ordre des leçons quand le cours ne tient pas. */
  poids: Readonly<Record<string, number>>,
  maintenant: number = Date.now(),
): Bande {
  const laisse = examenLaisse(etat, ids, maintenant);
  if (laisse) return { cas: 'enCours', ...laisse };

  // Les dues que la série du jour de `/revoir` prendra : bornées à la banque
  // publiée, plafonnées au rythme, qui est la taille de série de
  // `serieDuJour`. Le reste de la série, s'il y en a, est fait de neuves.
  const publiees = ids.filter((id) => etat.questions[id] !== undefined);
  const dues = publiees.filter((id) => estDue(etat.questions[id], jour)).length;
  const aRevoir = Math.min(dues, etat.profil.rythme ?? TAILLE_SERIE_PAR_DEFAUT);

  const suivies = lecons.filter((l) => etat.lecons[l.code] !== undefined);
  const prochaine = lecons.find((l) => etat.lecons[l.code] === undefined) ?? null;
  const derniere = suivies.reduce((d, l) => (etat.lecons[l.code]!.faiteLe > d ? etat.lecons[l.code]!.faiteLe : d), '');

  const passe = etat.examens.find((x) => x.total > 0) ?? null;
  const examen = passe ? examenBande(passe, jour) : null;

  const moment = momentDeLEpreuve(etat.dateExamen, jour);
  if (moment) return { cas: moment };
  const serie = serieLaissee(etat, ids, maintenant);
  if (serie) return { cas: 'serie', ...serie, prochaine, coursEntame: suivies.length > 0 };
  const regle = regleDuJour(etat, lecons, dues > 0, jour, (t) => poids[t] ?? 0);
  if (regle && (regle.jours <= JOURS_D_ECHEANCE || passe || suivies.length > 0 || publiees.length > 0)) {
    const { jours, veille, libre } = regle;
    return {
      cas: 'echeance',
      jours,
      examen,
      aujourdhui: libre ? [THEME] : regle.aujourdhui,
      enPlus: horsPlan(etat, lecons, dues > 0),
      veille,
    };
  }

  if (passe && examen) {
    if (prochaine && derniere > passe.date) {
      return { cas: 'cours', faites: suivies.length, total: lecons.length, prochaine, examen, aRevoir };
    }
    const { reussi: _, ...sansVerdict } = examen;
    return { cas: passe.reussi ? 'recu' : 'recale', examen: sansVerdict, aRevoir, prochaine, coursEntame: suivies.length > 0 };
  }

  if (suivies.length > 0) {
    return prochaine
      ? { cas: 'cours', faites: suivies.length, total: lecons.length, prochaine, examen: null, aRevoir }
      : { cas: 'coursFini', total: lecons.length, aRevoir };
  }

  if (publiees.length > 0) return { cas: 'entrainement', vues: publiees.length, aRevoir, premiere: lecons[0] ?? null };

  return { cas: 'nouveau' };
}
