import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `application-code-bateau.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'application-code-bateau',
  publieLe: '2027-04-05',
  verifieLe: '2026-12-22',
  titre: 'Application code bateau : les critères d’une bonne appli',
  court: 'Choisir une application code bateau',
  question: 'Comment choisir une application pour réviser le code bateau ?',
  reponse:
    'Une bonne application de code bateau reprend le format officiel de l’épreuve, 40 questions et 5 erreurs admises, cite le texte derrière chaque question, et dit clairement ce qu’elle coûte.',
  sources: [
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    {
      texte: 'Décret n° 77-733 du 6 juillet 1977, règlement international pour prévenir les abordages en mer (RIPAM), règle 22',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Division 240, article 240-2.05', ref: 'division-240', fichier: 'article-240-2-05' },
  ],
  notions: ['titre-examen'],
  questions: [
    {
      question: 'Quel est le format de l’examen du code bateau ?',
      reponse:
        'Quarante questions à choix multiple, cinq erreurs admises : trente-cinq bonnes réponses suffisent. C’est l’article 1er de l’arrêté du 28 septembre 2007 qui le fixe.',
    },
    {
      question: 'Une application suffit-elle pour avoir le permis bateau ?',
      reponse:
        'Non. L’option côtière exige aussi une formation pratique validée par un établissement agréé, et cinq heures au moins de formation théorique en salle, sauf pour les titulaires de l’option eaux intérieures.',
    },
    {
      question: 'Y a-t-il une application code bateau gratuite ?',
      reponse:
        'Oui. L’app de ce site est gratuite, sans compte ni publicité. Avant d’en installer une autre, vérifiez le prix affiché dans l’App Store et ce qui est réservé à l’abonnement.',
    },
    {
      question: 'Peut-on réviser le code bateau sans connexion ?',
      reponse:
        'Oui, si l’application embarque ses questions. L’app de ce site fonctionne sans réseau, au port comme en mer. Vérifiez ce point avant d’installer une autre application.',
    },
    {
      question: 'Existe-t-il une application code bateau pour Android ?',
      reponse:
        'Pas pour ce site : l’app existe sur iPhone, iPad et Mac. Sur Android, le site fait la même chose dans le navigateur et s’installe sur l’écran d’accueil.',
    },
  ],
} satisfies ArticleGuide;
