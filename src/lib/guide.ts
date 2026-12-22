import { resoudreSources, type SourceAffichee } from './sources';
import { ARTICLES } from './guide-articles';
import { dateDuBuild, publies } from './guide-publication';
import type { PageGuide } from './guide-types';

/**
 * Les pages du guide : celles qui répondent à une question qu'on se pose avant
 * de réviser, et non pendant.
 *
 * Elles existent pour une raison précise. Les questions les plus posées sur le
 * permis côtier — jusqu'où on peut aller, ce que coûte le titre, ce que vaut
 * l'épreuve — trouvent aujourd'hui des réponses de seconde main, recopiées
 * d'un site à l'autre sans jamais citer le texte. Or ces réponses sont dans le
 * décret du 2 août 2007 et dans l'arrêté du 28 septembre 2007, tous deux
 * extraits dans `data/sources/`, et pour le CPF dans le code du travail. Le
 * guide les cite. Ce que les textes ne disent pas (qui organise l'examen, ce
 * que le gouvernement répond au Parlement), il le cite chez l'administration
 * ou au Parlement, jamais chez une école.
 */
export type { PageGuide, ArticleGuide } from './guide-types';

/**
 * Les sept pages d'origine, écrites une à une dans `src/pages/guide/`. Les
 * suivantes sont des articles datés (`src/articles-guide/`), qui n'ont pas à
 * toucher ce tableau.
 */
