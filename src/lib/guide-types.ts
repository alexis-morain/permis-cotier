import type { SourceCitee } from './sources';

/**
 * Une page du guide : celle qui répond à une question qu'on se pose avant de
 * réviser, et non pendant.
 *
 * `question` est la question à laquelle la page répond, écrite comme on la
 * pose. Elle sert de titre au hub, d'entrée de FAQ et de première phrase de la
 * page : ce qui est demandé est ce à quoi on répond, dans les mêmes mots.
 */
export interface PageGuide {
  readonly slug: string;
  /** Titre de la page, celui du H1. */
  readonly titre: string;
  /** Libellé court, pour les listes et le fil d'Ariane. */
  readonly court: string;
  /** La question posée, telle qu'on la pose. */
  readonly question: string;
  /** La réponse en une phrase. Elle ouvre la page et sert de méta description. */
  readonly reponse: string;
  /** Textes cités par la page. L'URL d'un texte extrait n'est pas écrite
   *  ici, elle est lue dans `data/sources/<ref>/<fichier>.md` : trois des sept
   *  identifiants recopiés à la main dans la première version étaient faux.
   *  Seule une publication sans extrait (ministère, Parlement) porte son
   *  `url` en dur. */
  readonly sources: readonly SourceCitee[];
  /** `AAAA-MM-JJ` : le jour où la page existe. Avant, elle n'est pas construite. */
  readonly publieLe: string;
}

/**
 * Un article du guide publié à date : tout ce qui le décrit tient dans deux
 * fichiers de `src/articles-guide/`, `<slug>.ts` (cette fiche) et
 * `<slug>.astro` (le corps). Aucune liste partagée à éditer.
 */
export interface ArticleGuide extends PageGuide {
  /** Dernière vérification des textes cités, `AAAA-MM-JJ`. */
  readonly verifieLe: string;
  /** Codes des notions du programme que l'article met en contexte. */
  readonly notions: readonly string[];
  /** FAQ : 4 à 6 questions, réponses affichées dans la page et balisées. */
  readonly questions: readonly { readonly question: string; readonly reponse: string }[];
}
