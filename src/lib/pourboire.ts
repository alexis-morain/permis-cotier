/**
 * Le pourboire de la Fiche, dans l'app : trois achats intégrés consommables,
 * sans contrepartie (rien ne se débloque). Le greffon `Pourboire`
 * (`ios/App/App/PourboirePlugin.swift`) dit ce qui est en vente et le prix ;
 * ce module ne garde que nos libellés. Un prix ne s'écrit jamais ici : il
 * vient de StoreKit (`displayPrice`), dans la devise de l'App Store de la
 * personne.
 */
export const IDS_POURBOIRE = [
  'fr.lepermiscotier.app.pourboire.petit',
  'fr.lepermiscotier.app.pourboire.moyen',
  'fr.lepermiscotier.app.pourboire.grand',
] as const;

const NOMS: Record<(typeof IDS_POURBOIRE)[number], string> = {
  [IDS_POURBOIRE[0]]: 'Un café',
  [IDS_POURBOIRE[1]]: 'Un déjeuner à quai',
  [IDS_POURBOIRE[2]]: 'Un plein de gasoil',
};

/** Ce que le greffon rend pour un produit. */
export interface ProduitPourboire {
  id: string;
  nom: string;
  prix: string;
}

/** `achete`, `annule` (la personne a refermé la feuille), `en-attente` (accord parental), `echec`. */
export type EtatAchat = 'achete' | 'annule' | 'en-attente' | 'echec';

/**
 * Ce que l'écran montre : nos trois produits, dans l'ordre de nos
 * identifiants, avec nos noms. Tout le reste (produit inconnu, prix vide,
 * réponse qui n'est pas une liste) est écarté : la liste vide cache le bloc.
 */
export function produitsAffichables(brut: unknown): ProduitPourboire[] {
  if (!Array.isArray(brut)) return [];
  const rendus: ProduitPourboire[] = [];
  for (const id of IDS_POURBOIRE) {
    const trouve = brut.find((p) => p && typeof p === 'object' && (p as { id?: unknown }).id === id) as
      | { prix?: unknown }
      | undefined;
    if (trouve && typeof trouve.prix === 'string' && trouve.prix.trim() !== '') {
      rendus.push({ id, nom: NOMS[id], prix: trouve.prix });
    }
  }
  return rendus;
}
