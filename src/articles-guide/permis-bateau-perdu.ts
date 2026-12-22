import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `permis-bateau-perdu.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'permis-bateau-perdu',
  publieLe: '2027-06-07',
  verifieLe: '2026-12-22',
  titre: 'Permis bateau perdu ou volé : le duplicata',
  court: 'Permis bateau perdu ou volé',
  question: 'Que faire si son permis bateau est perdu ou volé ?',
  reponse:
    'Demander un duplicata, en ligne sur demarches-plaisance.gouv.fr ou avec le formulaire Cerfa 14679 adressé au service plaisance de son lieu de résidence, avec le droit de délivrance de 78 € (notice du formulaire).',
  sources: [
    { texte: 'Arrêté du 28 septembre 2007, article 23', ref: 'arrete-2007-09-28', fichier: 'article-23' },
    { texte: 'Décret n° 2007-1167 du 2 août 2007, article 4', ref: 'decret-2007-1167', fichier: 'article-4' },
    {
      texte: 'Ministère de la Mer, « Le permis plaisance », page mise à jour le 17 avril 2026',
      ref: 'mer-gouv',
      url: 'https://www.mer.gouv.fr/le-permis-plaisance-permis-de-conduire-les-bateaux-de-plaisance-moteur',
    },
    {
      texte: 'Service-Public, « Demande de duplicata d’un permis bateau de plaisance à moteur » (Cerfa 14679*02)',
      ref: 'service-public',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R21200',
    },
    {
      texte: 'Notice de la demande de duplicata d’un titre de conduite des bateaux de plaisance à moteur (Cerfa 14679)',
      ref: 'notice-cerfa-14679',
      url: 'https://www.formulaires.service-public.gouv.fr/gf/getNotice.do?cerfaFormulaire=14679&cerfaNotice=51637',
    },
  ],
  notions: ['titre-conditions', 'titre-obligation'],
  questions: [
    {
      question: 'Comment obtenir un duplicata de permis bateau ?',
      reponse:
        'Par la demande en ligne sur demarches-plaisance.gouv.fr, ouverte depuis mai 2021, ou avec le formulaire Cerfa 14679 envoyé au service plaisance de son domicile. Le ministère de la Mer vise la perte, le vol et la détérioration trop importante.',
    },
    {
      question: 'Combien coûte un duplicata de permis bateau ?',
      reponse:
        'La notice du formulaire demande un timbre fiscal électronique de 78 €, qui correspond au droit de délivrance. Il s’achète en ligne ou chez un buraliste.',
    },
    {
      question: 'Que fournir si le permis a été volé ?',
      reponse:
        'Une déclaration officielle de vol établie au commissariat ou à la gendarmerie, avec la demande signée, le timbre de 78 €, une copie de la pièce d’identité et une photographie récente.',
    },
    {
      question: 'Où envoyer la demande quand on habite à l’étranger ?',
      reponse:
        'Pour un permis en eaux maritimes, à la DDTM de Seine-Maritime, délégation à la mer et au littoral de Rouen. Pour un permis en eaux intérieures, à la DDT du Nord. Le dossier comprend alors une enveloppe à son adresse.',
    },
    {
      question: 'Faut-il repasser l’examen quand on a perdu son permis ?',
      reponse:
        'Non. Le formulaire sert à obtenir un duplicata d’un titre déjà délivré. Le dossier décrit par la notice ne comporte ni inscription ni épreuve.',
    },
  ],
} satisfies ArticleGuide;
