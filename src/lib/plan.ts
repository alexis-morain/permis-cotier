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
 *    La veille, il n'y a qu'un geste, l'examen blanc, et pas de phrase : le
 *    conseil de la veille est écrit ailleurs et ne change pas.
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
 *    atteint. Ce qui est fait sort de la liste. Une leçon refaite aujourd'hui compte comme une leçon du jour : la
 *    progression ne garde que la dernière date.
 */
import { aRevoir } from './accueil';
import { dateLisible, jourPlus, joursAvant } from './jour';
import { RYTHME_PAR_DEFAUT, maitriseParTheme, type QuestionConnue } from './profil';
import type { Etat } from './progression';
import { themeParCode } from './themes';

/** Une leçon dans l'ordre du cours. Son thème est le segment du chemin, `/cours/<thème>/<leçon>`. */
export interface LeconDuPlan {
  code: string;
  nom: string;
  chemin: string;
}

const LECONS_PAR_JOUR_MAX = 10;
const JOURS_D_EXAMEN = 7;
const JOURS_D_EXAMEN_MIN = 3;
const THEMES_CITES = 3;

export interface ActionDuJour {
  type: 'examen' | 'cours' | 'serie' | 'theme';
  href: string;
  /** Le libellé du bouton. */
  texte: string;
  /** La même chose dans la phrase du jour. */
  dit: string;
}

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
  /** Le conseil d'ici l'épreuve ; `null` la veille. */
  phrase: string | null;
  aujourdhui: readonly ActionDuJour[];
}

const themeDe = (l: LeconDuPlan) => l.chemin.split('/')[2] ?? '';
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
  const themes = [...new Set(restantes.map(themeDe))].sort((a, b) => poids(b) - poids(a)).slice(0, THEMES_CITES);

  const plan = { jours, leconsRestantes: restantes.length, leconsParJour, joursDExamen, enRetard, ordre, themes };
  const examen: ActionDuJour = { type: 'examen', href: '/examen', texte: 'Faire un examen blanc', dit: 'un examen blanc' };
  if (jours === 1) return { ...plan, phrase: null, aujourdhui: [examen] };

  const aujourdhui: ActionDuJour[] = [];
  if (examenDu(etat, jour, jours, jours <= joursDExamen, lecons.length - restantes.length, lecons.length)) aujourdhui.push(examen);

  const prochaine = ordre.find((l) => etat.lecons[l.code] === undefined);
  const aFaire = Math.min(restantes.length, Math.max(0, leconsParJour - faitesCeJour));
  if (prochaine && aFaire > 0) {
    aujourdhui.push({
      type: 'cours',
      href: prochaine.chemin,
      texte: restantes.length === lecons.length ? 'Commencer le cours' : 'Continuer le cours',
      dit: `${faitesCeJour > 0 ? 'encore ' : ''}${aFaire} leçon${aFaire > 1 ? 's' : ''}`,
    });
  }

  if (aRevoir(etat, banque.map((q) => q.id), jour).etat === 'du') {
    aujourdhui.push({ type: 'serie', href: '/revoir', texte: 'Faire ma série du jour', dit: 'ta série du jour' });
  }

  const faible = maitriseParTheme(etat, banque)[0];
  const objectifAtteint = (etat.activite[jour] ?? 0) >= (etat.profil.rythme ?? RYTHME_PAR_DEFAUT);
  if (aujourdhui.length === 0 && faible && ceMatin === 0 && !objectifAtteint) {
    const nom = themeParCode(faible.code)?.nom ?? faible.code;
    aujourdhui.push({
      type: 'theme',
      href: `/entrainement/${faible.code}`,
      texte: `S’entraîner : ${nom}`,
      dit: `des questions de ${nomDansLaPhrase(faible.code)}`,
    });
  }

  return { ...plan, phrase: phraseDuPlan(plan, etat.dateExamen!, joursDeCours), aujourdhui: aujourdhui.slice(0, 2) };
}

function examenDu(etat: Etat, jour: string, jours: number, unParJour: boolean, faites: number, total: number): boolean {
  const dernier = etat.examens.find((x) => x.total > 0);
  if (!dernier) {
    return unParJour || etat.profil.depart === 'navigue' || etat.profil.depart === 'repasse' || faites >= total / 4;
  }
  const ecart = unParJour ? 1 : jours <= JOURS_D_EXAMEN ? 2 : 7;
  return -(joursAvant(dernier.date, jour) ?? 0) >= ecart;
}

function phraseDuPlan(p: Omit<Plan, 'phrase' | 'aujourdhui'>, date: string, joursDeCours: number): string {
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

/** « Aujourd'hui : 5 leçons, puis un examen blanc. » */
export function phraseDuJour(plan: Plan): string {
  if (plan.aujourdhui.length === 0) return 'Aujourd’hui : c’est fait.';
  return `Aujourd’hui : ${plan.aujourdhui.map((a) => a.dit).join(', puis ')}.`;
}
