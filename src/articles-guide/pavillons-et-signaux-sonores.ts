import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `pavillons-et-signaux-sonores.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'pavillons-et-signaux-sonores',
  publieLe: '2027-05-24',
  verifieLe: '2026-12-22',
  titre: 'Pavillon alpha et signaux sonores : ce qu’ils disent',
  court: 'Pavillons et signaux sonores',
  question: 'Que signifient le pavillon alpha et les signaux sonores d’un bateau ?',
  reponse:
    'Le pavillon A (Alpha) signale un navire occupé à des opérations de plongée ; au sifflet, un son bref veut dire « je viens sur tribord », deux « je viens sur bâbord », trois « je bats en arrière », et au moins cinq sons brefs rapides « je doute de vos intentions ».',
  sources: [
    {
      texte: 'RIPAM (décret n° 77-733 du 6 juillet 1977) : règles 27, 32, 33, 34 et 35, annexe IV',
      ref: 'decret-77-733',
      url: 'https://www.mer.gouv.fr/sites/default/files/2020-11/texte-colreg.pdf',
    },
    { texte: 'Division 240, article 240-2.03 (pavillon national)', ref: 'division-240', fichier: 'article-240-2-03' },
    { texte: 'Division 240, article 240-2.13 (engins à sustentation hydropropulsés)', ref: 'division-240', fichier: 'article-240-2-13' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme de l’option côtière)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Fiche « Ski nautique et engins tractés » (arrêtés des préfets maritimes)', ref: 'fiche-ski-nautique' },
  ],
  notions: ['signaux-manoeuvre', 'signaux-avertissement', 'signaux-brume', 'securite-plongeurs'],
  questions: [
    {
      question: 'Que signifie le pavillon alpha sur un bateau ?',
      reponse:
        'Le pavillon A du Code international de signaux signale un navire participant à des opérations de plongée. Quand ses dimensions ne permettent pas les feux et marques complets, la règle 27 du RIPAM prescrit une reproduction rigide d’au moins un mètre de hauteur, visible sur tout l’horizon.',
    },
    {
      question: 'Que veulent dire un son bref, deux sons brefs et trois sons brefs ?',
      reponse:
        'Un son bref : « je viens sur tribord ». Deux : « je viens sur bâbord ». Trois : « je bats en arrière ». Ces signaux valent pour un navire à propulsion mécanique faisant route, quand les navires sont en vue les uns des autres.',
    },
    {
      question: 'Quelle est la durée d’un son bref et d’un son prolongé ?',
      reponse:
        'Un son bref dure environ une seconde, un son prolongé de quatre à six secondes, d’après la règle 32 du RIPAM.',
    },
    {
      question: 'Quel signal sonore émettre par brouillard, avec un bateau à moteur ?',
      reponse:
        'En route avec de l’erre, un son prolongé à des intervalles de deux minutes au plus. Sans erre, deux sons prolongés séparés d’environ deux secondes. Un voilier émet un son prolongé suivi de deux sons brefs.',
    },
    {
      question: 'Un petit bateau doit-il avoir un sifflet ?',
      reponse:
        'Pas en dessous de 12 mètres : la règle 33 impose le sifflet à partir de cette longueur. Un navire plus petit doit tout de même disposer d’un autre moyen d’émettre un signal sonore efficace.',
    },
    {
      question: 'Un son continu est-il un signal de détresse ?',
      reponse:
        'Oui. Le son continu produit par un appareil de signaux de brume figure à l’annexe IV du RIPAM. Ces signaux ne s’emploient que pour indiquer une détresse ou un besoin d’assistance.',
    },
  ],
} satisfies ArticleGuide;
