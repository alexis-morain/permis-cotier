import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `bateau-sans-permis.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'bateau-sans-permis',
  publieLe: '2027-01-11',
  verifieLe: '2026-12-22',
  titre: 'Bateau sans permis : jusqu’à quelle puissance ?',
  court: 'Bateau sans permis',
  question: 'Jusqu’à quelle puissance peut-on conduire un bateau sans permis ?',
  reponse:
    'Jusqu’à 4,5 kilowatts de puissance motrice, soit environ 6 chevaux : le permis n’est exigé qu’au-delà de ce seuil. En mer, un voilier ne demande aucun permis, même avec un moteur auxiliaire.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 1', ref: 'decret-2007-1167', fichier: 'article-1' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 9', ref: 'decret-2007-1167', fichier: 'article-9' },
    { texte: 'Division 240, article 240-1.02 (définitions)', ref: 'division-240', fichier: 'article-240-1-02' },
    { texte: 'Arrêté du 28 septembre 2007, article 16 (coefficient voile-moteur)', ref: 'arrete-2007-09-28', fichier: 'article-16' },
    { texte: 'Division 240, article 240-2.03 (matériel basique)', ref: 'division-240', fichier: 'article-240-2-03' },
    { texte: 'Division 240, article 240-2.08 (engins de plage)', ref: 'division-240', fichier: 'article-240-2-08' },
    { texte: 'Division 240, article 240-3.02 (location et prêt)', ref: 'division-240', fichier: 'article-240-3-02' },
    { texte: 'Division 240, article 240-3.03 (navires à moteur loués)', ref: 'division-240', fichier: 'article-240-3-03' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-obligation', 'securite-armement-basique'],
  questions: [
    {
      question: 'Jusqu’à quelle puissance peut-on conduire un bateau sans permis ?',
      reponse:
        'Jusqu’à 4,5 kilowatts. Le décret du 2 août 2007 n’exige le permis que lorsque la puissance motrice est supérieure à ce seuil.',
    },
    {
      question: '6 chevaux, c’est combien de kilowatts ?',
      reponse:
        'Le ministère de la Mer écrit 4,5 kilowatts (6 chevaux). La division 240 donne 6,1 chevaux. Le décret compte en kilowatts : c’est cette valeur qui fait foi.',
    },
    {
      question: 'Faut-il un permis pour un voilier ?',
      reponse:
        'Non, en mer : la conduite d’un voilier n’est soumise à aucun permis, même avec un moteur auxiliaire. Sur une rivière ou un canal, un moteur de plus de 4,5 kilowatts exige le permis eaux intérieures.',
    },
    {
      question: 'Peut-on louer un bateau sans permis ?',
      reponse:
        'Oui, si sa puissance ne dépasse pas 4,5 kilowatts, ou s’il s’agit d’un voilier en mer. Le locataire signe tout de même la déclaration préalable prévue par la division 240.',
    },
    {
      question: 'Peut-on conduire un bateau puissant sans permis, accompagné d’un titulaire ?',
      reponse:
        'Oui, dès 16 ans et pendant un an, avec un accompagnateur titulaire d’un permis depuis trois ans au moins. Il doit avoir déclaré cette conduite à l’avance, dans les limites de son propre titre.',
    },
  ],
} satisfies ArticleGuide;
