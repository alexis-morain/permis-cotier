import type { ArticleGuide } from '../lib/guide-types';

/**
 * La fiche de l'article : tout ce qui le décrit hors de son texte. Le corps est
 * dans `materiel-securite-cotier.astro`. Voir `docs/guide-articles.md`.
 */
export const article = {
  slug: 'materiel-securite-cotier',
  publieLe: '2027-05-03',
  verifieLe: '2026-12-22',
  titre: 'Division 240 : le matériel de sécurité jusqu’à 6 milles',
  court: 'Le matériel de sécurité',
  question: 'Quel matériel de sécurité est obligatoire jusqu’à 6 milles d’un abri ?',
  reponse:
    'Jusqu’à 2 milles d’un abri, le matériel « basique » suffit ; de 2 à moins de 6 milles, la division 240 y ajoute le matériel « côtier », dont un gilet de niveau 100 par personne, une bouée, trois feux rouges à main, un compas et les cartes.',
  sources: [
    { texte: 'Division 240, article 240-1.01 (champ d’application)', ref: 'division-240', fichier: 'article-240-1-01' },
    { texte: 'Division 240, article 240-1.02 (définitions, dont l’abri)', ref: 'division-240', fichier: 'article-240-1-02' },
    { texte: 'Division 240, article 240-1.03 (chef de bord)', ref: 'division-240', fichier: 'article-240-1-03' },
    { texte: 'Division 240, article 240-2.01 (dispositions générales et zones)', ref: 'division-240', fichier: 'article-240-2-01' },
    { texte: 'Division 240, article 240-2.03 (matériel basique)', ref: 'division-240', fichier: 'article-240-2-03' },
    { texte: 'Division 240, article 240-2.04 (matériel côtier)', ref: 'division-240', fichier: 'article-240-2-04' },
    { texte: 'Division 240, article 240-2.05 (matériel semi-hauturier)', ref: 'division-240', fichier: 'article-240-2-05' },
    { texte: 'Division 240, article 240-2.12 (véhicules nautiques à moteur)', ref: 'division-240', fichier: 'article-240-2-12' },
    { texte: 'Division 240, article 240-2.17 (bouée de sauvetage)', ref: 'division-240', fichier: 'article-240-2-17' },
    { texte: 'Division 240, article 240-3.03 (navires proposés à la location)', ref: 'division-240', fichier: 'article-240-3-03' },
    { texte: 'Arrêté du 28 septembre 2007, article 1er (programme de l’option côtière)', ref: 'arrete-2007-09-28', fichier: 'article-1' },
  ],
  notions: ['securite-armement-basique', 'securite-armement-cotier', 'securite-equipement-individuel'],
  questions: [
    {
      question: 'Quel matériel de sécurité est obligatoire à moins de 2 milles d’un abri ?',
      reponse:
        'Le matériel basique de l’article 240-2.03 : un équipement individuel de flottabilité de niveau 50 par personne, un dispositif lumineux, un extincteur, un moyen d’assèchement, un dispositif de remorquage, une ligne de mouillage et un moyen de connaître les marées.',
    },
    {
      question: 'Quel matériel s’ajoute entre 2 et 6 milles d’un abri ?',
      reponse:
        'Une bouée fer à cheval ou couronne, un gilet de niveau 100 par personne, trois feux rouges à main, un compas magnétique, les cartes marines officielles, le RIPAM et un document décrivant le balisage de la zone.',
    },
    {
      question: 'Le gilet de sauvetage est-il obligatoire à bord ?',
      reponse:
        'Oui, un équipement individuel de flottabilité par personne : niveau 50 au moins jusqu’à 2 milles, niveau 100 de 2 à 6 milles. Pour un navire, les articles 240-2.03 et 240-2.04 en imposent l’emport, accessible rapidement. Les enfants de 30 kg au plus ont un niveau 100 à toute distance.',
    },
    {
      question: 'Une VHF est-elle obligatoire jusqu’à 6 milles ?',
      reponse:
        'Pas dans la liste côtière. La VHF fixe apparaît dans le matériel semi-hauturier, de 6 à moins de 60 milles. Un navire proposé à la location doit en avoir une dès qu’il navigue à plus de 2 milles d’un abri.',
    },
    {
      question: 'Un voilier a-t-il le même matériel de sécurité qu’un bateau à moteur ?',
      reponse:
        'Oui, les articles 240-2.03 et 240-2.04 visent les navires de plaisance. Seules quelques dispenses existent : la ligne de mouillage n’est pas exigée d’un voilier de moins de 250 kg de déplacement lège.',
    },
    {
      question: 'Un jet-ski suit-il les mêmes règles ?',
      reponse:
        'Non. L’article 240-2.12 lui donne les siennes : conçu pour une seule personne, il reste à 2 milles d’un abri ; conçu pour plusieurs, à 6 milles. Le gilet se porte en permanence, avec un équipement néoprène d’au moins 2 mm.',
    },
  ],
} satisfies ArticleGuide;
