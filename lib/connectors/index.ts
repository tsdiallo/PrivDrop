// Connecteurs fournisseurs : pré-remplissage de l'import depuis les API
// officielles, avec les clés collées dans Back office → Intégrations API.
//
// État des lieux honnête :
//  - CJdropshipping expose une API développeur publique (clé API) → connecteur
//    complet ci-dessous.
//  - DSers et Importify sont des applications Shopify/WooCommerce sans API
//    publique tierce : leur équivalent ici est l'API Dropshipping officielle
//    AliExpress, qui exige une app développeur approuvée et un OAuth marchand.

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

function belongsToDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export async function fetchSupplierProduct(url: string): Promise<FetchResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, source: "inconnu", reason: "URL invalide" };
  }

  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return {
      ok: false,
      source: parsed.hostname || "inconnu",
      reason: "L'URL fournisseur doit utiliser HTTPS et ne contenir aucun identifiant",
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (belongsToDomain(host, "cjdropshipping.com")) {
    return fetchCjProduct(parsed.toString());
  }
  if (belongsToDomain(host, "aliexpress.com")) {
    return {
      ok: false,
      source: "AliExpress",
      reason:
        "L'API Dropshipping officielle AliExpress (celle qu'utilise DSers) exige une app développeur approuvée sur open.aliexpress.com et une autorisation OAuth du compte marchand. Colle App key / App secret dans Intégrations API puis demande l'activation du connecteur — en attendant, saisis les champs manuellement.",
    };
  }
  if (belongsToDomain(host, "alibaba.com")) {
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
