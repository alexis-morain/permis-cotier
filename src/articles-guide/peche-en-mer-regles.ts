import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `peche-en-mer-regles.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'peche-en-mer-regles',
  publieLe: '2027-06-21',
  verifieLe: '2026-12-22',
  titre: 'Pêche en mer de loisir : réglementation, tailles, marquage',
  court: 'Pêche en mer de loisir',
  question: 'Quelles sont les règles de la pêche en mer de loisir ?',
  reponse:
    'Les prises servent à la consommation du pêcheur et de sa famille et ne se vendent jamais ; elles respectent les tailles minimales de l’arrêté du 26 octobre 2012, certaines espèces sont marquées par l’ablation du bas de la nageoire caudale, et le nombre d’engins à bord est limité.',
  sources: [
    { texte: 'Code rural et de la pêche maritime, article R921-83', ref: 'peche-loisir', fichier: 'article-r921-83' },
    { texte: 'Code rural et de la pêche maritime, article R921-84', ref: 'peche-loisir', fichier: 'article-r921-84' },
    { texte: 'Code rural et de la pêche maritime, article R921-85', ref: 'peche-loisir', fichier: 'article-r921-85' },
    { texte: 'Code rural et de la pêche maritime, article R921-88', ref: 'peche-loisir', fichier: 'article-r921-88' },
    { texte: 'Code rural et de la pêche maritime, article R921-89', ref: 'peche-loisir', fichier: 'article-r921-89' },
    { texte: 'Code rural et de la pêche maritime, article R921-90', ref: 'peche-loisir', fichier: 'article-r921-90' },
    { texte: 'Code rural et de la pêche maritime, article L945-4', ref: 'peche-loisir', fichier: 'article-l945-4' },
    { texte: 'Arrêté du 26 octobre 2012 (tailles minimales), article 1er', ref: 'arrete-2012-10-26', fichier: 'article-1' },
    { texte: 'Arrêté du 26 octobre 2012 (tailles minimales), annexe I', ref: 'arrete-2012-10-26', fichier: 'article-annexe-i' },
    { texte: 'Arrêté du 26 octobre 2012 (tailles minimales), annexe II', ref: 'arrete-2012-10-26', fichier: 'article-annexe-ii' },
    { texte: 'Arrêté du 17 mai 2011 (marquage), article 2', ref: 'arrete-2011-05-17', fichier: 'article-2' },
    { texte: 'Arrêté du 17 mai 2011 (marquage), article 3', ref: 'arrete-2011-05-17', fichier: 'article-3' },
    { texte: 'Arrêté du 17 mai 2011 (marquage), article 4', ref: 'arrete-2011-05-17', fichier: 'article-4' },
    { texte: 'Arrêté du 17 mai 2011 (marquage), article 5', ref: 'arrete-2011-05-17', fichier: 'article-5' },
    { texte: 'Arrêté du 17 mai 2011 (marquage), annexe', ref: 'arrete-2011-05-17', fichier: 'article-annexe' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    {
      texte: 'Ministère de la Mer, « Pêche de loisir en mer », page mise à jour le 30 septembre 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/peche-de-loisir-en-mer',
    },
  ],
  notions: ['env-peche-loisir', 'env-peche-sous-marine'],
  questions: [
    {
      question: 'Quelle est la taille minimale du bar ?',
      reponse:
        '42 cm en mer du Nord, Manche et Atlantique, 30 cm en Méditerranée, d’après l’annexe I de l’arrêté du 26 octobre 2012. En mer du Nord, Manche et Atlantique, le poisson se mesure du museau à l’extrémité de la nageoire caudale.',
    },
    {
      question: 'Peut-on vendre le poisson pêché en loisir ?',
      reponse:
        'Non. Le produit de la pêche de loisir est destiné à la consommation exclusive du pêcheur et de sa famille. Le code rural punit de 22 500 € d’amende la vente de produits issus de la pêche de loisir.',
    },
    {
      question: 'Comment marquer un poisson ?',
      reponse:
        'En coupant la partie inférieure de la nageoire caudale, sur les espèces de la liste de l’arrêté du 17 mai 2011. À bord d’un bateau, le marquage se fait dès la mise à bord.',
    },
    {
      question: 'Combien d’engins de pêche peut-on avoir à bord ?',
      reponse:
        'Deux palangres de trente hameçons, deux casiers, une foëne, une épuisette, et des lignes équipées de douze hameçons au plus en tout, un leurre comptant pour un hameçon. Un filet de 50 mètres s’ajoute en mer du Nord, Manche et Atlantique, une grappette à dents en Méditerranée, et en Bretagne, Pays de la Loire et Aquitaine un carrelet par navire et trois balances par personne.',
    },
    {
      question: 'Faut-il s’enregistrer pour pêcher en mer de loisir ?',
      reponse:
        'Depuis le 12 février 2026, les pêcheurs de 16 ans et plus s’enregistrent chaque année sur l’application RecFishing : tous en Méditerranée, sauf à pied, et ceux qui ciblent les espèces sensibles ailleurs, d’après le ministère de la Mer.',
    },
  ],
} satisfies ArticleGuide;
