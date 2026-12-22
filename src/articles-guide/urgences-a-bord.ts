import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `urgences-a-bord.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'urgences-a-bord',
  publieLe: '2027-06-28',
  verifieLe: '2026-12-22',
  titre: 'Incendie à bord, voie d’eau, homme à la mer : les gestes',
  court: 'Incendie, voie d’eau, homme à la mer',
  question: 'Que faire en cas d’incendie, de voie d’eau ou d’homme à la mer ?',
  reponse:
    'Dans les trois cas, faire porter les gilets, alerter tôt sur le canal 16 de la VHF ou par le 196, puis agir dans l’ordre : couper l’alimentation d’un feu, localiser puis aveugler une voie d’eau, jeter la bouée et ne plus quitter l’homme à la mer des yeux.',
  sources: [
    { texte: 'Fiche « Conduite à tenir en cas de danger grave ou de détresse »', ref: 'fiche-conduite-urgence' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Division 240, article 240-2.01', ref: 'division-240', fichier: 'article-240-2-01' },
    { texte: 'Division 240, article 240-2.03', ref: 'division-240', fichier: 'article-240-2-03' },
    { texte: 'Division 240, article 240-2.04', ref: 'division-240', fichier: 'article-240-2-04' },
    { texte: 'Division 240, article 240-2.17', ref: 'division-240', fichier: 'article-240-2-17' },
    { texte: 'Division 240, annexe 240-A.3 (extincteurs)', ref: 'division-240', fichier: 'article-annexe-240-a-3' },
    {
      texte: 'RIPAM (décret n° 77-733), annexe IV, signaux de détresse',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    {
      texte: 'Ministère de la Mer, « Comment alerter les secours en mer ? », page mise à jour le 2 juillet 2025',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer',
    },
    {
      texte: 'Ministère de la Mer, « Règles de sécurité pour les loisirs nautiques en mer »',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/regles-de-securite-pour-les-loisirs-nautiques-en-mer',
    },
  ],
  notions: ['conduite-detresse', 'conduite-incendie-voie-eau', 'conduite-homme-a-la-mer', 'vhf-detresse'],
  questions: [
    {
      question: 'Que faire en cas d’homme à la mer ?',
      reponse:
        'Crier « homme à la mer », désigner un équipier qui garde la personne à vue, jeter une bouée, marquer la position au GPS, puis revenir en évitant l’hélice. Si elle n’est pas retrouvée tout de suite, lancer un MAYDAY.',
    },
    {
      question: 'Que faire en cas de voie d’eau ?',
      reponse:
        'Faire porter les gilets, localiser l’entrée d’eau, l’aveugler, puis assécher et vérifier que le niveau baisse. Si ce n’est pas le cas, la fuite dépasse les moyens du bord : alerter et rallier l’abri le plus proche.',
    },
    {
      question: 'Que faire en cas d’incendie à bord ?',
      reponse:
        'Couper l’alimentation de ce qui brûle, attaquer la base des flammes à l’extincteur, ne pas ouvrir grand le capot d’un compartiment moteur en feu et alerter dès que le feu n’est pas maîtrisé en quelques instants.',
    },
    {
      question: 'Quel numéro appeler en cas d’urgence en mer ?',
      reponse:
        'En mer, le canal 16 de la VHF, qui joint le CROSS. Depuis le littoral ou avec un téléphone, le 196, numéro unique et gratuit du CROSS. Le 196 ne remplace pas le canal 16.',
    },
    {
      question: 'Quelle différence entre MAYDAY et PAN PAN ?',
      reponse:
        'MAYDAY annonce un danger grave et imminent qui exige une assistance immédiate. PAN PAN annonce un message d’urgence concernant la sécurité du navire ou des personnes à bord.',
    },
    {
      question: 'Quel matériel est obligatoire pour l’incendie et la voie d’eau ?',
      reponse:
        'Dès la navigation à moins de 2 milles d’un abri : un ou plusieurs extincteurs portatifs et, sur un navire non auto-videur ou habitable, un dispositif d’assèchement manuel.',
    },
  ],
} satisfies ArticleGuide;
