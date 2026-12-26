/**
 * Le plan jusqu'à l'épreuve : ce qu'il reste, et quoi faire aujourd'hui.
 *
 * Une fonction pure : la progression, la banque publiée, les leçons dans
 * l'ordre du cours et le jour entrent, le plan sort. Rien n'est rangé : le
 * plan se recalcule à chaque lecture, donc un jour sauté se rattrape tout seul.
 *
 * Les règles :
 *
 * 1. Sans date, le jour J ou une fois la date passée, il n'y a pas de plan.
 *    La veille, un geste, l'examen blanc, et pas de phrase : chaque écran a son
 *    conseil. Dernier examen recalé, les erreurs passent devant, et la phrase le dit.
 * 2. Les sept derniers jours vont aux examens blancs, un par jour. Les jours
 *    d'avant vont au cours, à parts égales, arrondies au-dessus.
 * 3. Jamais plus de dix leçons par jour, une demi-heure. Si dix ne suffisent
 *    pas, le cours prend sur les jours d'examen, jusqu'à n'en laisser que trois.
 * 4. Si même ainsi le cours ne tient pas, le plan le dit et ne donne plus de
 *    rythme : les leçons passent dans l'ordre du poids des thèmes à l'examen
 *    blanc (`cibleJ1`), les plus lourds d'abord.
 * 5. Les trois derniers jours, l'examen blanc passe devant quoi qu'il reste.
 * 6. Avant les jours d'examen, un examen blanc par semaine, et un tous les
 *    deux jours dans la dernière semaine. Le tout premier attend un quart du
 *    cours, sauf chez qui a dit avoir déjà navigué ou repasser l'épreuve.
 * 7. Aujourd'hui, deux choses au plus, dans cet ordre : l'examen blanc s'il est
 *    dû, les leçons du jour, les questions dues. Cours fini et rien de tout ça à
 *    faire, le thème le plus faible, tant que l'objectif du jour n'est pas
 *    atteint. Ce qui est fait sort de la liste. Une leçon refaite aujourd'hui
 *    compte comme une leçon du jour : la progression ne garde que la dernière date.
 *
 * Le calcul est dans `regle-du-jour.ts`, partagé avec la bande de l'accueil ;
 * ce module y ajoute les noms, les phrases et le thème le plus faible.
 */
import { aRevoir } from './accueil';
import { dateLisible, jourPlus } from './jour';
import { cheminMemo } from './memo';
import { maitriseParTheme, type QuestionConnue } from './profil';
import type { Etat } from './progression';
import { JOURS_D_EXAMEN, JOURS_D_EXAMEN_MIN, LECONS_PAR_JOUR_MAX, regleDuJour, themeDe, type ActionDuJour, type LeconDuPlan } from './regle-du-jour';
import { themeParCode } from './themes';

export { phraseDuJour } from './regle-du-jour';
export type { ActionDuJour, LeconDuPlan } from './regle-du-jour';

const THEMES_CITES = 3;

export interface Plan<L extends LeconDuPlan = LeconDuPlan> {
  /** Jours avant l'épreuve, un au moins. */
  jours: number;
  leconsRestantes: number;
  /** Les leçons à faire par jour, celles d'aujourd'hui comprises ; dix au plus. */
  leconsParJour: number;
  /** Les derniers jours, gardés pour un examen blanc par jour. */
  joursDExamen: number;
  /** Le cours entier ne tient pas avant l'épreuve. */
  enRetard: boolean;
  /** Les leçons dans l'ordre à suivre : celui du cours, ou par poids quand il ne tient pas. */
  ordre: readonly L[];
  /** Les thèmes les plus lourds où il reste des leçons, trois au plus. */
  themes: readonly string[];
  /** Le conseil d'ici l'épreuve ; `null` la veille, sauf dernier examen recalé. */
  phrase: string | null;
  aujourdhui: readonly ActionDuJour[];
  /** La veille d'un recalé, le mémo du thème le plus faible. */
  aRelire: { nom: string; href: string } | null;
}

