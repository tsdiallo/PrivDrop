// Authentification du back office : comptes administrateurs individuels avec
// rôles, sessions en base (cookie httpOnly). Le mot de passe historique
// (ADMIN_PASSWORD / « privdrop ») reste accepté et ouvre une session owner —
// à remplacer par de vrais comptes dans Back office → Équipe.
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

async function legacyPassword(): Promise<string> {
  return (await getSecret("ADMIN_PASSWORD")) || DEFAULT_PASSWORD;
}

export async function isDefaultPassword(): Promise<boolean> {
  return (await legacyPassword()) === DEFAULT_PASSWORD;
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
    if (!admin || !admin.active || !verifyPassword(password, admin.passwordHash)) {
      return null;
    }
    adminId = admin.id;
    role = admin.role as AdminRole;
  } else {
    if (!safeEqual(password, await legacyPassword())) return null;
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
  return {
    role: (session.admin?.role ?? session.role) as AdminRole,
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
