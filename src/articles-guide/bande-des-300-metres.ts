import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `bande-des-300-metres.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'bande-des-300-metres',
  publieLe: '2027-05-10',
  verifieLe: '2026-12-22',
  titre: 'Bande des 300 mètres : vitesse et règles',
  court: 'La bande des 300 mètres',
  question: 'Quelle est la vitesse limite dans la bande des 300 mètres ?',
  reponse:
    'Dans la bande des 300 mètres le long du littoral, la vitesse est limitée à 5 nœuds, soit 9,3 km/h, sur les trois façades métropolitaines, balisage ou non ; des chenaux, des zones ou des arrêtés locaux peuvent y déroger.',
  sources: [
    {
      texte: 'Préfet maritime de la Manche et de la mer du Nord, arrêté n° 41/2018, articles 1er et 2',
      ref: 'bande-300-metres',
      url: 'https://www.premar-manche.gouv.fr/uploads/ckeditor_storage/manche/41%20-%20Pratique%20des%20loisirs%20et%20sports%20nautiques%20.pdf',
    },
    {
      texte: 'Préfet maritime de l’Atlantique, arrêté n° 2018/090, articles 1er et 2',
      ref: 'bande-300-metres',
      url: 'https://www.premar-atlantique.gouv.fr/uploads/atlantique/arretes/1530198205-index-2018-090.pdf',
    },
    {
      texte: 'Préfet maritime de la Méditerranée, arrêté n° 125/2013, articles 1, 2 et 10',
      ref: 'bande-300-metres',
      url: 'https://www.premar-mediterranee.gouv.fr/uploads/mediterranee/arretes/1430387765-index-2013-125.pdf',
    },
    { texte: 'Arrêté du 27 mars 1991 (balisage de la bande des 300 mètres), article 1er', ref: 'arrete-1991-03-27', fichier: 'article-1' },
    { texte: 'Arrêté du 27 mars 1991, annexe I (forme et espacement des bouées)', ref: 'arrete-1991-03-27', fichier: 'article-annexe-i' },
    { texte: 'Division 240, article 240-2.01 (zones de navigation)', ref: 'division-240', fichier: 'article-240-2-01' },
    { texte: 'Division 240, article 240-2.08 (engins de plage)', ref: 'division-240', fichier: 'article-240-2-08' },
    { texte: 'Fiche « Ski nautique et engins tractés »', ref: 'fiche-ski-nautique' },
  ],
  notions: ['balisage-plages', 'securite-limitations'],
  questions: [
    {
      question: 'Quelle est la vitesse limite dans la bande des 300 mètres ?',
      reponse:
        'Cinq nœuds, soit 9,3 km/h. Les arrêtés des préfets maritimes de la Manche, de l’Atlantique et de la Méditerranée la disent « générale et permanente ».',
    },
    {
      question: 'Combien font 5 nœuds en km/h ?',
      reponse:
        '9,26 km/h, soit environ 9,3. Un nœud est un mille marin par heure, et un mille marin vaut 1 852 mètres.',
    },
    {
      question: 'La limite de 5 nœuds vaut-elle s’il n’y a pas de bouées ?',
      reponse:
        'Oui. Les trois arrêtés précisent qu’elle n’est pas subordonnée à la présence d’un balisage. Les bouées signalent la limite extérieure, elles ne créent pas la règle.',
    },
    {
      question: 'D’où se mesure la bande des 300 mètres ?',
      reponse:
        'De la limite des eaux à l’instant considéré. La bande se déplace avec la marée, et, en Atlantique et en Méditerranée, elle entoure aussi les îles, les îlots, les rochers émergés et les digues. L’arrêté de la Manche se borne à la limite des eaux.',
    },
    {
      question: 'Y a-t-il une limite de vitesse au-delà de 300 mètres ?',
      reponse:
        'Les articles étudiés ici n’en posent pas de générale. Des arrêtés particuliers peuvent en fixer : l’arrêté de la Méditerranée le prévoit expressément dans son article 2.2.',
    },
    {
      question: 'Peut-on faire du ski nautique ou tracter une bouée dans la bande ?',
      reponse:
        'Non. Les trois arrêtés réservent ces activités à la zone située au-delà de la bande, et de jour. En Méditerranée, le départ du rivage et le retour se font par un chenal de vitesse.',
    },
  ],
} satisfies ArticleGuide;
