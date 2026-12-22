import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `age-permis-bateau.astro`.
 */
export const article = {
  slug: 'age-permis-bateau',
  publieLe: '2027-03-08',
  verifieLe: '2026-12-22',
  titre: 'Âge du permis bateau : 16 ans, et 14 ans en club',
  court: 'L’âge du permis',
  question: 'À quel âge peut-on passer le permis bateau ?',
  reponse:
    'À seize ans, pour l’option côtière comme pour l’extension hauturière. Dès quatorze ans, un membre d’un organisme affilié à une fédération sportive agréée peut conduire de jour, sans permis, dans le cadre de ses activités.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 8', ref: 'decret-2007-1167', fichier: 'article-8' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 9', ref: 'decret-2007-1167', fichier: 'article-9' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 25', ref: 'decret-2007-1167', fichier: 'article-25' },
    { texte: 'Arrêté du 28 septembre 2007, annexe IX', ref: 'arrete-2007-09-28', fichier: 'article-annexe-ix' },
    { texte: 'Arrêté du 28 septembre 2007, article 24', ref: 'arrete-2007-09-28', fichier: 'article-24' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-conditions'],
  questions: [
    {
      question: 'À quel âge peut-on passer le permis bateau ?',
      reponse:
        'À seize ans. L’article 3 du décret du 2 août 2007 fixe cet âge minimum pour le permis, sauf pour l’extension « grande plaisance eaux intérieures », qui demande dix-huit ans.',
    },
    {
      question: 'Peut-on passer le permis bateau à 14 ans ?',
      reponse:
        'Non, pas le permis. Dès quatorze ans, on peut seulement conduire de jour un bateau de moins de 20 mètres dans le cadre d’un organisme affilié à une fédération sportive agréée, avec l’encadrement fixé par arrêté.',
    },
    {
      question: 'Y a-t-il un âge maximum pour passer le permis bateau ?',
      reponse:
        'L’article 3 ne fixe qu’un âge minimum. La condition qui s’applique à tous les âges est l’aptitude physique, attestée par un certificat médical.',
    },
    {
      question: 'Peut-on conduire un bateau à 16 ans sans permis ?',
      reponse:
        'Oui, pendant un an, en conduite accompagnée : avec une personne titulaire depuis au moins trois ans d’un titre de conduite, dans les limites de son titre, après une déclaration de l’accompagnateur.',
    },
    {
      question: 'Faut-il 18 ans pour conduire un bateau de plus de 20 mètres ?',
      reponse:
        'Seulement en eaux intérieures, où l’extension « grande plaisance » demande dix-huit ans. En mer, le décret ne fixe aucune limite de longueur à l’option côtière.',
    },
  ],
} satisfies ArticleGuide;
