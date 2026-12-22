import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `permis-hauturier.astro`. Voir `docs/guide-articles.md` pour la marche
 * à suivre.
 */
export const article = {
  slug: 'permis-hauturier',
  publieLe: '2027-01-04',
  verifieLe: '2026-12-22',
  titre: 'Permis hauturier : faut-il l’extension après le côtier ?',
  court: 'Le permis hauturier',
  question: 'Faut-il l’extension hauturière après le permis côtier ?',
  reponse:
    'Seulement pour naviguer au-delà de 6 milles d’un abri, soit 11,1 km : en deçà, l’option côtière suffit. L’extension s’ajoute au côtier, par une épreuve théorique de navigation sur carte.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 13', ref: 'decret-2007-1167', fichier: 'article-13' },
    { texte: 'Arrêté du 28 septembre 2007, article 4', ref: 'arrete-2007-09-28', fichier: 'article-4' },
    { texte: 'Arrêté du 28 septembre 2007, article 6', ref: 'arrete-2007-09-28', fichier: 'article-6' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
    { texte: 'Fiche « Lecture d’une carte marine »', ref: 'fiche-carte-marine' },
  ],
  notions: ['titre-options', 'securite-limitations'],
  questions: [
    {
      question: 'À partir de quelle distance faut-il l’extension hauturière ?',
      reponse:
        'Au-delà de 6 milles d’un abri, soit 11,1 kilomètres. Jusqu’à cette limite, l’option côtière suffit, d’après l’article 2 du décret du 2 août 2007.',
    },
    {
      question: 'Peut-on passer l’extension hauturière sans le permis côtier ?',
      reponse:
        'Non. L’inscription à l’épreuve exige l’option côtière, ou un ancien titre équivalent : permis A ou permis mer côtier. L’option « eaux intérieures » seule ne suffit pas.',
    },
    {
      question: 'Comment se passe l’épreuve de l’extension hauturière ?',
      reponse:
        'Une épreuve théorique de 1 h 30 sur la carte d’examen n° 9999 du SHOM, notée sur 20. Il faut au moins 10, dont 7 à l’épreuve sur carte, qui pèse 12 points.',
    },
    {
      question: 'Combien coûte l’extension hauturière ?',
      reponse:
        'Le ministère de la Mer cite un timbre fiscal électronique de 38 € pour l’inscription, et aucun autre montant pour l’extension. Une formation en établissement agréé reste facultative.',
    },
    {
      question: 'Faut-il un nouveau certificat médical pour l’extension ?',
      reponse:
        'Non. Selon le ministère, le certificat médical n’est demandé que pour une première option de base. Le candidat à une extension n’a pas à en fournir un nouveau.',
    },
    {
      question: 'Un voilier a-t-il besoin de l’extension hauturière ?',
      reponse:
        'Non. En eaux maritimes, la conduite d’un bateau à voile n’est soumise à aucun permis, même avec un moteur auxiliaire. L’extension concerne les bateaux à moteur.',
    },
  ],
} satisfies ArticleGuide;
