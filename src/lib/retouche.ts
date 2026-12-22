/**
 * Retoucher l'onglet déjà ouvert le ramène à sa racine (`EcranWeb.revenirAuDepart`).
 * Quand la page n'a pas d'historique à défaire (un verdict d'examen est un état
 * de la page, pas une entrée d'historique), la coquille l'annonce par cet
 * événement et c'est la page qui revient à sa racine.
 */
export const EVENEMENT_RETOUCHE = 'app:retouche';
