import { appliquerApparence, choisirApparence, lireApparence, type Apparence } from './apparence';
import { badgesLisibles } from './badges';
import { POUR_APP } from './cible';
import { dateLisible, enDate } from './jour';
import { RYTHMES } from './profil';
import {
  CLE_STOCKAGE,
  VERSION_STOCKAGE,
  annoncerDateExamen,
  charger,
  profilVide,
  rienRevise,
  type Etat,
  type ExamenPasse,
  type Profil,
} from './progression';
import { annoncerRappelRevision, rappelActif, reglerRappel } from './rappel-revision';
import { reglerSon, sonActif } from './son';
import { ecrire } from './stockage';

/**
 * Emporter sa progression : un fichier qu'on exporte ici et qu'on importe
 * ailleurs, du site vers l'app comme d'un téléphone au suivant. Rien ne passe
 * par un serveur.
 *
 * Hors de `progression.ts`, que le script en ligne de l'accueil embarque.
 *
 * L'import remplace, il ne fusionne pas : les compteurs d'une question
 * (vues, ratées, réussites de suite) et les réponses par jour ne disent pas
 * d'où ils viennent, et deux appareils partis du même fichier compteraient
 * deux fois ce qu'ils ont en commun.
 *
 * `charger()` répare en écartant ce qui est abîmé : c'est juste pour l'état
 * de l'appareil, qu'on n'a qu'en un exemplaire. Un fichier, lui, est pris
 * entier ou refusé : on ne remplace pas une progression par des restes.
 */
export const FORMAT = 'permis-cotier-progression';

/** Une progression complète pèse moins de 300 ko. Au-delà, ce n'est pas la nôtre. */
export const TAILLE_MAX = 3_000_000;

interface ReglagesEmportes {
  /** Site seul : l'app suit le système. */
  apparence?: Apparence;
  /** App seule. */
  son?: boolean;
  rappel?: boolean;
}

export type Refus = 'etranger' | 'abime' | 'plus-recent';
export interface Lu {
  ok: true;
  etat: Etat;
  reglages: ReglagesEmportes;
}

/* ------------------------------------------------------------------------ */
/* Ce qu'une valeur doit être pour entrer                                    */

type Brut = Record<string, unknown>;
type Garde = (v: unknown) => boolean;

const objet = (v: unknown): v is Brut => !!v && typeof v === 'object' && !Array.isArray(v);
const nombre: Garde = (v) => typeof v === 'number' && Number.isFinite(v);
const booleen: Garde = (v) => typeof v === 'boolean';
const entier = (v: unknown, min: number, max = 1_000_000): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const motif = (re: RegExp): Garde => (v) => typeof v === 'string' && re.test(v);
const texte = (max: number): Garde => (v) => typeof v === 'string' && v.length <= max;
/** Un identifiant de question, de leçon, de thème : ce que la banque écrit. */
const code = motif(/^[a-z0-9-]{1,80}$/);
/** Un vrai jour du calendrier : `Date` prend le 31 février pour le 3 mars. */
const jour: Garde = (v) =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && enDate(v)?.toISOString().slice(0, 10) === v;

const facultatif = (garde: Garde): Garde => (v) => v === undefined || garde(v);
const ouNul = (garde: Garde): Garde => (v) => v === null || garde(v);
const liste = (garde: Garde, max: number): Garde => (v) => Array.isArray(v) && v.length <= max && v.every(garde);
const table = (cle: Garde, garde: Garde, max: number): Garde => (v) =>
  objet(v) && Object.keys(v).length <= max && Object.entries(v).every(([c, x]) => cle(c) && garde(x));

const score: Garde = (v) => objet(v) && entier(v.total, 0) && entier(v.bonnes, 0, v.total);

const question: Garde = (v) =>
  objet(v) &&
  entier(v.vues, 1) &&
  entier(v.ratees, 0, v.vues) &&
  booleen(v.derniereReussie) &&
  jour(v.vueLe) &&
  // Absent d'avant le rappel espacé : `migrerQuestions` le déduit.
  (v.succes === undefined || entier(v.succes, 0, v.vues)) &&
  facultatif(jour)(v.dernierSuccesLe) &&
  facultatif(jour)(v.revoirLe);

