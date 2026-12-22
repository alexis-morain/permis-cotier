import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `vhf-marine-canal-16.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'vhf-marine-canal-16',
  publieLe: '2027-04-19',
  verifieLe: '2026-12-22',
  titre: 'VHF marine : canal 16, CRR, ce qu’il faut savoir',
  court: 'La VHF marine et le canal 16',
  question: 'Que faut-il savoir sur la VHF marine et le canal 16 ?',
  reponse:
    'Le canal 16 est la voie VHF de détresse, d’urgence et d’appel, qui met en relation directe avec le CROSS ; une VHF fixe n’est imposée qu’à partir de 6 milles d’un abri, sauf pour certains bateaux de location, qui emportent une VHF au-delà de 2 milles ; le permis plaisance tient lieu de CRR dans les eaux territoriales françaises.',
  sources: [
    { texte: 'Arrêté du 18 mai 2005 (certificats restreints de radiotéléphoniste), article 1er', ref: 'arrete-2005-05-18', fichier: 'article-1' },
    { texte: 'Division 240, article 240-2.04 : matériel côtier', ref: 'division-240', fichier: 'article-240-2-04' },
    { texte: 'Division 240, article 240-2.05 : matériel semi-hauturier', ref: 'division-240', fichier: 'article-240-2-05' },
    { texte: 'Division 240, article 240-2.06 : matériel hauturier', ref: 'division-240', fichier: 'article-240-2-06' },
    { texte: 'Division 240, article 240-2.20 : installations radioélectriques', ref: 'division-240', fichier: 'article-240-2-20' },
    { texte: 'Division 240, article 240-3.03 : navires proposés à la location', ref: 'division-240', fichier: 'article-240-3-03' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er : programme de l’épreuve', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    {
      texte: 'Ministère de la Mer, « Gestes et conseils : la radio VHF, un outil pour améliorer sa sécurité », page mise à jour le 19 mai 2026',
      ref: 'mer-gouv-vhf',
      url: 'https://www.mer.gouv.fr/gestes-et-conseils-la-radio-vhf-un-outil-pour-ameliorer-sa-securite',
    },
    {
      texte: 'Ministère de la Mer, « Comment alerter les secours en mer ? », page mise à jour le 2 juillet 2025',
      ref: 'mer-gouv-alerter',
      url: 'https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer',
    },
    {
      texte: 'Ministère de la Mer, « Moyens individuels de sécurité et de repérage en mer », mars 2025',
      ref: 'mer-gouv-moyens-individuels',
      url: 'https://www.mer.gouv.fr/sites/default/files/2024-03/moyens%20individuels%20securit%C3%A9%20reperages_4p-14a.pdf',
    },
    {
      texte: 'ANFR, Tableau national de répartition des bandes de fréquences (TNRBF), édition du 26 mai 2026, note RR 5.226',
      ref: 'anfr-tnrbf',
      url: 'https://www.anfr.fr/fileadmin/mediatheque/documents/tnrbf/TNRBF_2026-05-26c.pdf',
    },
    {
      texte: 'Ministère de la Mer, « La VHF dite CRR » (brochure)',
      ref: 'mer-gouv-crr',
      url: 'https://www.mer.gouv.fr/sites/default/files/2021-02/La_VHF_dite_CRR_4p_DEF_Web.pdf',
    },
    { texte: 'Fiche « VHF : voies, procédures d’appel et SMDSM »', ref: 'fiche-vhf' },
  ],
  notions: ['vhf-canaux', 'vhf-crr', 'vhf-emport', 'vhf-licence-mmsi'],
  questions: [
    {
      question: 'À quoi sert le canal 16 de la VHF marine ?',
      reponse:
        'À la détresse, à l’urgence et à l’appel. Il met directement en relation avec le CROSS de la zone. On y lance l’appel, puis on passe sur une voie de travail pour converser.',
    },
    {
      question: 'Quelle est la fréquence du canal 16 ?',
      reponse:
        '156,8 MHz, selon la brochure « La VHF dite CRR » du ministère de la Mer. L’ANFR la décrit comme la fréquence internationale de détresse, de sécurité et d’appel du service mobile maritime en ondes métriques. La fréquence de l’appel sélectif numérique, 156,525 MHz, est celle de la détresse, de la sécurité et de l’appel en ASN.',
    },
    {
      question: 'La VHF est-elle obligatoire en navigation côtière ?',
      reponse:
        'Pas par la division 240 : l’armement côtier, de 2 à moins de 6 milles d’un abri, n’en comprend pas. Une VHF fixe est obligatoire à partir de 6 milles, et, pour certains bateaux de location, à plus de 2 milles.',
    },
    {
      question: 'Faut-il passer le CRR quand on a le permis bateau ?',
      reponse:
        'Dans les eaux territoriales françaises, non : le permis de conduire en mer les bateaux de plaisance à moteur suffit. Dans les eaux internationales, le CRR est exigé, selon l’arrêté du 18 mai 2005.',
    },
    {
      question: 'Quelle est la portée d’une VHF marine ?',
      reponse:
        'Le ministère de la Mer donne 2 à 6 milles pour une portative et 15 à 25 milles pour une fixe. La hauteur de l’antenne joue plus que la puissance.',
    },
  ],
} satisfies ArticleGuide;
