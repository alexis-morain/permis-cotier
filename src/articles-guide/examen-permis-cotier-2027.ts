import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `examen-permis-cotier-2027.astro`. Voir `docs/guide-articles.md`.
 *
 * L'article suit une annonce, pas un texte réglementaire : aucun arrêté modifié
 * n'est paru au 25 décembre 2026. À relire dès que le ministère publie le détail
 * (annoncé pour janvier 2027 aux établissements de formation).
 */
export const article = {
  slug: 'examen-permis-cotier-2027',
  publieLe: '2026-12-28',
  verifieLe: '2026-12-25',
  titre: 'Examen du permis côtier : ce qui change le 1er avril 2027',
  court: 'L’examen en 2027',
  question: 'Qu’est-ce qui change à l’examen du permis côtier le 1er avril 2027 ?',
  reponse:
    'Le format reste le même, quarante questions. À partir du 1er avril 2027, de nouvelles questions en mises en situation et de nouvelles illustrations s’ajoutent, sur le chef de bord, l’alcool et les stupéfiants, les outils numériques de navigation et la protection des herbiers.',
  sources: [
    {
      texte:
        'Ministère chargé de la Mer et de la Pêche, « Permis de plaisance : modernisation de l’épreuve théorique pour renforcer la sécurité en mer », communiqué du 26 novembre 2026',
      ref: 'ecologie-gouv-epreuve-2027',
      url: 'https://www.ecologie.gouv.fr/presse/permis-plaisance-modernisation-lepreuve-theorique-renforcer-securite-mer',
    },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
  ],
  notions: ['titre-examen', 'responsabilite-chef-de-bord'],
  questions: [
    {
      question: 'L’examen du permis côtier passe-t-il à plus de 40 questions en 2027 ?',
      reponse:
        'Non. Le ministère écrit que le format reste inchangé : quarante questions théoriques, et une formation pratique validée par l’établissement de formation agréé.',
    },
    {
      question: 'À quelle date la nouvelle épreuve entre-t-elle en vigueur ?',
      reponse:
        'Le 1er avril 2027, d’après le communiqué du 26 novembre 2026. Une épreuve passée avant cette date se fait sur la version actuelle.',
    },
    {
      question: 'Le prix de l’examen change-t-il en 2027 ?',
      reponse:
        'Non. L’inscription à l’épreuve théorique reste à 30 euros auprès d’un organisme agréé, et le droit de délivrance du titre à 78 euros.',
    },
    {
      question: 'Faut-il tout réviser de nouveau pour la nouvelle épreuve ?',
      reponse:
        'Non. Le ministère conserve les connaissances fondamentales et les enrichit de nouvelles questions. Balisage, feux, règles de barre et sécurité restent au programme.',
    },
    {
      question: 'Qui rédige les nouvelles questions ?',
      reponse:
        'Le ministère chargé de la Mer et de la Pêche, avec le concours de Codes Rousseau, son prestataire. Les questions de l’épreuve ne sont pas publiées.',
    },
    {
      question: 'L’extension hauturière change-t-elle aussi ?',
      reponse:
        'Oui. Ses supports et la carte de l’épreuve sont actualisés, et ses exercices tiennent davantage compte des outils numériques, selon le même communiqué.',
    },
  ],
} satisfies ArticleGuide;
