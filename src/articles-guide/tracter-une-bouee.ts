import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `tracter-une-bouee.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'tracter-une-bouee',
  publieLe: '2027-06-14',
  verifieLe: '2026-12-22',
  titre: 'Tracter une bouée ou un skieur : la réglementation',
  court: 'Tracter une bouée ou un skieur',
  question: 'Quelles règles pour tracter une bouée ou un skieur ?',
  reponse:
    'De jour seulement, au-delà de la bande des 300 mètres, avec deux personnes à bord dont une qui surveille, un gilet pour chaque personne tractée et une flamme orange de 2 mètres sur le bateau : ce sont les arrêtés des préfets maritimes, façade par façade.',
  sources: [
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 3', ref: 'decret-2007-1167', fichier: 'article-3' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Fiche « Ski nautique et activités nautiques tractées » (arrêtés préfectoraux)', ref: 'fiche-ski-nautique' },
    {
      texte: 'Arrêté n° 125/2013 du préfet maritime de la Méditerranée',
      ref: 'bande-300-metres',
      url: 'https://www.premar-mediterranee.gouv.fr/uploads/mediterranee/arretes/1430387765-index-2013-125.pdf',
    },
    {
      texte: 'Arrêté n° 2018/090 du préfet maritime de l’Atlantique',
      ref: 'bande-300-metres',
      url: 'https://www.premar-atlantique.gouv.fr/uploads/atlantique/arretes/1530198205-index-2018-090.pdf',
    },
    {
      texte: 'Arrêté n° 41/2018 du préfet maritime de la Manche et de la mer du Nord',
      ref: 'bande-300-metres',
      url: 'https://www.premar-manche.gouv.fr/uploads/ckeditor_storage/manche/41%20-%20Pratique%20des%20loisirs%20et%20sports%20nautiques%20.pdf',
    },
    { texte: 'Division 240, article 240-2.13', ref: 'division-240', fichier: 'article-240-2-13' },
  ],
  notions: ['ski-conditions', 'responsabilite-chef-de-bord'],
  questions: [
    {
      question: 'Faut-il le permis bateau pour tracter une bouée ?',
      reponse:
        'Oui, dès que le moteur dépasse 4,5 kilowatts (environ 6 chevaux), d’après l’article 2 du décret du 2 août 2007. Le décret ne prévoit aucun titre particulier pour tracter.',
    },
    {
      question: 'Combien de personnes faut-il à bord pour tracter une bouée ?',
      reponse:
        'Deux au moins. L’une conduit le bateau, l’autre surveille les personnes tractées ; les arrêtés de façade posent cette règle. Elle assure aussi les manœuvres d’urgence (Atlantique) ou le largage éventuel de la remorque d’un engin tracté (Méditerranée).',
    },
    {
      question: 'À quelle distance de la plage peut-on tracter ?',
      reponse:
        'Au-delà de la bande littorale des 300 mètres, comptée depuis la limite des eaux. L’arrêté de l’Atlantique ajoute une limite : moins de 2 milles de la côte.',
    },
    {
      question: 'Peut-on tracter une bouée la nuit ?',
      reponse:
        'Non. Les arrêtés de la Méditerranée, de l’Atlantique et de la Manche réservent le ski nautique et les engins tractés à la pratique de jour.',
    },
    {
      question: 'À quel âge peut-on surveiller la personne tractée ?',
      reponse:
        'À partir de 16 ans, l’âge minimal du permis. L’arrêté de la Méditerranée le dit en chiffres ; ceux de l’Atlantique et de la Manche parlent d’une personne en âge de passer le permis.',
    },
  ],
} satisfies ArticleGuide;
