import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `mayday-pan-pan.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'mayday-pan-pan',
  publieLe: '2027-04-26',
  verifieLe: '2026-12-22',
  titre: 'Mayday, Pan-Pan, Sécurité : appeler les secours en mer',
  court: 'Mayday, Pan-Pan et Sécurité',
  question: 'Quand dire Mayday, Pan-Pan ou Sécurité, et qui appeler ?',
  reponse:
    'En mer, on appelle sur le canal 16 de la VHF : MAYDAY pour un danger grave et imminent, PAN PAN pour une urgence sans danger imminent, SÉCURITÉ pour un avis de navigation ; depuis le littoral, le numéro du CROSS est le 196.',
  sources: [
    {
      texte: 'Décret n° 77-733 du 6 juillet 1977, règlement international pour prévenir les abordages en mer (RIPAM), annexe IV : signaux de détresse',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Division 240, article 240-2.04 : matériel côtier', ref: 'division-240', fichier: 'article-240-2-04' },
    { texte: 'Division 240, article 240-2.20 : installations radioélectriques', ref: 'division-240', fichier: 'article-240-2-20' },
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
      texte: 'Ministère de la Mer, « Surveillance et sauvetage en mer », page mise à jour le 6 octobre 2026',
      ref: 'mer-gouv-cross',
      url: 'https://www.mer.gouv.fr/surveillance-et-sauvetage-en-mer',
    },
    {
      texte: 'Ministère de la Mer, « Sauvetage, remorquage et assistance en mer », novembre 2022',
      ref: 'mer-gouv-assistance',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/Sauvetage_remorquage_assistance_4p_DEF_Web.pdf',
    },
    { texte: 'Fiche « VHF : voies, procédures d’appel et SMDSM »', ref: 'fiche-vhf' },
    { texte: 'Fiche « Conduite à tenir en cas de danger grave ou de détresse »', ref: 'fiche-conduite-urgence' },
  ],
  notions: ['vhf-detresse', 'vhf-urgence-securite', 'vhf-fausses-alertes', 'vhf-sauvetage', 'signaux-detresse'],
  questions: [
    {
      question: 'Quelle est la différence entre Mayday et Pan-Pan ?',
      reponse:
        'MAYDAY signale un danger grave et imminent pour le navire ou ses occupants, avec demande d’assistance immédiate. PAN PAN signale un message urgent sur la sécurité du navire ou d’une personne, sans danger imminent.',
    },
    {
      question: 'Que dit-on dans un message Mayday ?',
      reponse:
        'MAYDAY trois fois, puis le nom du navire trois fois, sa position, la nature de la détresse, l’assistance demandée et le nombre de personnes à bord. Le message se répète jusqu’à accusé de réception.',
    },
    {
      question: 'Quel numéro appeler en cas d’urgence en mer ?',
      reponse:
        'Le 196, depuis le littoral : c’est le numéro unique du CROSS. En mer, on utilise le canal 16 de la VHF, qui reste prioritaire. Le 112 fonctionne aussi depuis le littoral.',
    },
    {
      question: 'Une panne de moteur, c’est Mayday ou Pan-Pan ?',
      reponse:
        'PAN PAN, tant qu’il n’y a pas de danger imminent. Le ministère de la Mer recommande un message PAN PAN sur le canal 16 en cas de difficulté, puis la position, la description du navire et l’assistance demandée.',
    },
    {
      question: 'Que faire après une fausse alerte ?',
      reponse:
        'L’annuler tout de suite en le disant sur le canal 16. Émettre un signal de détresse hors d’un cas de détresse ou d’un besoin d’assistance est interdit par l’annexe IV du RIPAM.',
    },
  ],
} satisfies ArticleGuide;
