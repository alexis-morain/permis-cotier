/**
 * Quoi faire aujourd'hui, d'après la date de l'épreuve : la règle du plan
 * (`plan.ts` en dit les raisons), sans les noms de thèmes ni la fiche.
 *
 * À part pour une raison de poids : la bande de l'accueil du site tourne dans
 * un script en ligne et doit dire la même chose que la Fiche. Ce module n'importe
 * donc que le jour et la taille d'une série ; le poids des thèmes et les questions
 * dues lui sont donnés.
 */
import { jourPlus, joursAvant } from './jour';
import type { Etat } from './progression';
import { TAILLE_SERIE_PAR_DEFAUT } from './quiz';

/** Une leçon dans l'ordre du cours. Son thème est le segment du chemin, `/cours/<thème>/<leçon>`. */
export interface LeconDuPlan {
  code: string;
  nom: string;
  chemin: string;
}

export interface ActionDuJour {
  type: 'examen' | 'cours' | 'serie' | 'erreurs' | 'theme';
  href: string;
  /** Le libellé du bouton. */
  texte: string;
  /** La même chose dans la phrase du jour. */
  dit: string;
}

export const LECONS_PAR_JOUR_MAX = 10;
export const JOURS_D_EXAMEN = 7;
export const JOURS_D_EXAMEN_MIN = 3;
/** Au-delà, on ne demande plus « Alors, reçu ? ». */
const JOURS_APRES = 30;

const EXAMEN: ActionDuJour = { type: 'examen', href: '/examen', texte: 'Faire un examen blanc', dit: 'un examen blanc' };
const SERIE: ActionDuJour = { type: 'serie', href: '/revoir', texte: 'Faire ma série du jour', dit: 'ta série du jour' };
const ERREURS: ActionDuJour = { type: 'erreurs', href: '/profil/erreurs', texte: 'Revoir mes erreurs', dit: 'tes erreurs' };

/** Le conseil de la veille quand le dernier examen blanc est recalé. */
export const VEILLE_RECALE = 'Revois d’abord tes erreurs, puis fais un seul examen blanc, et dors.';
/** Le même, une fois les erreurs revues. */
export const VEILLE_REVUE = 'Tes erreurs sont revues. Un seul examen blanc ce soir, puis dors.';

/**
 * Après la date. Les deux liens ne portent ni mesure ni ancre : l'un ou l'autre
 * dirait à Umami ce que le candidat a répondu.
 */
export const APRES = {
  titre: 'Alors, reçu ?',
  phrase: 'Si oui, la formation pratique se valide dans les dix-huit mois. Sinon, pose une nouvelle date et le plan repart.',
  oui: { texte: 'Oui, voir la suite', href: '/guide/examen-du-permis-cotier' },
  non: 'Pas cette fois, je pose une date',
} as const;

/** Le jour J, ou « après » pendant un mois : les jours où le plan n'a plus rien à dire. */
export function momentDeLEpreuve(date: string | null, jour: string): 'jourJ' | 'apres' | null {
  const jours = date ? joursAvant(date, jour) : null;
  if (jours === null || jours > 0 || jours < -JOURS_APRES) return null;
  return jours === 0 ? 'jourJ' : 'apres';
}

export const themeDe = (l: LeconDuPlan) => l.chemin.split('/')[2] ?? '';