const note: Garde = (v) => score(v) && objet(v) && jour(v.date) && booleen(v.reussi) && facultatif(nombre)(v.graine);
const reponse: Garde = (v) => Array.isArray(v) && v.length === 2 && code(v[0]) && motif(/^[a-z]{0,10}$/)(v[1]);
const detail: Garde = (v) => objet(v) && nombre(v.graine) && liste(reponse, 200)(v.reponses);
const examen: Garde = (v) =>
  note(v) && objet(v) && facultatif(table(code, score, 100))(v.parTheme) && facultatif(detail)(v.detail);

const lecon: Garde = (v) => score(v) && objet(v) && jour(v.faiteLe);

const ligneDuJournal: Garde = (v) => objet(v) && code(v.id) && booleen(v.juste) && facultatif(nombre)(v.ms);
const serie: Garde = (v) =>
  objet(v) &&
  (v.mode === 'examen' || v.mode === 'entrainement') &&
  ouNul(texte(200))(v.theme) &&
  liste(code, 2000)(v.ids) &&
  entier(v.index, 0, (v.ids as unknown[]).length - 1) &&
  liste(liste(motif(/^[a-z]$/), 10), (v.ids as unknown[]).length)(v.selections) &&
  liste(ligneDuJournal, (v.ids as unknown[]).length)(v.journal) &&
  ouNul(nombre)(v.echeance) &&
  nombre(v.majLe) &&
  facultatif(nombre)(v.graine) &&
  facultatif(booleen)(v.corrigee);

const badges: Garde = (v) =>
  objet(v) && [v.parcouru, v.retenu, v.sur].every(facultatif(jour));

const CHAMPS_DU_PROFIL: { [C in keyof Profil]: Garde } = {
  prenom: texte(40),
  motivations: liste(code, 20),
  phrase: texte(160),
  depart: ouNul(code),
  rythme: ouNul((v) => RYTHMES.some((r) => r.questions === v)),
  rempliLe: ouNul(jour),
};
const CLES_DU_PROFIL = Object.keys(CHAMPS_DU_PROFIL) as (keyof Profil)[];

/** Tout sauf les champs obligatoires peut manquer : les champs sont venus un à un, sans changer la version. */
const CHAMPS: { [C in Exclude<keyof Etat, 'version'>]: Garde } = {
  questions: table(code, question, 10_000),
  examens: liste(examen, 50),
  dateExamen: facultatif(ouNul(jour)),
  enCours: facultatif(ouNul(serie)),
  enCoursSerie: facultatif(ouNul(serie)),
  lecons: facultatif(table(code, lecon, 2000)),
  profil: facultatif((v) => objet(v) && CLES_DU_PROFIL.every((c) => facultatif(CHAMPS_DU_PROFIL[c])(v[c]))),
  activite: facultatif(table(jour, (n) => entier(n, 1), 400)),
  badges: facultatif(table(code, badges, 100)),
};

const REGLAGES: { [C in keyof Required<ReglagesEmportes>]: Garde } = {
  apparence: (v) => v === 'auto' || v === 'clair' || v === 'sombre',
  son: booleen,
  rappel: booleen,
};

/* ------------------------------------------------------------------------ */
/* Écrire le fichier                                                         */

export function nomDuFichier(date: string): string {
  return `${FORMAT}-${date}.json`;
}

const garder = <T>(entrees: Record<string, T>, garde: Garde, cle: Garde = code): Record<string, T> =>
  Object.fromEntries(Object.entries(entrees).filter(([c, v]) => cle(c) && garde(v)));

/** Un examen dont seul le détail est illisible garde sa note. */
function examenExportable(x: ExamenPasse): ExamenPasse[] {
  if (examen(x)) return [x];
  const { date, bonnes, total, reussi } = x;
  const nu = { date, bonnes, total, reussi };
  return note(nu) ? [nu] : [];
}

/**
 * L'état de l'appareil, sans l'entrée abîmée qui traînerait : `charger` en
 * laisse passer que l'import refuserait, et un export qui ne se relit pas ne
 * se découvrirait que sur l'autre appareil.
 */