const PAGES_D_ORIGINE: readonly PageGuide[] = [
  {
    slug: 'limites-du-permis-cotier',
    publieLe: '2026-09-05',
    titre: 'Permis côtier, distance : 6 milles d’un abri (11,1 km)',
    court: 'Ce que le permis côtier permet',
    question: 'Jusqu’à quelle distance le permis côtier autorise-t-il à naviguer ?',
    reponse:
      'Le permis côtier permet de naviguer jusqu’à 6 milles d’un abri, soit environ 11,1 km. Au-delà, il faut l’extension hauturière. Aucune limite de longueur ni de puissance en mer.',
    sources: [
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 12', ref: 'decret-2007-1167', fichier: 'article-12' },
      { texte: 'Arrêté du 23 novembre 1987, division 240, article 240-1.02', ref: 'division-240', fichier: 'article-240-1-02' },
    ],
  },
  {
    slug: 'examen-du-permis-cotier',
    publieLe: '2026-09-05',
    titre: 'L’examen du permis côtier : 40 questions, 5 erreurs',
    court: 'Comment se passe l’examen',
    question: 'Comment se déroule l’épreuve théorique du permis côtier ?',
    reponse:
      'Quarante questions à choix multiple, cinq erreurs admises. La réussite reste acquise dix-huit mois, le temps de faire valider la formation pratique par un établissement agréé.',
    sources: [
      { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
      { texte: 'Arrêté du 28 septembre 2007, article 6', ref: 'arrete-2007-09-28', fichier: 'article-6' },
    ],
  },
  {
    slug: 'cotier-ou-fluvial',
    publieLe: '2026-09-05',
    titre: 'Côtier ou fluvial : lequel passer ?',
    court: 'Côtier ou fluvial',
    question: 'Faut-il passer l’option côtière ou l’option eaux intérieures ?',
    reponse:
      'Deux options du même permis, séparées par le plan d’eau et non par le niveau. La côtière vaut en mer jusqu’à 6 milles d’un abri, celle des eaux intérieures sur les canaux, rivières et fleuves, pour un bateau de moins de 20 mètres. L’option côtière vaut aussi sur les lacs et plans d’eau fermés.',
    sources: [
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 12', ref: 'decret-2007-1167', fichier: 'article-12' },
      { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
      { texte: 'Arrêté du 28 septembre 2007, article 2', ref: 'arrete-2007-09-28', fichier: 'article-2' },
    ],
  },
  {
    slug: 'prix-du-permis-cotier',
    publieLe: '2026-09-05',
    titre: 'Prix du permis côtier (permis bateau) : ce qu’il coûte',
    court: 'Ce que ça coûte',
    question: 'Quel est le prix du permis côtier ?',
    reponse:
      'Trois postes : 30 € d’inscription à l’organisme d’examen, 78 € de délivrance à l’État pour un premier permis, et la formation en bateau-école, au prix libre.',
    sources: [
      {
        texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
        ref: 'mer-gouv',
        url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
      },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 8-1', ref: 'decret-2007-1167', fichier: 'article-8-1' },
      { texte: 'Arrêté du 28 septembre 2007, article 3', ref: 'arrete-2007-09-28', fichier: 'article-3' },
      { texte: 'Arrêté du 28 septembre 2007, article 6', ref: 'arrete-2007-09-28', fichier: 'article-6' },
      { texte: 'Arrêté du 28 septembre 2007, article 18.3', ref: 'arrete-2007-09-28', fichier: 'article-18' },
      {
        texte: 'Formulaire cerfa n° 14681*03, demande d’inscription à une option de base',
        ref: 'service-public',
        url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R21199',
      },
    ],
  },
  {
    slug: 'ou-passer-le-permis-cotier',
    publieLe: '2026-09-05',
    titre: 'Code bateau (La Poste, Dekra…) : où passer le côtier',
    court: 'Où le passer',
    question: 'Où passe-t-on l’examen du permis côtier ?',
    reponse:
      'Dans le centre d’un des quatre organismes retenus par l’État. L’école fournit le numéro de candidat et valide la pratique, le candidat réserve sa session.',
    sources: [
      { texte: 'Arrêté du 28 septembre 2007, article 18.2', ref: 'arrete-2007-09-28', fichier: 'article-18' },
      { texte: 'Arrêté du 28 septembre 2007, article 6', ref: 'arrete-2007-09-28', fichier: 'article-6' },
      { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
      {
        texte: 'Formulaire cerfa n° 14681*03, demande d’inscription à une option de base',
        ref: 'service-public',
        url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R21199',
      },
      {
        texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
        ref: 'mer-gouv',
        url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
      },
    ],
  },
  {
    slug: 'permis-cotier-candidat-libre',
    publieLe: '2026-10-09',
    titre: 'Passer le permis côtier en candidat libre',
    court: 'En candidat libre',
    question: 'Peut-on passer le permis côtier en candidat libre ?',
    reponse:
      'Non, pas pour une première option : cinq heures en salle et pratique en bateau-école. La voie libre sert à la seconde option et à l’hauturière.',
    sources: [
      {
        texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
        ref: 'mer-gouv',
        url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
      },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 4', ref: 'decret-2007-1167', fichier: 'article-4' },
      { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
      { texte: 'Arrêté du 28 septembre 2007, article 3', ref: 'arrete-2007-09-28', fichier: 'article-3' },
      { texte: 'Arrêté du 28 septembre 2007, article 4', ref: 'arrete-2007-09-28', fichier: 'article-4' },
      { texte: 'Arrêté du 28 septembre 2007, article 18.1', ref: 'arrete-2007-09-28', fichier: 'article-18' },
      { texte: 'Décret n° 2007-1167 du 2 août 2007, article 13', ref: 'decret-2007-1167', fichier: 'article-13' },
      {
        texte: 'Formulaire cerfa n° 14681*03, demande d’inscription à une option de base',
        ref: 'service-public',
        url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R21199',
      },
    ],
  },
  {
    slug: 'permis-cotier-cpf',
    publieLe: '2026-10-09',
    titre: 'Permis bateau CPF : non, le permis côtier n’est pas éligible',
    court: 'Le CPF',
    question: 'Peut-on payer le permis côtier avec son CPF ?',
    reponse:
      'Non. Le CPF finance des certifications professionnelles et certains permis routiers. Le permis bateau n’en fait pas partie, le gouvernement l’a redit en 2026.',
    sources: [
      { texte: 'Code du travail, article L6323-6', ref: 'code-travail', fichier: 'article-l6323-6' },
      { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
      {
        texte: 'Assemblée nationale, question écrite n° 8471, réponse publiée au JO le 3 février 2026',
        ref: 'assemblee-nationale',
        url: 'https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE8471',
      },
      {
        texte: 'Sénat, question orale n° 0827S, réponse publiée au JO le 13 octobre 2023',
        ref: 'senat',
        url: 'https://www.senat.fr/questions/base/2023/qSEQ23100827S.html',
      },
    ],
  },
] as const;

/**
 * Toutes les pages, publiées ou non : ce que les tests contrôlent. Une page
 * future n'en sort jamais pour le site, voir `GUIDE`.
 */
export const GUIDE_TOUS: readonly PageGuide[] = [...PAGES_D_ORIGINE, ...ARTICLES];

/** Les pages qui existent à cette date, dans l'ordre : les sept d'origine, puis les articles par date. */
export function pagesPubliees(date: string): readonly PageGuide[] {
  return publies(GUIDE_TOUS, date);
}

/**
 * Les pages du guide de ce build : celles datées d'aujourd'hui (à Paris) ou
 * d'avant, ou de `DATE_PUBLICATION` quand elle est posée. Tout ce qui liste le
 * guide (hub, maillage, sitemap, `llms.txt`, recherche) passe par ici.
 */
export const GUIDE: readonly PageGuide[] = pagesPubliees(dateDuBuild());

/**
 * Les pages d'origine, celles que l'accueil liste sous « Ce qu'on se demande
 * avant de s'inscrire ». Les articles datés, plus nombreux et plus larges, ont
 * leur place au hub `/guide`.
 */
export const GUIDE_ACCUEIL: readonly PageGuide[] = GUIDE.filter((p) => PAGES_D_ORIGINE.includes(p));

export function pageGuide(slug: string): PageGuide | undefined {
  return GUIDE.find((p) => p.slug === slug);
}

/** Les autres pages du guide, pour le maillage en pied de page. */
export function autresPages(slug: string, pages: readonly PageGuide[] = GUIDE): readonly PageGuide[] {
  return pages.filter((p) => p.slug !== slug);
}

/** Combien de liens porte le pied de page d'un guide (le hub garde la liste entière). */
export const VOISINS_MAX = 6;

/**
 * Les guides voisins d'une page, pour son pied de page : d'abord ceux qui
 * partagent une notion du programme avec elle (le plus de notions communes en
 * tête), puis les plus proches par date de publication, puis l'ordre des slugs
 * pour départager. Choix déterministe, toujours parmi `pages` (les publiées).
 */
export function voisinsDuGuide(
  slug: string,
  pages: readonly PageGuide[] = GUIDE,
  max: number = VOISINS_MAX,
): readonly PageGuide[] {
  const page = pages.find((p) => p.slug === slug);
  const miennes = new Set(notionsDuGuide(slug));
  const jour = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const ref = page ? jour(page.publieLe) : 0;
  const communes = (p: PageGuide) => notionsDuGuide(p.slug).filter((n) => miennes.has(n)).length;
  return pages
    .filter((p) => p.slug !== slug)
    .map((p) => ({ p, communes: communes(p), ecart: Math.abs(jour(p.publieLe) - ref) }))
    .sort(
      (a, b) =>
        Number(b.communes > 0) - Number(a.communes > 0) ||
        b.communes - a.communes ||
        a.ecart - b.ecart ||
        a.p.slug.localeCompare(b.p.slug),
    )
    .slice(0, max)
    .map((x) => x.p);
}

/**
 * Les sources d'une page, chacune avec sa provenance et son adresse.
 *
 * Aucune n'est écartée. La version précédente jetait celle dont l'URL
 * manquait : la page citait alors moins de sources qu'elle n'en avait, et
 * personne ne pouvait le voir.
 */
export function sourcesResolues(page: PageGuide): readonly SourceAffichee[] {
  return resoudreSources(page.sources);
}

/**
 * Ce qu'une page du guide éclaire dans le programme.
 *
 * Le lien ne va que dans un sens dans le texte, mais il se lit dans les deux :
 * la fiche d'une notion renvoie vers la page qui la met en contexte, et la page
 * du guide renvoie vers les fiches qui la détaillent. Rien n'est lié par
 * politesse — une notion absente de cette table n'affiche pas de bloc.
 *
 * Cette table ne couvre que les sept pages d'origine : un article déclare ses
 * notions dans sa propre fiche (`notions`).
 */
const NOTIONS_ECLAIREES: Readonly<Record<string, readonly string[]>> = {
  'limites-du-permis-cotier': ['titre-obligation', 'titre-options', 'securite-limitations'],
  'cotier-ou-fluvial': ['titre-options'],
  'examen-du-permis-cotier': ['titre-conditions'],
  'prix-du-permis-cotier': ['titre-conditions'],
  'ou-passer-le-permis-cotier': ['titre-conditions'],
  'permis-cotier-candidat-libre': ['titre-conditions'],
};

/** Les codes de notion que telle page du guide détaille. */
export function notionsDuGuide(slug: string): readonly string[] {
  return NOTIONS_ECLAIREES[slug] ?? ARTICLES.find((a) => a.slug === slug)?.notions ?? [];
}

/** Les pages du guide qui mettent telle notion en contexte, parmi celles qui existent. */
export function guidesDeLaNotion(code: string, pages: readonly PageGuide[] = GUIDE): readonly PageGuide[] {
  return pages.filter((p) => notionsDuGuide(p.slug).includes(code));
}

/** Tous les codes cités, articles futurs compris, pour que les tests vérifient qu'ils existent. */
export function notionsCitees(): readonly string[] {
  return [
    ...new Set([...Object.values(NOTIONS_ECLAIREES).flat(), ...ARTICLES.flatMap((a) => a.notions)]),
  ];
}
