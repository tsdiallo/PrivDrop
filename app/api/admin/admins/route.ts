import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasRole } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/users-server";

// Gestion de l'équipe d'administration — réservée au rôle owner.

const createSchema = z.object({
  email: z.string().email("E-mail invalide"),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(8, "Mot de passe : 8 caractères minimum"),
  role: z.enum(["owner", "manager", "support"]),
});

const updateSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["owner", "manager", "support"]).optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).optional(),
});

async function list() {
  const rows = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return rows.map((a) => ({
    id: a.id,
    email: a.email,
    name: a.name,
    role: a.role,
    active: a.active,
    createdAt: a.createdAt.toISOString(),
  }));
}

export async function GET(request: NextRequest) {
  if (!(await hasRole(request, "owner"))) {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  return NextResponse.json({ admins: await list() });
}

export async function POST(request: NextRequest) {
  if (!(await hasRole(request, "owner"))) {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  try {
    await db.adminUser.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
      },
    });
  } catch {
    return NextResponse.json({ error: "Cet e-mail a déjà un compte admin" }, { status: 409 });
  }
  await logAudit({
    action: "create",
    entity: "settings",
    entityId: parsed.data.email,
    summary: `Compte admin créé : ${parsed.data.name} (${parsed.data.role})`,
  });
  return NextResponse.json({ admins: await list() }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!(await hasRole(request, "owner"))) {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  const { id, password, ...fields } = parsed.data;
  const existing = await db.adminUser.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
  await db.adminUser.update({
    where: { id },
    data: { ...fields, ...(password ? { passwordHash: hashPassword(password) } : {}) },
  });
  await logAudit({
    action: "update",
    entity: "settings",
    entityId: existing.email,
    summary: `Compte admin modifié : ${existing.name}${fields.role ? ` → ${fields.role}` : ""}${fields.active === false ? " (désactivé)" : ""}`,
  });
  return NextResponse.json({ admins: await list() });
}
