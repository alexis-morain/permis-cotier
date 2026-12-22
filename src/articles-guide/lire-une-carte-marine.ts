import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `lire-une-carte-marine.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'lire-une-carte-marine',
  publieLe: '2027-02-15',
  verifieLe: '2026-12-22',
  titre: 'Lire une carte marine : sondes, dangers, symboles',
  court: 'Lire une carte marine',
  question: 'Comment lire une carte marine : sondes, dangers et symboles ?',
  reponse:
    'Une carte marine se lit à la couleur (blanc profond, bleu peu profond, vert qui découvre, jaune la terre), puis aux sondes, des profondeurs en mètres comptées depuis le zéro des cartes, le niveau des plus basses mers.',
  sources: [
    { texte: 'Fiche « Lecture d’une carte marine »', ref: 'fiche-carte-marine' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, article 4', ref: 'arrete-2007-09-28', fichier: 'article-4' },
    { texte: 'Division 240, article 240-2.04', ref: 'division-240', fichier: 'article-240-2-04' },
  ],
  notions: ['carte-generalites', 'carte-symboles', 'carte-dangers-amers', 'carte-distances'],
  questions: [
    {
      question: 'Que signifient les couleurs d’une carte marine ?',
      reponse:
        'Le blanc porte les eaux profondes, le bleu les petits fonds, le vert l’estran qui découvre entre haute et basse mer, le jaune ou le beige la terre, qui ne découvre jamais.',
    },
    {
      question: 'Qu’est-ce qu’une sonde sur une carte marine ?',
      reponse:
        'Une profondeur d’eau, en mètres sur les cartes françaises, comptée depuis le zéro des cartes. C’est la profondeur minimale : la hauteur de la marée du moment s’y ajoute.',
    },
    {
      question: 'Que veut dire un chiffre souligné sur une carte marine ?',
      reponse:
        'Ce n’est pas une profondeur mais une hauteur : celle d’un haut-fond qui découvre à basse mer, comptée au-dessus du zéro des cartes.',
    },
    {
      question: 'Comment mesurer une distance sur une carte marine ?',
      reponse:
        'Sur l’échelle des latitudes, portée sur les bords verticaux : une minute de latitude vaut un mille marin, soit 1 852 mètres. Jamais sur l’échelle des longitudes.',
    },
    {
      question: 'Une carte marine gratuite suffit-elle à bord ?',
      reponse:
        'Les textes ne parlent pas de prix. De 2 à moins de 6 milles d’un abri, la carte doit être officielle, élaborée à partir des informations d’un service hydrographique national, et tenue à jour.',
    },
  ],
} satisfies ArticleGuide;
