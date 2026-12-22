import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `balisage-maritime.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'balisage-maritime',
  publieLe: '2027-02-08',
  verifieLe: '2026-12-22',
  titre: 'Le balisage maritime : latérales, cardinales et les autres',
  court: 'Le balisage maritime',
  question: 'Quelles sont les marques du balisage maritime et comment les reconnaître ?',
  reponse:
    'Le balisage maritime compte six types de marques : latérales, cardinales, de danger isolé, d’eaux saines, spéciales et autres. En région A, celle de la métropole, la marque de bâbord est rouge et la marque de tribord verte.',
  sources: [
    { texte: 'Arrêté du 30 novembre 2017, annexe I', ref: 'arrete-2017-11-30', fichier: 'article-annexe-i' },
    { texte: 'Système de balisage maritime AISM, région A', ref: 'aism-mbs' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    {
      texte: 'Arrêté n° 41/2018 du préfet maritime de la Manche et de la mer du Nord, article 2',
      ref: 'bande-300-metres',
      url: 'https://www.premar-manche.gouv.fr/uploads/ckeditor_storage/manche/41%20-%20Pratique%20des%20loisirs%20et%20sports%20nautiques%20.pdf',
    },
  ],
  notions: ['balisage-lateral', 'balisage-cardinal', 'balisage-danger-isole', 'balisage-eaux-saines', 'balisage-speciale'],
  questions: [
    {
      question: 'Quels sont les types de marques du balisage maritime ?',
      reponse:
        'Six : les marques latérales, cardinales, de danger isolé, d’eaux saines, les marques spéciales et d’autres marques qui apportent des informations utiles à la navigation. Un danger nouveau se signale avec ces marques ou par la bouée d’épave bleue et jaune.',
    },
    {
      question: 'Comment reconnaître une bouée cardinale nord ?',
      reponse:
        'Au corps noir au-dessus de jaune, avec un voyant de deux cônes noirs pointes en haut. De nuit, son feu est blanc, scintillant continu : Q ou VQ.',
    },
    {
      question: 'De quel côté passer une marque cardinale ?',
      reponse:
        'Du côté qui porte son nom : une marque nord se passe dans le quadrant nord, une marque sud dans le quadrant sud. Le nom de la marque est celui du quadrant où elle est placée.',
    },
    {
      question: 'Quelle est la couleur des marques de bâbord et de tribord ?',
      reponse:
        'En région A : rouge et cylindrique à bâbord, verte et conique à tribord. En région B, les couleurs sont inversées, les formes ne changent pas.',
    },
    {
      question: 'Où se trouve la région B du balisage ?',
      reponse:
        'Pour l’application de l’arrêté du 30 novembre 2017, le littoral de Saint-Pierre-et-Miquelon, de la Guyane, de la Martinique et de la Guadeloupe. La métropole est en région A.',
    },
  ],
} satisfies ArticleGuide;
