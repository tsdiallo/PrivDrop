// Règles de livraison partagées entre le client (panier, page commande)
// et le serveur (validation du montant au checkout).

export const FREE_SHIPPING_THRESHOLD_EUR = 80;
export const SHIPPING_EUR = 6.9;

export function shippingFor(subtotalEur: number): number {
  return subtotalEur >= FREE_SHIPPING_THRESHOLD_EUR ? 0 : SHIPPING_EUR;
}
