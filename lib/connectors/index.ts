// Connecteurs fournisseurs : pré-remplissage de l'import depuis les API
// officielles, avec les clés collées dans Back office → Intégrations API.
//
// État des lieux honnête :
//  - CJdropshipping expose une API développeur publique (clé API) → connecteur
//    complet ci-dessous.
//  - DSers et Importify sont des applications Shopify/WooCommerce sans API
//    publique tierce : leur équivalent ici est l'API Dropshipping officielle
//    AliExpress (open.aliexpress.com), qui exige une app développeur approuvée
//    et un jeton OAuth marchand — le connecteur renvoie la marche à suivre
//    tant que ces prérequis ne sont pas remplis.

import { fetchCjProduct } from "./cj";

export interface SupplierProductPrefill {
  title: string;
  description: string;
  costEur: number | null;
  supplierSku: string;
  images: string[];
  variants: string[];
  /** Mémo affiché à l'admin (devise d'origine, conversion appliquée…). */
  note: string;
}

export type FetchResult =
  | { ok: true; source: string; prefill: SupplierProductPrefill }
  | { ok: false; source: string; reason: string };

export async function fetchSupplierProduct(url: string): Promise<FetchResult> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return { ok: false, source: "inconnu", reason: "URL invalide" };
  }

  if (host.includes("cjdropshipping")) {
    return fetchCjProduct(url);
  }
  if (host.includes("aliexpress")) {
    return {
      ok: false,
      source: "AliExpress",
      reason:
        "L'API Dropshipping officielle AliExpress (celle qu'utilise DSers) exige une app développeur approuvée sur open.aliexpress.com et une autorisation OAuth du compte marchand. Colle App key / App secret dans Intégrations API puis demande l'activation du connecteur — en attendant, saisis les champs manuellement.",
    };
  }
  if (host.includes("alibaba")) {
    return {
      ok: false,
      source: "Alibaba",
      reason:
        "Alibaba.com n'expose pas d'API produit publique pour le dropshipping — saisis les champs manuellement depuis la page fournisseur.",
    };
  }
  return {
    ok: false,
    source: host,
    reason: "Aucun connecteur pour cette source — saisis les champs manuellement.",
  };
}
