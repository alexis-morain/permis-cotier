import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `permis-jet-ski.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'permis-jet-ski',
  publieLe: '2027-01-18',
  verifieLe: '2026-12-22',
  titre: 'Quel permis pour un jet-ski ?',
  court: 'Le permis jet-ski',
  question: 'Quel permis faut-il pour conduire un jet-ski ?',
  reponse:
    'Le permis bateau, option côtière : la conduite d’un véhicule nautique à moteur, terme des textes pour le jet-ski, exige un titre de conduite. L’option côtière suffit, car un jet-ski ne navigue pas au-delà de 6 milles d’un abri, et de jour seulement.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 1', ref: 'decret-2007-1167', fichier: 'article-1' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 10', ref: 'decret-2007-1167', fichier: 'article-10' },
    { texte: 'Division 240, article 240-1.02 (définitions)', ref: 'division-240', fichier: 'article-240-1-02' },
    { texte: 'Division 240, article 240-2.01 (dispositions générales)', ref: 'division-240', fichier: 'article-240-2-01' },
    { texte: 'Division 240, article 240-2.12 (véhicules nautiques à moteur)', ref: 'division-240', fichier: 'article-240-2-12' },
    { texte: 'Division 240, article 240-3.02 (location et prêt)', ref: 'division-240', fichier: 'article-240-3-02' },
    { texte: 'Division 240, annexe 240-A.6 (déclaration préalable)', ref: 'division-240', fichier: 'article-annexe-240-a-6' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-obligation', 'securite-limitations'],
  questions: [
    {
      question: 'Faut-il un permis pour conduire un jet-ski ?',
      reponse:
        'Oui. La division 240 range le jet-ski parmi les véhicules nautiques à moteur et rappelle que leur conduite est soumise à la possession d’un titre de conduite.',
    },
    {
      question: 'Le permis côtier suffit-il pour un jet-ski ?',
      reponse:
        'Oui. Le jet-ski est limité à 6 milles d’un abri, ou à 2 milles s’il n’a qu’une place, soit la zone de l’option côtière. L’extension hauturière ne lui ouvre rien de plus.',
    },
    {
      question: 'Peut-on louer un jet-ski sans permis ?',
      reponse:
        'Seulement en initiation ou en randonnée encadrée par un moniteur diplômé, pour une personne de plus de seize ans sans titre. Pour partir seul, le loueur fait remplir une déclaration qui demande le type et le numéro du permis.',
    },
    {
      question: 'Peut-on naviguer en jet-ski la nuit ?',
      reponse:
        'Non. Selon l’article 240-2.12 de la division 240, les véhicules nautiques à moteur effectuent une navigation exclusivement diurne.',
    },
    {
      question: 'Quel équipement est obligatoire sur un jet-ski ?',
      reponse:
        'Un équipement individuel de flottabilité et un équipement néoprène d’au moins 2 mm, portés en permanence. Quand l’engin en est équipé, le coupe-circuit est relié au conducteur dès que le moteur est allumé.',
    },
    {
      question: 'À quel âge peut-on passer le permis pour un jet-ski ?',
      reponse:
        'À seize ans, comme pour tout permis bateau. Le décret du 2 août 2007 fixe cet âge minimum pour l’obtention du permis, option côtière comprise.',
    },
  ],
} satisfies ArticleGuide;
