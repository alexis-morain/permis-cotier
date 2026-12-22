import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `feux-de-navigation.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'feux-de-navigation',
  publieLe: '2027-04-12',
  verifieLe: '2026-12-22',
  titre: 'Feux de navigation bateau : ce qu’on allume de nuit',
  court: 'Les feux de navigation',
  question: 'Quels feux de navigation un bateau doit-il montrer de nuit ?',
  reponse:
    'Du coucher au lever du soleil, un bateau à moteur montre un feu blanc de tête de mât, un feu de poupe blanc et deux feux de côté, rouge à bâbord et vert à tribord ; sous 12 mètres, un feu blanc visible sur tout l’horizon peut remplacer les deux feux blancs.',
  sources: [
    {
      texte: 'Décret n° 77-733 du 6 juillet 1977, règlement international pour prévenir les abordages en mer (RIPAM), règles 20 à 27 et 30',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
  ],
  notions: ['feux-definitions', 'feux-portee', 'feux-moteur-route', 'feux-voile-aviron', 'feux-mouillage-echoue'],
  questions: [
    {
      question: 'Quand faut-il allumer les feux de navigation ?',
      reponse:
        'Du coucher au lever du soleil. Ils se montrent aussi du lever au coucher du soleil par visibilité réduite, d’après la règle 20 du RIPAM.',
    },
    {
      question: 'Quelle couleur de feu à bâbord et à tribord ?',
      reponse:
        'Rouge à bâbord, vert à tribord. Chaque feu de côté éclaire un arc de 112,5 degrés, de l’avant jusqu’à 22,5 degrés sur l’arrière du travers.',
    },
    {
      question: 'Quel feu pour un bateau au mouillage ?',
      reponse:
        'Un navire de moins de 50 mètres peut se contenter d’un feu blanc visible sur tout l’horizon, à l’endroit le plus visible. Un navire de moins de 7 mètres en est dispensé, sauf s’il est au mouillage ou échoué dans un chenal étroit, une voie d’accès ou un ancrage, à proximité de ces lieux, ou sur les routes habituellement fréquentées par d’autres navires (règle 30 e). Échoué, il ajoute deux feux rouges superposés, dont il est dispensé sous 12 mètres (règle 30 f).',
    },
    {
      question: 'Quelle est la portée des feux d’un bateau de moins de 12 mètres ?',
      reponse:
        'Feu de tête de mât, feu de poupe et feu blanc sur tout l’horizon : 2 milles. Feux de côté : 1 mille.',
    },
    {
      question: 'Quels feux pour un voilier qui fait route ?',
      reponse:
        'Des feux de côté et un feu de poupe. Sous 20 mètres, ils peuvent se réunir en un seul fanal au sommet du mât. Un voilier de moins de 7 mètres les montre si possible ; sinon il tient prête une lampe électrique ou un fanal à feu blanc, à montrer à temps pour prévenir un abordage.',
    },
  ],
} satisfies ArticleGuide;
