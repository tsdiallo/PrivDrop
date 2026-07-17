// Authentification du back office : comptes administrateurs individuels avec
// rôles, sessions en base (cookie httpOnly). Le mot de passe historique reste
// disponible en développement ; en production il doit être explicitement
// configuré et ne peut pas conserver la valeur de démonstration.
//
// Rôles : owner (tout, dont clés API et équipe) ; manager (catalogue,
// fournisseurs, import, promotions, contenu, paramètres) ; support
// (commandes, retours, clients, lecture seule ailleurs).

import { randomBytes, timingSafeEqual, createHash } from "crypto";
import type { NextRequest } from "next/server";
import { db } from "./db";
import { getSecret } from "./settings";
import { verifyPassword } from "./users-server";

export const ADMIN_COOKIE = "privdrop-admin";
export const DEFAULT_PASSWORD = "privdrop";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type AdminRole = "owner" | "manager" | "support";

const ROLE_RANK: Record<AdminRole, number> = { support: 0, manager: 1, owner: 2 };

export interface AdminSessionInfo {
  role: AdminRole;
  adminId: string | null;
  name: string;
}

function isAdminRole(value: string): value is AdminRole {
  return Object.hasOwn(ROLE_RANK, value);
}

/**
 * Le mot de passe de démonstration n'est jamais accepté en production.
 * Un compte AdminUser reste utilisable même si ADMIN_PASSWORD n'est pas défini.
 */
async function legacyPassword(): Promise<string | undefined> {
  const configured = await getSecret("ADMIN_PASSWORD");
  if (configured) {
    if (process.env.NODE_ENV === "production" && configured === DEFAULT_PASSWORD) {
      return undefined;
    }
    return configured;
  }
  return process.env.NODE_ENV === "production" ? undefined : DEFAULT_PASSWORD;
}

export async function isDefaultPassword(): Promise<boolean> {
  const configured = await getSecret("ADMIN_PASSWORD");
  return configured === DEFAULT_PASSWORD || (!configured && process.env.NODE_ENV !== "production");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Connexion : e-mail + mot de passe (compte), ou mot de passe seul (owner historique). */
export async function adminLogin(
  email: string,
  password: string,
): Promise<{ token: string; role: AdminRole } | null> {
  let adminId: string | null = null;
  let role: AdminRole;

  if (email.trim()) {
    const admin = await db.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (
      !admin ||
      !admin.active ||
      !isAdminRole(admin.role) ||
      !verifyPassword(password, admin.passwordHash)
    ) {
      return null;
    }
    adminId = admin.id;
    role = admin.role;
  } else {
    const legacy = await legacyPassword();
    if (!legacy || !safeEqual(password, legacy)) return null;
    role = "owner";
  }

  const token = randomBytes(32).toString("hex");
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.adminSession.create({
    data: { token, adminId, role, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return { token, role };
}

export async function adminLogout(token: string): Promise<void> {
  await db.adminSession.deleteMany({ where: { token } });
}

export async function getAdminSession(
  request: NextRequest,
): Promise<AdminSessionInfo | null> {
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({
    where: { token },
    include: { admin: true },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  if (session.admin && !session.admin.active) return null;

  const role = session.admin?.role ?? session.role;
  if (!isAdminRole(role)) return null;

  return {
    role,
    adminId: session.adminId,
    name: session.admin?.name ?? "Owner",
  };
}

/** Compat : les routes existantes vérifient simplement une session valide. */
export async function isAuthenticated(request: NextRequest): Promise<boolean> {
  return (await getAdminSession(request)) !== null;
}

/** Garde par rôle minimum (hiérarchie support < manager < owner). */
export async function hasRole(request: NextRequest, minimum: AdminRole): Promise<boolean> {
  const session = await getAdminSession(request);
  return session !== null && ROLE_RANK[session.role] >= ROLE_RANK[minimum];
}
