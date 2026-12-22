/**
 * Les quatre adresses pour soutenir le projet, dans l'ordre voulu : GitHub
 * Sponsors d'abord. Une seule liste, lue par la page `/soutenir` du site et par
 * la section « Soutenir le projet » de la Fiche, dans l'app (choix d'Alexis,
 * décembre 2026 : partout).
 */
export interface LienDeSoutien {
  nom: string;
  url: string;
  /** Sert de `data-mesure-lieu` : la mesure ne compte que sur le site. */
  cle: string;
  note: string | null;
}

export const LIENS_DE_SOUTIEN: readonly LienDeSoutien[] = [
  { nom: 'GitHub Sponsors', url: 'https://github.com/sponsors/alexis-morain', cle: 'github-sponsors', note: 'Mensuel ou ponctuel, sans frais.' },
  { nom: 'Ko-fi', url: 'https://ko-fi.com/alexismorain', cle: 'ko-fi', note: null },
  { nom: 'Buy Me a Coffee', url: 'https://buymeacoffee.com/alexismorain', cle: 'buymeacoffee', note: null },
  { nom: 'PayPal', url: 'https://paypal.me/alexmorain2612', cle: 'paypal', note: null },
];