function exportable(etat: Etat): Etat {
  const profil = { ...profilVide(), ...etat.profil };
  const vide = profilVide();
  return {
    ...etat,
    questions: garder(etat.questions, question),
    examens: etat.examens.flatMap(examenExportable).slice(0, 50),
    dateExamen: jour(etat.dateExamen) ? etat.dateExamen : null,
    enCours: serie(etat.enCours) ? etat.enCours : null,
    enCoursSerie: serie(etat.enCoursSerie) ? etat.enCoursSerie : null,
    lecons: garder(etat.lecons, lecon),
    profil: Object.fromEntries(
      CLES_DU_PROFIL.map((c) => [c, CHAMPS_DU_PROFIL[c](profil[c]) ? profil[c] : vide[c]]),
    ) as unknown as Profil,
    activite: garder(etat.activite, (n) => entier(n, 1), jour),
    badges: garder(badgesLisibles(etat.badges), badges),
  };
}

/** Le fichier de cet appareil, tel qu'il est rangé à l'instant. */
export function fichierDeProgression(date: string): { nom: string; contenu: string } {
  const reglages: ReglagesEmportes = POUR_APP
    ? { son: sonActif(), rappel: rappelActif() }
    : { apparence: lireApparence() };
  const fichier = {
    format: FORMAT,
    version: VERSION_STOCKAGE,
    exporteLe: date,
    etat: exportable(charger()),
    reglages,
  };
  return { nom: nomDuFichier(date), contenu: JSON.stringify(fichier) };
}

/* ------------------------------------------------------------------------ */
/* Le lire                                                                   */

const refus = (raison: Refus): { ok: false; raison: Refus } => ({ ok: false, raison });

export function lireFichier(contenu: string): Lu | { ok: false; raison: Refus } {
  if (contenu.length > TAILLE_MAX) return refus('etranger');
  let f: unknown;
  try {
    f = JSON.parse(contenu);
  } catch {
    // Coupé en route, il porte encore son nom de format en tête.
    return refus(contenu.includes(`"${FORMAT}"`) ? 'abime' : 'etranger');
  }
  if (!objet(f) || f.format !== FORMAT) return refus('etranger');
  // La version avant le reste : une forme à venir ne se juge pas avec nos règles.
  const versions = [f.version, objet(f.etat) ? f.etat.version : f.version];
  if (!versions.every((v) => entier(v, 1))) return refus('abime');
  if (versions.some((v) => (v as number) > VERSION_STOCKAGE)) return refus('plus-recent');

  const { etat, reglages = {} } = f;
  if (!objet(etat) || !Object.entries(CHAMPS).every(([c, garde]) => garde(etat[c]))) return refus('abime');
  if (!objet(reglages) || !Object.entries(REGLAGES).every(([c, garde]) => facultatif(garde)(reglages[c]))) {
    return refus('abime');
  }

  // Le même chemin qu'un état relu de l'appareil : ses migrations, ses champs absents.
  const range = JSON.stringify(etat);
  const lu = charger({ getItem: () => range, setItem: () => {}, removeItem: () => {} });
  // `charger` rend un état vide devant une version qu'il ne sait pas migrer :
  // l'importer effacerait tout. Rien de ce qui a passé nos gardes ne doit manquer.
  const combien = (e: Brut) => [e.questions, e.examens, e.lecons].map((x) => Object.keys(x ?? {}).length).join();
  if (combien({ ...lu }) !== combien(etat)) return refus('abime');
  return { ok: true, etat: lu, reglages };
}

/**
 * Remplace la progression de l'appareil. Rend `false`, sans avoir rien touché,
 * quand le navigateur refuse d'écrire. Un réglage absent du fichier reste tel
 * qu'il est ici : le site ne sait rien des sons de l'app.
 */
