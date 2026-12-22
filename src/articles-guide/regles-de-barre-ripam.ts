import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `regles-de-barre-ripam.astro`.
 */
export const article = {
  slug: 'regles-de-barre-ripam',
  publieLe: '2027-03-22',
  verifieLe: '2026-12-22',
  titre: 'RIPAM : les règles de barre, qui a priorité en mer ?',
  court: 'Les règles de barre',
  question: 'Qui a priorité en mer selon le RIPAM ?',
  reponse:
    'Le RIPAM désigne le navire qui s’écarte : entre deux bateaux à moteur qui se croisent, celui qui voit l’autre sur tribord ; face à face, chacun vient sur tribord ; un navire qui en rattrape un autre s’écarte toujours.',
  sources: [
    {
      texte: 'RIPAM (COLREG), règles 1 à 19 : texte publié par le ministère de la Mer',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
  ],
  notions: ['barre-routes-croisees', 'barre-routes-opposees', 'barre-rattrapant', 'barre-voiliers', 'barre-hierarchie-privileges'],
  questions: [
    {
      question: 'Qui a priorité entre deux bateaux à moteur qui se croisent ?',
      reponse:
        'Celui qui voit l’autre sur tribord s’écarte (règle 15). L’autre, qui voit le premier sur bâbord, maintient son cap et sa vitesse. Le navire qui s’écarte évite si possible de croiser sur l’avant.',
    },
    {
      question: 'Qui a priorité, un voilier ou un bateau à moteur ?',
      reponse:
        'En règle générale le voilier : un navire à propulsion mécanique faisant route s’écarte d’un navire à voile (règle 18). Exceptions : le navire qui en rattrape un autre, et le chenal étroit.',
    },
    {
      question: 'Que faire face à un bateau qui arrive en sens inverse ?',
      reponse:
        'Pour deux navires à moteur sur des routes opposées, chacun vient sur tribord pour passer par bâbord l’un de l’autre (règle 14). En cas de doute sur la situation, on la considère comme existante.',
    },
    {
      question: 'Qui s’écarte entre deux voiliers ?',
      reponse:
        'Si les vents viennent de bords différents, celui qui reçoit le vent de bâbord s’écarte. Du même bord, le voilier au vent s’écarte de celui qui est sous le vent (règle 12).',
    },
    {
      question: 'RIPAM et COLREG, est-ce le même texte ?',
      reponse:
        'Oui. Le texte français du Règlement international pour prévenir les abordages en mer, convention de 1972, porte les deux sigles. Les règles 4 à 19 en sont les règles de barre et de route.',
    },
  ],
} satisfies ArticleGuide;