const poids = (theme: string) => themeParCode(theme)?.cibleJ1 ?? 0;

/** Le nom d'un thème au milieu d'une phrase : « feux et marques », mais « VHF et SMDSM ». */
function nomDansLaPhrase(code: string): string {
  const nom = themeParCode(code)?.nom ?? code;
  return /^.\p{Lu}/u.test(nom) ? nom : nom.charAt(0).toLowerCase() + nom.slice(1);
}

export function planDeRevision<L extends LeconDuPlan>(
  etat: Etat,
  banque: readonly QuestionConnue[],
  lecons: readonly L[],
  jour: string,
): Plan<L> | null {
  const dues = aRevoir(etat, banque.map((q) => q.id), jour).etat === 'du';
  const regle = regleDuJour(etat, lecons, dues, jour, poids);
  if (!regle) return null;
  const { jours, restantes, leconsParJour, joursDExamen, joursDeCours, enRetard, ordre, veille, libre, aujourdhui } = regle;
  const themes = [...new Set(restantes.map(themeDe))].sort((a, b) => poids(b) - poids(a)).slice(0, THEMES_CITES);
  const plan = { jours, leconsRestantes: restantes.length, leconsParJour, joursDExamen, enRetard, ordre, themes };
  const faible = libre || veille ? maitriseParTheme(etat, banque)[0] : undefined;
  const nom = faible ? (themeParCode(faible.code)?.nom ?? faible.code) : '';
  if (jours === 1) {
    return { ...plan, phrase: veille, aujourdhui, aRelire: faible ? { nom, href: cheminMemo(faible.code) } : null };
  }

  if (faible) {
    aujourdhui.push({
      type: 'theme',
      href: `/entrainement/${faible.code}`,
      texte: `S’entraîner : ${nom}`,
      dit: `des questions de ${nomDansLaPhrase(faible.code)}`,
    });
  }
  return { ...plan, phrase: phraseDuPlan(plan, etat.dateExamen!, joursDeCours), aujourdhui, aRelire: null };
}

function phraseDuPlan(p: Omit<Plan, 'phrase' | 'aujourdhui' | 'aRelire'>, date: string, joursDeCours: number): string {
  const n = p.leconsRestantes;
  const debutDesExamens = dateLisible(jourPlus(date, -p.joursDExamen));
  const essentiel = p.themes.map(nomDansLaPhrase).join(', ');

  if (n === 0) {
    return p.jours > JOURS_D_EXAMEN
      ? `Le cours est fini. Un examen blanc par semaine, puis un par jour à partir du ${debutDesExamens}.`
      : 'Un examen blanc par jour d’ici là, et tes erreurs entre deux.';
  }
  if (p.jours <= JOURS_D_EXAMEN_MIN) {
    const reste = n === 1 ? 'la leçon qui reste' : n <= LECONS_PAR_JOUR_MAX ? `les ${n} leçons qui restent` : `l’essentiel du cours : ${essentiel}`;
    return `Un examen blanc par jour d’ici là. Entre deux, ${reste}.`;
  }
  if (p.enRetard) return `Le cours entier ne tient pas d’ici là. L’essentiel d’abord : ${essentiel}.`;
  if (joursDeCours === 1) {
    return `${n === 1 ? 'La dernière leçon' : `Les ${n} dernières leçons`} aujourd’hui, puis un examen blanc par jour.`;
  }
  const rythme = p.leconsParJour === 1 ? 'Une leçon' : `${p.leconsParJour} leçons`;
  const dIciLa = joursDeCours > JOURS_D_EXAMEN ? ' D’ici là, un par semaine.' : '';
  return `${rythme} par jour pour finir le cours avant le ${debutDesExamens}, puis un examen blanc par jour.${dIciLa}`;
}
