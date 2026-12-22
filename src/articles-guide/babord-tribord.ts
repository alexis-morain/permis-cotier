import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `babord-tribord.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'babord-tribord',
  publieLe: '2027-02-22',
  verifieLe: '2026-12-22',
  titre: 'Bâbord, tribord et les mots du bord à connaître',
  court: 'Bâbord et tribord',
  question: 'Bâbord et tribord : quel côté, quelle couleur, quelles règles ?',
  reponse:
    'Tribord est le côté droit d’un bateau et bâbord le côté gauche, en regardant vers l’avant ; la nuit, le feu de côté est vert à tribord et rouge à bâbord.',
  sources: [
    {
      texte: 'Ministère des Armées, Cols bleus, « Le saviez-vous ? Tribord et bâbord »',
      ref: 'defense-babord-tribord',
      url: 'https://colsbleus.defense.gouv.fr/fr/le-saviez-vous-tribord-et-babord',
    },
    {
      texte: 'Règlement international pour prévenir les abordages en mer (RIPAM, COLREG), règles 3, 12, 14, 15, 21 et 34',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Arrêté du 30 novembre 2017, annexe I', ref: 'arrete-2017-11-30', fichier: 'article-annexe-i' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
  ],
  notions: ['balisage-lateral', 'feux-definitions', 'barre-routes-opposees', 'barre-routes-croisees', 'signaux-manoeuvre'],
  questions: [
    {
      question: 'Bâbord, c’est à gauche ou à droite ?',
      reponse:
        'À gauche. À bord d’un bâtiment, bâbord désigne la partie gauche quand on regarde vers l’avant, et tribord la partie droite.',
    },
    {
      question: 'Quelle couleur de feu à bâbord et à tribord ?',
      reponse:
        'Rouge à bâbord, vert à tribord. Chaque feu de côté éclaire un arc de 112,5 degrés, de l’avant jusqu’à 22,5 degrés sur l’arrière du travers de son côté.',
    },
    {
      question: 'Quelle couleur de bouée à bâbord et à tribord ?',
      reponse:
        'En région A, la bouée de bâbord est rouge et cylindrique, celle de tribord verte et conique. En région B, les couleurs sont inversées.',
    },
    {
      question: 'Que veut dire un son bref au sifflet ?',
      reponse:
        'Un navire à propulsion mécanique en vue d’un autre dit « je viens sur tribord » par un son bref, « je viens sur bâbord » par deux, « je bats en arrière » par trois.',
    },
    {
      question: 'Que faire face à un bateau à moteur qui arrive en sens inverse ?',
      reponse:
        'Si les deux bateaux font des routes opposées avec un risque d’abordage, chacun vient sur tribord pour passer par bâbord de l’autre. Dans le doute, on considère la situation comme existante.',
    },
    {
      question: 'Les marques de bâbord portent-elles des numéros pairs ?',
      reponse:
        'Oui, quand elles sont numérotées : le principe est des numéros pairs à bâbord et impairs à tribord, la suite suivant le sens conventionnel de balisage.',
    },
  ],
} satisfies ArticleGuide;
