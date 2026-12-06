/**
 * La présentation de l'app, montrée une fois au lancement : ce que la logique
 * en sait, sans React ni horloge, pour que chaque cas se teste.
 *
 * Quatre choses se décident ici : si elle a déjà été vue (une clé de
 * `localStorage`), les nombres qu'elle annonce (comptés dans les données, jamais
 * écrits en dur), la question qu'on y essaie, et ce qu'elle propose à la fin.
 */
import type { QuestionAffichable } from './affichable';
import type { LeconAccueil } from './accueil';
import type { Etat } from './progression';
import { ecrire, lire, PREFIXE_STOCKAGE, stockageParDefaut, type Stockage } from './stockage';

/**
 * Le jour où la présentation a été vue, sous le préfixe du site comme tout ce
 * que l'app garde. Ce n'est pas la progression : « Effacer ma progression » ne
 * la remet pas à voir. L'écriture est comparée par `annoncerSiLaProgressionAChange`
 * (`page.ts`), qui n'en fait qu'une relecture de plus des îlots d'une racine
 * d'onglet : sans conséquence, et la clé reste ainsi rangée avec les autres.
 */
export const CLE_BIENVENUE = `${PREFIXE_STOCKAGE}bienvenue`;

export function bienvenueVue(stockage: Stockage | null = stockageParDefaut()): boolean {
  return lire(CLE_BIENVENUE, stockage) !== null;
}

/** Date du jour parisien. La première date reste : revoir la présentation ne la réécrit pas. */
export function marquerBienvenueVue(jour: string, stockage: Stockage | null = stockageParDefaut()): void {
  if (bienvenueVue(stockage)) return;
  ecrire(CLE_BIENVENUE, jour, stockage);
}

/** 657 devient 600 : on annonce ce qu'on tient, jamais plus. */
export function arrondiALaCentaine(n: number): number {
  return n < 100 ? n : Math.floor(n / 100) * 100;
}

/** « Plus de 600 questions » quand le compte n'est pas rond, « 600 questions » quand il l'est. */
export function phraseQuestions(n: number): string {
  const rond = arrondiALaCentaine(n);
  const mot = rond > 1 ? 'questions' : 'question';
  return rond < n ? `Plus de ${rond} ${mot}` : `${rond} ${mot}`;
}

export interface ChapitreDuParcours {
  titre: string;
  lecons: number;
}

/** Les chapitres dans l'ordre du parcours, avec le nombre de leçons de chacun. */
export function chapitresDuParcours(lecons: readonly LeconAccueil[]): ChapitreDuParcours[] {
  const chapitres: ChapitreDuParcours[] = [];
  for (const l of lecons) {
    const dernier = chapitres[chapitres.length - 1];
    if (dernier && dernier.titre === l.chapitre) dernier.lecons += 1;
    else chapitres.push({ titre: l.chapitre, lecons: 1 });
  }
  return chapitres;
}

/** Deux bonnes réponses et un visuel : ce qui fait voir, d'un coup, comment se joue une question. */
export const ID_QUESTION_ESSAI = 'barre-route-0029';

/**
 * La question qu'on essaie à l'étape 3. Celle qu'on a choisie ; si elle a quitté
 * la banque, une autre illustrée à deux bonnes réponses, puis une illustrée,
 * puis la première venue. Banque vide : rien, et l'étape saute.
 */
export function questionDEssai(questions: readonly QuestionAffichable[]): QuestionAffichable | null {
  const choisie = questions.find((q) => q.id === ID_QUESTION_ESSAI);
  if (choisie) return choisie;
  return (
    questions.find((q) => q.visuel && q.reponses.length === 2) ??
    questions.find((q) => q.visuel) ??
    questions[0] ??
    null
  );
}

export type Etape = 'bienvenue' | 'cours' | 'essai' | 'examen' | 'revision';

export function etapesDeLaPresentation(avecEssai: boolean): Etape[] {
  return avecEssai ? ['bienvenue', 'cours', 'essai', 'examen', 'revision'] : ['bienvenue', 'cours', 'examen', 'revision'];
}

export type Suite = { genre: 'premiere-lecon'; chemin: string } | { genre: 'accueil' };

/** Aucune leçon faite : la première du parcours. Sinon on rend l'accueil. */
export function suiteDeLaPresentation(etat: Etat, lecons: readonly LeconAccueil[]): Suite {
  const premiere = lecons[0];
  if (premiere && Object.keys(etat.lecons).length === 0) return { genre: 'premiere-lecon', chemin: premiere.chemin };
  return { genre: 'accueil' };
}