export function regleDuJour<L extends LeconDuPlan>(
  etat: Etat,
  lecons: readonly L[],
  /** Des questions attendent dans `/revoir`. */
  dues: boolean,
  jour: string,
  poids: (theme: string) => number,
) {
  const jours = etat.dateExamen ? joursAvant(etat.dateExamen, jour) : null;
  if (jours === null || jours < 1) return null;

  // Le rythme se compte depuis ce matin : sinon il baisserait à chaque leçon finie.
  const restantes = lecons.filter((l) => etat.lecons[l.code] === undefined);
  const faitesCeJour = lecons.filter((l) => etat.lecons[l.code]?.faiteLe === jour).length;
  const ceMatin = restantes.length + faitesCeJour;

  const joursQuIlFaut = Math.ceil(ceMatin / LECONS_PAR_JOUR_MAX);
  const enRetard = ceMatin > 0 && jours - joursQuIlFaut < JOURS_D_EXAMEN_MIN;
  const joursDExamen = Math.min(jours, enRetard ? JOURS_D_EXAMEN_MIN : Math.min(JOURS_D_EXAMEN, jours - joursQuIlFaut));
  const joursDeCours = ceMatin > 0 ? jours - joursDExamen : 0;
  const leconsParJour = enRetard ? Math.min(ceMatin, LECONS_PAR_JOUR_MAX) : joursDeCours > 0 ? Math.ceil(ceMatin / joursDeCours) : 0;

  // Le tri est stable : à l'intérieur d'un thème, l'ordre du cours reste.
  const ordre = enRetard ? [...lecons].sort((a, b) => poids(themeDe(b)) - poids(themeDe(a))) : lecons;
  const dernier = etat.examens.find((x) => x.total > 0);
  const aujourdhui: ActionDuJour[] = [];
  /** La veille d'un recalé : le conseil change. Sinon chaque écran garde le sien. */
  let veille: string | null = null;
  /** Cours fini, rien de dû, objectif du jour pas atteint : place au thème le plus faible. */
  let libre = false;

  if (jours === 1) {
    if (dernier && !dernier.reussi) {
      veille = dues ? VEILLE_RECALE : VEILLE_REVUE;
      if (dues) aujourdhui.push(ERREURS);
    }
    aujourdhui.push(EXAMEN);
  } else {
    const unParJour = jours <= joursDExamen;
    const ecart = unParJour ? 1 : jours <= JOURS_D_EXAMEN ? 2 : 7;
    const du = dernier
      ? -(joursAvant(dernier.date, jour) ?? 0) >= ecart
      : unParJour || dejaPret(etat) || lecons.length - restantes.length >= lecons.length / 4;
    if (du) aujourdhui.push(EXAMEN);

    const prochaine = ordre.find((l) => etat.lecons[l.code] === undefined);
    const aFaire = Math.min(restantes.length, Math.max(0, leconsParJour - faitesCeJour));
    if (prochaine && aFaire > 0) {
      aujourdhui.push(lecon(prochaine, restantes.length < lecons.length, `${faitesCeJour > 0 ? 'encore ' : ''}${aFaire} leçon${aFaire > 1 ? 's' : ''}`));
    }
    if (dues) aujourdhui.push(SERIE);
    libre = aujourdhui.length === 0 && ceMatin === 0 && (etat.activite[jour] ?? 0) < (etat.profil.rythme ?? TAILLE_SERIE_PAR_DEFAUT);
  }

  return { jours, restantes, leconsParJour, joursDExamen, joursDeCours, enRetard, ordre, veille, libre, aujourdhui: aujourdhui.slice(0, 2) };
}

const dejaPret = (etat: Etat) => etat.profil.depart === 'navigue' || etat.profil.depart === 'repasse';

const lecon = (l: LeconDuPlan, entame: boolean, dit: string): ActionDuJour => ({
  type: 'cours',
  href: l.chemin,
  texte: entame ? 'Continuer le cours' : 'Commencer le cours',
  dit,
});

/**
 * Sans plan, ou la part du jour faite : ce qui est dû, sinon le cours, sinon
 * l'examen blanc. Qui a déjà navigué ou repasse l'épreuve va droit à l'examen.
 */
export function horsPlan(etat: Etat, lecons: readonly LeconDuPlan[], dues: boolean): ActionDuJour {
  if (dues) return SERIE;
  const prochaine = lecons.find((l) => etat.lecons[l.code] === undefined);
  if (!prochaine || dejaPret(etat)) return EXAMEN;
  return lecon(prochaine, lecons.some((l) => etat.lecons[l.code] !== undefined), 'le cours');
}

/** « Aujourd'hui : 5 leçons, puis un examen blanc. » */
export function phraseDuJour({ aujourdhui }: { aujourdhui: readonly ActionDuJour[] }): string {
  if (aujourdhui.length === 0) return 'Aujourd’hui : c’est fait. Le reste est en plus.';
  return `Aujourd’hui : ${aujourdhui.map((a) => a.dit).join(', puis ')}.`;
}
