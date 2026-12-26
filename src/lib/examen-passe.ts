import { calculerResultat, type QuestionJouable } from './quiz';
import { creerSession, type Session } from './session';
import type { DetailExamen, ExamenPasse } from './progression';

/**
 * Un examen blanc passé, rouvert question par question.
 *
 * On garde ce que le candidat a eu sous les yeux et ce qu'il a coché, pas les
 * textes : la banque bouge, et la revue montre la question telle qu'elle est
 * publiée aujourd'hui. La graine voyage avec, pour que les propositions
 * reprennent l'ordre du jour de l'examen.
 */

/**
 * L'adresse d'un examen passé : son rang, le plus récent à 1. Un rang et pas
 * la graine, qui ferait de l'adresse un identifiant dans la mesure d'audience.
 */
export const cheminExamen = (rang: number): string => `/profil/examen?n=${rang}`;

/** Le détail d'un examen, ou `null` : examen d'avant lui, trop ancien, ou illisible. */
export function lireDetail(examen: ExamenPasse | undefined): DetailExamen | null {
  const d = examen?.detail;
  if (typeof d?.graine !== 'number' || !Array.isArray(d.reponses) || d.reponses.length === 0) return null;
  const lisible = d.reponses.every((r) => Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'string');
  return lisible ? d : null;
}

/**
 * La session telle qu'elle était au résultat, pour la revue de fin d'examen.
 * Une question retirée de la banque garde sa place, sans quoi les suivantes
 * changeraient de numéro ; la revue ne la montre pas, et rien ne la dit ratée.
 */
export function rouvrirExamen(
  detail: DetailExamen,
  banque: readonly QuestionJouable[],
): { session: Session; retirees: number } {
  const parId = new Map(banque.map((q) => [q.id, q]));
  const jouees = detail.reponses.map(([id, cases]) => ({ id, question: parId.get(id), cases: [...cases] }));
  const presentes = jouees.flatMap((j) => (j.question ? [{ question: j.question, cases: j.cases }] : []));
  const questions = jouees.map((j) => j.question ?? { id: j.id, theme: '', reponses: [], propositions: [] });
  return {
    session: {
      ...creerSession('examen', questions, detail.graine),
      phase: 'resultat',
      selections: jouees.map((j) => j.cases),
      resultat: {
        ...calculerResultat(presentes.map((p) => p.question), presentes.map((p) => p.cases)),
        total: jouees.length,
      },
    },
    retirees: jouees.length - presentes.length,
  };
}
