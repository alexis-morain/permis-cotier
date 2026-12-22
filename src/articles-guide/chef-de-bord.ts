import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `chef-de-bord.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'chef-de-bord',
  publieLe: '2027-06-28',
  verifieLe: '2026-12-22',
  titre: 'Chef de bord : ce que la réglementation lui impose',
  court: 'Le chef de bord',
  question: 'Qu’est-ce qu’un chef de bord, et que lui impose la réglementation ?',
  reponse:
    'Le chef de bord est le membre d’équipage responsable de la conduite du navire, du respect des règlements et de la sécurité des personnes embarquées ; la division 240 lui fait vérifier l’adéquation de sa navigation, les équipements de sécurité et leur mise en œuvre.',
  sources: [
    { texte: 'Division 240, article 240-1.02 (définitions : chef de bord)', ref: 'division-240', fichier: 'article-240-1-02' },
    { texte: 'Division 240, article 240-1.03 (exercice de la fonction de chef de bord)', ref: 'division-240', fichier: 'article-240-1-03' },
    { texte: 'Division 240, article 240-1.04 (groupe de navires)', ref: 'division-240', fichier: 'article-240-1-04' },
    { texte: 'Division 240, article 240-2.01 (dispositions générales)', ref: 'division-240', fichier: 'article-240-2-01' },
    { texte: 'Division 240, article 240-2.20 (installations radioélectriques)', ref: 'division-240', fichier: 'article-240-2-20' },
    { texte: 'Division 240, annexe 240-A.2 (registre de vérification spéciale)', ref: 'division-240', fichier: 'article-annexe-240-a-2' },
    { texte: 'Division 240, annexe 240-A.6 (déclaration préalable à la location ou au prêt)', ref: 'division-240', fichier: 'article-annexe-240-a-6' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
    { texte: 'Arrêté du 28 septembre 2007, annexe I (objectif n° 6 de la formation pratique)', ref: 'arrete-2007-09-28', fichier: 'article-annexe-i' },
    {
      texte: 'Ministère de la Mer, « Guide des loisirs nautiques en mer », édition 2026',
      ref: 'mer-gouv-guide-loisirs',
      url: 'https://mer.gouv.fr/sites/default/files/2021-02/13058_Guide-loisirs-nautiques-en-MER_web_planches.pdf',
    },
    {
      texte: 'Ministère de la Mer, « Comment alerter les secours en mer ? », page mise à jour le 2 juillet 2025',
      ref: 'mer-gouv-alerter',
      url: 'https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer',
    },
  ],
  notions: ['responsabilite-chef-de-bord', 'conduite-detresse'],
  questions: [
    {
      question: 'Qui est le chef de bord ?',
      reponse:
        'Le membre d’équipage responsable de la conduite du navire, de la tenue du journal de bord lorsqu’il est exigé, du respect des règlements et de la sécurité des personnes embarquées, d’après l’article 240-1.02 de la division 240.',
    },
    {
      question: 'Que doit vérifier le chef de bord ?',
      reponse:
        'L’adéquation de sa navigation avec son navire, la présence, le bon état et la validité des équipements de sécurité embarqués, leur adaptation aux personnes à bord, et leur mise en œuvre quand les circonstances l’exigent (article 240-1.03).',
    },
    {
      question: 'Le chef de bord doit-il informer l’équipage ?',
      reponse:
        'Le ministère de la Mer le demande : informer l’équipage des risques majeurs et des réflexes à avoir en cas de voie d’eau, d’incendie et d’homme à la mer, et s’assurer qu’il sait faire un appel simple à la VHF.',
    },
    {
      question: 'Qui est chef de bord sur un bateau loué ?',
      reponse:
        'La déclaration préalable de l’annexe 240-A.6 engage le locataire à respecter la réglementation relative aux obligations du chef de bord, à l’emport du matériel et à l’obtention du titre de conduite.',
    },
    {
      question: 'Un seul chef de bord peut-il suivre plusieurs navires ?',
      reponse:
        'Seulement dans le cadre de l’article 240-1.04 : activités d’enseignement d’un organisme d’État ou d’une structure fédérale agréée, voiliers ou embarcations à énergie humaine de moins de 250 kg, et un encadrant qualifié tout proche.',
    },
  ],
} satisfies ArticleGuide;
