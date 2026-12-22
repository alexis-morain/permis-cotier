import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `echelle-de-beaufort.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'echelle-de-beaufort',
  publieLe: '2027-01-25',
  verifieLe: '2026-12-22',
  titre: 'L’échelle de Beaufort et le bulletin météo marine',
  court: 'L’échelle de Beaufort',
  question: 'Que mesure l’échelle de Beaufort, et que dit un bulletin météo marine ?',
  reponse:
    'L’échelle de Beaufort classe le vent moyen de 0 à 12 : la force 7, le grand frais, commence à 28 nœuds. Dès la force 7 sur la côte, Météo-France émet un avis de grand frais, un bulletin météorologique spécial (BMS).',
  sources: [
    { texte: 'Fiche « Échelle de Beaufort, état de la mer et bulletins »', ref: 'fiche-meteo' },
    {
      texte: 'Météo-France, « Guide marine », octobre 2022 (glossaire « Rafale », « Avis ou BMS », échelles)',
      ref: 'meteofrance-guide-marine',
      url: 'https://meteofrance.fr/sites/meteofrance.fr/files/files/editorial/Guide_marine_octobre2022.pdf',
    },
    { texte: 'Arrêté du 28 septembre 2007, article 1 (programme de l’épreuve théorique)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, annexe I (objectif n° 4 de la formation pratique)', ref: 'arrete-2007-09-28', fichier: 'article-annexe-i' },
    { texte: 'Division 240, article 240-2.05 (matériel semi-hauturier)', ref: 'division-240', fichier: 'article-240-2-05' },
  ],
  notions: ['meteo-beaufort', 'meteo-bulletin'],
  questions: [
    {
      question: 'À partir de quelle force parle-t-on de grand frais ?',
      reponse:
        'À partir de la force 7, soit un vent moyen de 28 à 33 nœuds. La force 6, le vent frais, va de 22 à 27 nœuds.',
    },
    {
      question: 'Qu’est-ce qu’un avis de grand frais ?',
      reponse:
        'C’est un bulletin météorologique spécial (BMS) de Météo-France, émis dès que le vent moyen observé ou prévu atteint la force 7 sur le domaine de la côte.',
    },
    {
      question: 'L’échelle de Beaufort tient-elle compte des rafales ?',
      reponse:
        'Non. Le degré décrit le vent moyen, mesuré à dix mètres au-dessus de la surface sur dix minutes. En mer, les rafales peuvent être supérieures de 40 à 50 % au vent moyen : un force 5 peut porter des pointes de force 6 à 7.',
    },
    {
      question: 'Beaufort et état de la mer, est-ce la même échelle ?',
      reponse:
        'Non. Beaufort mesure le vent de 0 à 12 ; l’état de la mer, de 0 à 9, décrit la hauteur des vagues. Le premier ne se déduit pas mécaniquement du second.',
    },
    {
      question: 'Où trouver le bulletin météo marine ?',
      reponse:
        'Avant de partir chez Météo-France (site, application, répondeur) et à l’affichage de la capitainerie. En mer, les CROSS le diffusent en VHF après une annonce sur le canal 16, et le Navtex en reçoit les avis.',
    },
    {
      question: 'L’échelle de Beaufort est-elle au programme du permis côtier ?',
      reponse:
        'Oui. L’arrêté du 28 septembre 2007 demande de savoir se procurer les prévisions et de connaître l’échelle anémométrique Beaufort et l’état de la mer.',
    },
  ],
} satisfies ArticleGuide;
