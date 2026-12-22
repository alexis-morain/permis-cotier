import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `permis-voilier.astro`.
 */
export const article = {
  slug: 'permis-voilier',
  publieLe: '2027-03-15',
  verifieLe: '2026-12-22',
  titre: 'Permis voilier : faut-il un permis pour un voilier ?',
  court: 'Le permis voilier',
  question: 'Faut-il un permis pour un voilier ?',
  reponse:
    'Non en mer : le décret du 2 août 2007 n’exige aucun permis pour conduire un voilier en eaux maritimes, même avec un moteur auxiliaire. Un bateau à voiles dont la voilure est sous le coefficient voilure/masse de l’article 16 de l’arrêté du 28 septembre 2007 compte, lui, comme un bateau à moteur. Sur les rivières et canaux, un moteur de plus de 4,5 kW (6 ch) impose le permis en eaux intérieures.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 1er', ref: 'decret-2007-1167', fichier: 'article-1' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Arrêté du 28 septembre 2007, article 16', ref: 'arrete-2007-09-28', fichier: 'article-16' },
    { texte: 'Arrêté du 18 mai 2005, article 1er', ref: 'arrete-2005-05-18', fichier: 'article-1' },
    {
      texte: 'RIPAM (COLREG), règles 1 et 12 : texte publié par le ministère de la Mer',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Division 240, article 240-1.01', ref: 'division-240', fichier: 'article-240-1-01' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-obligation', 'barre-voiliers'],
  questions: [
    {
      question: 'Faut-il un permis pour un voilier en mer ?',
      reponse:
        'Non. L’article 2 du décret du 2 août 2007 dispose qu’en eaux maritimes, la conduite des bateaux de plaisance à voile n’est pas subordonnée à la possession d’un permis.',
    },
    {
      question: 'Faut-il un permis pour un voilier avec un moteur auxiliaire ?',
      reponse:
        'Non en mer : le texte vise « même équipés d’un moteur auxiliaire ». Sur une rivière ou un canal, un moteur de plus de 4,5 kilowatts demande en revanche le permis en eaux intérieures.',
    },
    {
      question: 'Faut-il un permis pour un petit voilier ou un dériveur ?',
      reponse:
        'L’article 2 ne distingue pas les voiliers selon leur taille. En mer, aucun permis n’est exigé pour un bateau à voile, qu’il soit petit ou grand.',
    },
    {
      question: 'Faut-il un permis pour utiliser la VHF sur un voilier ?',
      reponse:
        'Pour une VHF fixe, ou un portable de plus de 6 watts ou à appel sélectif numérique, il faut le certificat restreint de radiotéléphoniste ou un permis en mer. En eaux internationales, le certificat est exigé dans tous les cas.',
    },
    {
      question: 'Un voilier a-t-il besoin du permis hauturier au large ?',
      reponse:
        'Non. L’extension hauturière concerne la conduite des bateaux à moteur au-delà de 6 milles d’un abri. La voile en eaux maritimes n’est soumise à aucun permis.',
    },
  ],
} satisfies ArticleGuide;
