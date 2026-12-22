import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `reviser-le-permis-cotier.astro`.
 */
export const article = {
  slug: 'reviser-le-permis-cotier',
  publieLe: '2027-03-29',
  verifieLe: '2026-12-22',
  titre: 'Comment réviser le code bateau : quoi, dans quel ordre',
  court: 'Réviser le code bateau',
  question: 'Comment réviser le code bateau ?',
  reponse:
    'Réviser les quatorze thèmes du programme de l’arrêté du 28 septembre 2007, puis s’entraîner thème par thème, enfin passer des examens blancs au format réel : quarante questions, cinq erreurs admises.',
  sources: [
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, article 3', ref: 'arrete-2007-09-28', fichier: 'article-3' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-examen'],
  questions: [
    {
      question: 'Comment réviser le code bateau tout seul ?',
      reponse:
        'Par thème, d’abord en lisant la leçon, puis en s’entraînant avec la correction et la source après chaque réponse. Les examens blancs viennent ensuite, au format réel de quarante questions.',
    },
    {
      question: 'Par quel thème commencer pour réviser le code bateau ?',
      reponse:
        'Le cours de ce site commence par le balisage, qui se voit, puis les règles de barre, les feux et les signaux. L’arrêté ne fixe aucun ordre d’apprentissage : c’est un choix pédagogique.',
    },
    {
      question: 'Combien d’erreurs sont admises au code bateau ?',
      reponse:
        'Cinq sur quarante questions, d’après l’article 1er de l’arrêté du 28 septembre 2007. Il faut donc au moins trente-cinq bonnes réponses.',
    },
    {
      question: 'Combien de temps le code bateau reste-t-il valable ?',
      reponse:
        'Dix-huit mois. Le candidat conserve le bénéfice de la réussite à l’épreuve théorique pendant ce délai, pour valider la formation pratique.',
    },
    {
      question: 'Les révisions en ligne remplacent-elles la formation en salle ?',
      reponse:
        'Non. Pour une première option, le candidat suit au minimum cinq heures de formation théorique et une formation pratique dans un établissement agréé. La révision en ligne s’y ajoute.',
    },
  ],
} satisfies ArticleGuide;
