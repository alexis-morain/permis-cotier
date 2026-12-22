import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `mille-marin-et-noeud.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'mille-marin-et-noeud',
  publieLe: '2027-02-01',
  verifieLe: '2026-12-22',
  titre: 'Mille marin et nœud : en km et en km/h',
  court: 'Mille marin et nœud',
  question: 'Combien valent un mille marin et un nœud en kilomètres et en km/h ?',
  reponse:
    'Un mille marin vaut 1 852 mètres, soit 1,852 km, et un nœud est un mille marin par heure, soit 1,852 km/h : 5 nœuds font donc 9,26 km/h.',
  sources: [
    {
      texte: 'Préfet maritime de la Manche et de la mer du Nord, « Mémento à l’usage des maires du littoral », édition 2023',
      ref: 'premar-manche',
      url: 'https://premar-manche.gouv.fr/uploads/manche/pages/f42c49b34c5b5d5a3e085989d1996c40.pdf',
    },
    {
      texte: 'Ministère des Armées, Cols bleus, « Le saviez-vous ? Nœud »',
      ref: 'defense-noeud',
      url: 'https://colsbleus.defense.gouv.fr/fr/le-saviez-vous-noeud',
    },
    { texte: 'Fiche « Lecture d’une carte marine »', ref: 'fiche-carte-marine' },
    { texte: 'Fiche « Autonomie en carburant »', ref: 'fiche-carburant' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, annexe I', ref: 'arrete-2007-09-28', fichier: 'article-annexe-i' },
    { texte: 'Division 240, article 240-2.04', ref: 'division-240', fichier: 'article-240-2-04' },
    {
      texte: 'Arrêté n° 41/2018 du préfet maritime de la Manche et de la mer du Nord, article 2',
      ref: 'bande-300-metres',
      url: 'https://www.premar-manche.gouv.fr/uploads/ckeditor_storage/manche/41%20-%20Pratique%20des%20loisirs%20et%20sports%20nautiques%20.pdf',
    },
  ],
  notions: ['carte-distances', 'balisage-plages'],
  questions: [
    {
      question: 'Combien de kilomètres font un mille marin ?',
      reponse:
        'Un mille marin vaut 1 852 mètres, soit 1,852 kilomètre. C’est aussi la longueur d’une minute de latitude.',
    },
    {
      question: 'Combien de km/h font un nœud ?',
      reponse:
        'Un nœud vaut 1,852 km/h, puisqu’il correspond à un mille marin parcouru en une heure. Dix nœuds font 18,52 km/h.',
    },
    {
      question: 'Mille marin et mille nautique : est-ce la même chose ?',
      reponse:
        'Oui. Les deux noms désignent la même unité de 1 852 mètres, employée pour les distances en mer.',
    },
    {
      question: 'Combien font 6 milles en kilomètres ?',
      reponse:
        '6 milles font 11,112 kilomètres, soit 11,1 km. C’est la limite de l’option côtière : jusqu’à 6 milles d’un abri.',
    },
    {
      question: 'À combien de km/h correspond la limite de 5 nœuds près de la plage ?',
      reponse:
        'À 9,26 km/h. Les arrêtés des préfets maritimes limitent la vitesse à 5 nœuds dans la bande littorale des 300 mètres, sauf dans les zones et chenaux qu’ils prévoient.',
    },
    {
      question: 'Combien de temps pour parcourir 6 milles ?',
      reponse:
        'À 5 nœuds, 1 h 12 ; à 10 nœuds, 36 minutes. Le temps en heures est la distance en milles divisée par la vitesse en nœuds.',
    },
  ],
} satisfies ArticleGuide;
