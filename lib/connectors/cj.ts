// Connecteur CJdropshipping (https://developers.cjdropshipping.com).
//
// Authentification : e-mail du compte CJ + clé API (générée dans My CJ →
// Authorization → API) → jeton d'accès, mis en cache le temps de sa validité.
// Le produit est identifié par le `pid` présent dans l'URL de la fiche
// (…-p-<pid>.html) ou passé tel quel.

import { getSecret } from "../settings";
import type { FetchResult, SupplierProductPrefill } from "./index";

const API_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
const USD_TO_EUR = 0.92; // taux indicatif, affiché à l'admin dans la note

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(email: string, apiKey: string): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.token;
  const res = await fetch(`${API_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: apiKey }),
  });
  const payload = (await res.json()) as {
    result?: boolean;
    message?: string;
    data?: { accessToken?: string };
  };
  if (!res.ok || !payload.result || !payload.data?.accessToken) {
    throw new Error(`Authentification CJ refusée : ${payload.message ?? res.status}`);
  }
  // CJ annonce 15 jours de validité ; on garde 1 h par prudence.
  cachedToken = { token: payload.data.accessToken, expiresAt: Date.now() + 60 * 60 * 1000 };
  return cachedToken.token;
}

function extractPid(url: string): string | null {
  // https://cjdropshipping.com/product/nom-du-produit-p-1234567890.html
  const match = url.match(/-p-([A-Za-z0-9-]+?)\.html/);
  if (match) return match[1];
  // Certaines fiches utilisent ?pid=…
  try {
    const pid = new URL(url).searchParams.get("pid");
    if (pid) return pid;
  } catch {
    /* URL déjà validée en amont */
  }
  return null;
}

interface CjVariant {
  variantSku?: string;
  variantKey?: string;
  variantSellPrice?: number;
}

interface CjProduct {
  productNameEn?: string;
  productSku?: string;
  sellPrice?: number | string;
  description?: string;
  productImageSet?: string[];
  productImage?: string;
  variants?: CjVariant[];
}

export async function fetchCjProduct(url: string): Promise<FetchResult> {
  const source = "CJdropshipping";
  const [email, apiKey] = await Promise.all([getSecret("CJ_EMAIL"), getSecret("CJ_API_KEY")]);
  if (!email || !apiKey) {
    return {
      ok: false,
      source,
      reason:
        "Clés CJ manquantes : colle « CJdropshipping — E-mail du compte » et « CJdropshipping — API key » dans Intégrations API.",
    };
  }
  const pid = extractPid(url);
  if (!pid) {
    return {
      ok: false,
      source,
      reason: "Impossible d'extraire l'identifiant produit (pid) de cette URL CJ.",
    };
  }

  try {
    const token = await getAccessToken(email, apiKey);
    const res = await fetch(`${API_BASE}/product/query?pid=${encodeURIComponent(pid)}`, {
      headers: { "CJ-Access-Token": token },
    });
    const payload = (await res.json()) as {
      result?: boolean;
      message?: string;
      data?: CjProduct;
    };
    if (!res.ok || !payload.result || !payload.data) {
      return {
        ok: false,
        source,
        reason: `CJ n'a pas renvoyé ce produit : ${payload.message ?? res.status}`,
      };
    }

    const p = payload.data;
    const usd = Number(p.sellPrice);
    const images = (p.productImageSet ?? (p.productImage ? [p.productImage] : [])).slice(0, 12);
    const prefill: SupplierProductPrefill = {
      title: p.productNameEn ?? "",
      description: (p.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      costEur: Number.isFinite(usd) ? Math.round(usd * USD_TO_EUR * 100) / 100 : null,
      supplierSku: p.productSku ?? pid,
      images,
      variants: (p.variants ?? [])
        .map((v) => v.variantKey ?? v.variantSku ?? "")
        .filter(Boolean)
        .slice(0, 50),
      note: `Coût converti depuis ${Number.isFinite(usd) ? usd : "?"} USD (taux indicatif ${USD_TO_EUR}) — vérifie le coût réel avec le port CJ.`,
    };
    return { ok: true, source, prefill };
  } catch (err) {
    return {
      ok: false,
      source,
      reason: err instanceof Error ? err.message : "Appel CJ impossible",
    };
  }
}
