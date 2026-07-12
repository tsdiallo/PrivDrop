import { NextResponse } from "next/server";
import { getShopConfig } from "@/lib/shop-config";

// Paramètres publics de la boutique (frais de port, seuil livraison offerte,
// délais affichés) — consommés par le panier et le checkout côté client.

export async function GET() {
  return NextResponse.json({ config: await getShopConfig() });
}