export function remplacer({ etat, reglages }: Pick<Lu, 'etat' | 'reglages'>): boolean {
  if (!ecrire(CLE_STOCKAGE, JSON.stringify(etat))) return false;
  if (POUR_APP) {
    const dejaActif = rappelActif();
    if (reglages.son !== undefined) reglerSon(reglages.son);
    if (reglages.rappel !== undefined) reglerRappel(reglages.rappel);
    // La coquille repose ses rappels sur ces deux annonces. Elle ne demande la
    // permission que si l'import vient d'allumer le rappel.
    annoncerRappelRevision(!dejaActif && rappelActif());
  } else if (reglages.apparence) {
    choisirApparence(reglages.apparence);
    appliquerApparence(reglages.apparence);
  }
  annoncerDateExamen(etat.dateExamen);
  return true;
}

/* ------------------------------------------------------------------------ */
/* Le dire                                                                   */

export function resumer(etat: Etat) {
  const jours = [
    ...Object.values(etat.questions).map((q) => q.vueLe),
    ...Object.values(etat.lecons).map((l) => l.faiteLe),
    ...etat.examens.map((x) => x.date),
  ].sort();
  return {
    questions: Object.keys(etat.questions).length,
    lecons: Object.keys(etat.lecons).length,
    examens: etat.examens.length,
    dernier: jours.at(-1) ?? null,
  };
}

/** Rien à emporter : ni révision, ni date, ni questionnaire. */
export function rienAExporter(etat: Etat): boolean {
  return rienRevise(etat) && etat.dateExamen === null && etat.profil.rempliLe === null && etat.profil.prenom === '';
}

/** « 3 questions vues, 1 leçon faite, 2 examens blancs, dernier travail le 12 décembre 2026. » */
export function phraseResume(etat: Etat): string {
  const { questions, lecons, examens, dernier } = resumer(etat);
  if (!dernier) return 'aucune question, leçon ni examen.';
  const s = (n: number) => (n > 1 ? 's' : '');
  return (
    `${questions} question${s(questions)} vue${s(questions)}, ` +
    `${lecons} leçon${s(lecons)} faite${s(lecons)}, ` +
    `${examens} examen${s(examens)} blanc${s(examens)}, ` +
    `dernier travail le ${dateLisible(dernier)} ${dernier.slice(0, 4)}.`
  );
}

export function phraseRefus(raison: Refus): string {
  if (raison === 'etranger') return 'Ce fichier ne vient pas du Permis Côtier. Rien n’a changé.';
  if (raison === 'abime') return 'Ce fichier est abîmé. Exporte-le de nouveau. Rien n’a changé.';
  const geste = POUR_APP ? 'Mets l’app à jour' : 'Recharge la page';
  return `Ce fichier vient d’une version plus récente. ${geste}, puis recommence. Rien n’a changé.`;
}

/* ------------------------------------------------------------------------ */
/* Le sortir de l'appareil                                                   */

export type Sortie = 'telecharge' | 'partage' | 'copie' | 'annule' | 'echec';

/**
 * Sur le site, un téléchargement. Dans la coquille, WKWebView n'en fait pas :
 * la feuille de partage du système prend le fichier par `navigator.share`,
 * sans greffon de plus. Si elle n'en veut pas, le texte part au presse-papiers.
 */
export async function sortir({ nom, contenu }: { nom: string; contenu: string }): Promise<Sortie> {
  const fichier = new File([contenu], nom, { type: 'application/json' });
  if (!POUR_APP) {
    const adresse = URL.createObjectURL(fichier);
    const lien = document.createElement('a');
    lien.href = adresse;
    lien.download = nom;
    lien.click();
    // Safari lit l'adresse après le clic : la rendre tout de suite l'annulait.
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
    return 'telecharge';
  }
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return 'partage';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'annule';
    }
  }
  try {
    await navigator.clipboard.writeText(contenu);
    return 'copie';
  } catch {
    return 'echec';
  }
}

/** Ce qu'on dit après l'export. Une feuille refermée ne dit rien : c'était voulu. */
export function phraseSortie(sortie: Sortie, nom: string): string {
  switch (sortie) {
    case 'telecharge':
      return `Fichier téléchargé : ${nom}.`;
    case 'partage':
      return 'Fichier exporté.';
    case 'copie':
      return 'Texte copié. Colle-le dans un fichier texte : c’est lui que tu importeras.';
    case 'annule':
      return '';
    case 'echec':
      return 'L’export n’a pas marché. Réessaie.';
  }
}
