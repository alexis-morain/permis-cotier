import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `certificat-medical-permis-bateau.astro`.
 */
export const article = {
  slug: 'certificat-medical-permis-bateau',
  publieLe: '2027-03-01',
  verifieLe: '2026-12-22',
  titre: 'Certificat médical du permis bateau : cerfa et critères',
  court: 'Le certificat médical',
  question: 'Faut-il un certificat médical pour passer le permis bateau ?',
  reponse:
    'Oui, pour une première option du permis : un certificat de moins de six mois, établi sur le cerfa 14673*01 par tout médecin inscrit à l’Ordre. Il n’est pas redemandé pour une extension ou une seconde option.',
  sources: [
    { texte: 'Arrêté du 28 septembre 2007, article 6', ref: 'arrete-2007-09-28', fichier: 'article-6' },
    { texte: 'Arrêté du 28 septembre 2007, annexe VI (aptitude physique)', ref: 'arrete-2007-09-28', fichier: 'article-annexe-vi' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 8', ref: 'decret-2007-1167', fichier: 'article-8' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
    {
      texte: 'Formulaire cerfa n° 14681*03, demande d’inscription à une option de base',
      ref: 'service-public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R21199',
    },
  ],
  notions: ['titre-conditions'],
  questions: [
    {
      question: 'Le certificat médical est-il obligatoire pour le permis bateau ?',
      reponse:
        'Oui pour une première option de base, côtière ou eaux intérieures. Le candidat à une extension ou à une seconde option n’a pas à en fournir un nouveau, d’après le ministère.',
    },
    {
      question: 'Quel est le cerfa du certificat médical du permis bateau ?',
      reponse:
        'Le cerfa 14673*01, « certificat d’aptitude physique au titre de conduite des bateaux de plaisance à moteur ». Il ne faut pas le confondre avec le cerfa 14681*03, qui est la demande d’inscription.',
    },
    {
      question: 'Combien de temps le certificat médical est-il valable ?',
      reponse:
        'Il doit avoir moins de six mois, d’après l’article 6 de l’arrêté du 28 septembre 2007. Mieux vaut le faire établir peu avant le dépôt du dossier.',
    },
    {
      question: 'Peut-on obtenir le certificat par téléconsultation ?',
      reponse:
        'Non. Le ministère rappelle que, selon l’Ordre national des médecins, le certificat ne peut pas être établi sur la base d’une téléconsultation.',
    },
    {
      question: 'Peut-on passer le permis bateau avec des lunettes ?',
      reponse:
        'Oui. Les verres correcteurs sont admis, à condition de porter des verres organiques, un système d’attache et d’avoir une deuxième paire à bord. L’acuité exigée s’apprécie avec ou sans correction.',
    },
  ],
} satisfies ArticleGuide;
