import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `permis-fluvial-apres-cotier.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'permis-fluvial-apres-cotier',
  publieLe: '2027-05-17',
  verifieLe: '2026-12-22',
  titre: 'Permis fluvial quand on a le côtier : la démarche',
  court: 'Le fluvial après le côtier',
  question: 'Comment passer le permis fluvial quand on a déjà le côtier ?',
  reponse:
    'Le titulaire du côtier passe l’option « eaux intérieures » en candidat libre : une épreuve théorique de 40 questions, 30 € d’inscription, sans cours en salle, sans nouvelle formation pratique et sans nouveau certificat médical.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 12', ref: 'decret-2007-1167', fichier: 'article-12' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme côtier, écluses)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, article 2 (option eaux intérieures)', ref: 'arrete-2007-09-28', fichier: 'article-2' },
    { texte: 'Arrêté du 28 septembre 2007, article 5 (grande plaisance eaux intérieures)', ref: 'arrete-2007-09-28', fichier: 'article-5' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
  ],
  notions: ['titre-options'],
  questions: [
    {
      question: 'Faut-il refaire la formation pratique pour le fluvial quand on a le côtier ?',
      reponse:
        'Non. Le ministère de la Mer écrit que le candidat libre à la seconde option ne suit pas de nouveau une formation pratique. L’arrêté du 28 septembre 2007 le dispense aussi des 5 heures de formation théorique en salle.',
    },
    {
      question: 'Combien coûte le permis fluvial pour un titulaire du côtier ?',
      reponse:
        'Selon le ministère, 30 € de frais d’inscription à l’organisme d’examen. Le candidat libre ne paie pas le timbre fiscal de 78 € de délivrance, réservé à la première option. Une formation en bateau-école reste facultative, à prix libre.',
    },
    {
      question: 'Le permis côtier suffit-il pour naviguer sur un lac ?',
      reponse:
        'Sur les lacs et plans d’eau fermés, oui : l’article 12 du décret du 2 août 2007 donne à l’option côtière la valeur de l’option eaux intérieures. Sur les canaux, les fleuves et les rivières, non.',
    },
    {
      question: 'Combien de questions à l’épreuve du permis fluvial ?',
      reponse:
        'Quarante questions à choix multiple, avec cinq erreurs admises au plus. Le programme couvre les voies navigables, les écluses, les barrages, les règles de route et la VHF fluviale.',
    },
    {
      question: 'Faut-il un nouveau certificat médical pour la seconde option ?',
      reponse:
        'Non. Le ministère de la Mer précise que le candidat à une seconde option ou à une extension n’a pas à en fournir un nouveau. Le certificat de moins de 6 mois est demandé pour la première option.',
    },
    {
      question: 'Jusqu’à quelle longueur de bateau vaut l’option eaux intérieures ?',
      reponse:
        'Moins de 20 mètres. À partir de 20 mètres, l’extension « grande plaisance eaux intérieures » est requise : une formation pratique d’au moins 9 heures, ouverte à 18 ans.',
    },
  ],
} satisfies ArticleGuide;
