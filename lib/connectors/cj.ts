// Connecteur CJdropshipping (https://developers.cjdropshipping.com).
//
// Authentification : e-mail du compte CJ + clé API (générée dans My CJ →
// Authorization → API) → jeton d'accès, mis en cache le temps de sa validité.
// Le produit est identifié par le `pid` présent dans l'URL de la fiche
// (…-p-<pid>.html) ou dans le paramètre `pid`.

import { createHash } from "crypto";
import { getSecret } from "../settings";
import type { FetchResult, SupplierProductPrefill } from "./index";

const API_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
const USD_TO_EUR = 0.92; // taux indicatif, affiché à l'admin dans la note
const REQUEST_TIMEOUT_MS = 10_000;

let cachedToken: { token: string; expiresAt: number; identity: string } | null = null;

function credentialIdentity(email: string, apiKey: string): string {
  return createHash("sha256").update(`${email}\0${apiKey}`).digest("hex");
}

async function getAccessToken(email: string, apiKey: string): Promise<string> {
  const identity = credentialIdentity(email, apiKey);
  if (
    cachedToken &&
    cachedToken.identity === identity &&
    cachedToken.expiresAt > Date.now()
  ) {
    return cachedToken.token;
  }

  const response = await fetch(`${API_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: apiKey }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = (await response.json()) as {
    result?: boolean;
    message?: string;
    data?: { accessToken?: string };
  };
  if (!response.ok || !payload.result || !payload.data?.accessToken) {
    throw new Error(`Authentification CJ refusée : ${payload.message ?? response.status}`);
  }

  // CJ annonce 15 jours de validité ; on garde 1 h par prudence et on lie le
  // cache au couple e-mail/clé pour qu'un changement de compte soit immédiat.
  cachedToken = {
    token: payload.data.accessToken,
    expiresAt: Date.now() + 60 * 60 * 1000,
    identity,
  };
  return cachedToken.token;
}

function extractPid(url: string): string | null {
  // https://cjdropshipping.com/product/nom-du-produit-p-1234567890.html
  const match = url.match(/-p-([A-Za-z0-9-]{1,128}?)\.html(?:$|[?#])/);
  if (match) return match[1];
  try {
    const pid = new URL(url).searchParams.get("pid")?.trim();
    if (pid && /^[A-Za-z0-9-]{1,128}$/.test(pid)) return pid;
  } catch {
    /* URL déjà validée en amont */
  }
  return null;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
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
  const [email, apiKey] = await Promise.all([
    getSecret("CJ_EMAIL"),
    getSecret("CJ_API_KEY"),
  ]);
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
    const response = await fetch(`${API_BASE}/product/query?pid=${encodeURIComponent(pid)}`, {
      headers: { "CJ-Access-Token": token },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const payload = (await response.json()) as {
      result?: boolean;
      message?: string;
      data?: CjProduct;
    };
    if (!response.ok || !payload.result || !payload.data) {
      return {
        ok: false,
        source,
        reason: `CJ n'a pas renvoyé ce produit : ${payload.message ?? response.status}`,
      };
    }

    const product = payload.data;
    const usd = Number(product.sellPrice);
    const rawImages = product.productImageSet ??
      (product.productImage ? [product.productImage] : []);
    const images = rawImages.filter(isHttpsUrl).slice(0, 12);
    const prefill: SupplierProductPrefill = {
      title: (product.productNameEn ?? "").trim().slice(0, 200),
      description: (product.description ?? "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 20_000),
      costEur: Number.isFinite(usd)
        ? Math.round(usd * USD_TO_EUR * 100) / 100
        : null,
      supplierSku: (product.productSku ?? pid).trim().slice(0, 200),
      images,
      variants: (product.variants ?? [])
        .map((variant) => variant.variantKey ?? variant.variantSku ?? "")
        .map((variant) => variant.trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 50),
      note: `Coût converti depuis ${Number.isFinite(usd) ? usd : "?"} USD (taux indicatif ${USD_TO_EUR}) — vérifie le coût réel avec le port CJ.`,
    };
    return { ok: true, source, prefill };
  } catch (error) {
    return {
      ok: false,
      source,
      reason: error instanceof Error ? error.message : "Appel CJ impossible",
    };
  }
}
