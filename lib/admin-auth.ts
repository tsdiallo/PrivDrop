// Authentification minimaliste du back office : mot de passe unique +
// cookie de session httpOnly dérivé du mot de passe (le changer révoque
// toutes les sessions). Suffisant pour un back office mono-opérateur en
// MVP ; passer à de vraies sessions serveur avec l'arrivée d'une base.

import { createHash, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { getSecret } from "./settings";

export const ADMIN_COOKIE = "privdrop-admin";
export const DEFAULT_PASSWORD = "privdrop";

async function currentPassword(): Promise<string> {
  return (await getSecret("ADMIN_PASSWORD")) || DEFAULT_PASSWORD;
}

export async function isDefaultPassword(): Promise<boolean> {
  return (await currentPassword()) === DEFAULT_PASSWORD;
}

function tokenFor(password: string): string {
  return createHash("sha256").update(`privdrop-admin-v1:${password}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function checkPassword(password: string): Promise<string | null> {
  return safeEqual(password, await currentPassword()) ? tokenFor(password) : null;
}

export async function isAuthenticated(request: NextRequest): Promise<boolean> {
  const cookie = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!cookie) return false;
  return safeEqual(cookie, tokenFor(await currentPassword()));
}
