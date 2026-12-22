import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `immatriculation-bateau.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'immatriculation-bateau',
  publieLe: '2027-05-31',
  verifieLe: '2026-12-22',
  titre: 'Immatriculation bateau : enregistrement, DAFN et taxe',
  court: 'Immatriculer son bateau',
  question: 'Comment immatriculer son bateau et que devient le DAFN ?',
  reponse:
    'Depuis le 1er janvier 2022, l’immatriculation et la francisation forment une seule démarche, l’enregistrement, auprès de la DDTM : il est obligatoire dès 2,5 mètres, et le DAFN est devenu la taxe annuelle, due en général à partir de 7 mètres de coque.',
  sources: [
    {
      texte: 'Ministère de la Mer, « Acheter, vendre, enregistrer des navires de plaisance pour naviguer en mer », page mise à jour le 27 octobre 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/acheter-vendre-enregistrer-des-navires-de-plaisance-pour-naviguer-en-mer',
    },
    {
      texte: 'Ministère de la Mer, « La taxe annuelle sur les engins maritimes à usage personnel (TAEMUP) », page mise à jour le 2 décembre 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/la-taxe-annuelle-sur-les-engins-maritimes-usage-personnel-taemup',
    },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 2', ref: 'decret-2007-1167', fichier: 'article-2' },
    { texte: 'Division 240, article 240-1.02 (définition des engins de plage)', ref: 'division-240', fichier: 'article-240-1-02' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (pièces administratives à bord)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
  ],
  notions: ['securite-pieces-administratives'],
  questions: [
    {
      question: 'Quelle différence entre immatriculation, francisation et enregistrement ?',
      reponse:
        'Depuis le 1er janvier 2022, aucune : l’immatriculation et la francisation ont fusionné dans l’enregistrement. Le certificat d’enregistrement remplace la carte de circulation et l’acte de francisation, qui restent valables.',
    },
    {
      question: 'Faut-il immatriculer un bateau de moins de 7 mètres ?',
      reponse:
        'Oui, dès 2,5 mètres, ainsi que tout jet-ski. Le seuil de 7 mètres ne concerne que la taxe annuelle. Les engins de plage, par exemple un bateau à moteur de 4,5 kW au plus et de moins de 2,50 mètres, ne sont pas enregistrés.',
    },
    {
      question: 'Que devient le DAFN ?',
      reponse:
        'Le droit annuel de francisation et de navigation et le droit de passeport sont devenus, en 2022, la taxe annuelle sur les engins maritimes à usage personnel (TAEMUP). Elle se paie en ligne sur demarches-plaisance.gouv.fr.',
    },
    {
      question: 'À partir de quelle taille un bateau est-il taxé en 2027 ?',
      reponse:
        'À partir de 7 mètres de coque. Un bateau plus court n’est taxé qu’à partir de 120 kW de puissance, et un jet-ski à partir de 90 kW. La taxe n’est perçue qu’à partir de 76 €.',
    },
    {
      question: 'Combien de temps pour déclarer la vente ou l’achat d’un bateau ?',
      reponse:
        'Un mois à compter de la vente. Sans déclaration de l’acheteur, le vendeur reste propriétaire aux yeux de l’administration et redevable de la taxe annuelle. Un manquement coûte jusqu’à 1 500 € d’amende administrative.',
    },
    {
      question: 'L’enregistrement dispense-t-il du permis bateau ?',
      reponse:
        'Non, ce sont deux obligations distinctes. Le permis est exigé au-delà de 4,5 kilowatts de puissance motrice, l’enregistrement dès 2,5 mètres de longueur, voilier compris.',
    },
  ],
} satisfies ArticleGuide;
