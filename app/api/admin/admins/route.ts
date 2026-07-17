import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/users-server";

// Gestion de l'équipe d'administration — réservée au rôle owner.

const createSchema = z.object({
  email: z.string().trim().email("E-mail invalide"),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(8, "Mot de passe : 8 caractères minimum"),
  role: z.enum(["owner", "manager", "support"]),
});

const updateSchema = z
  .object({
    id: z.string().min(1),
    role: z.enum(["owner", "manager", "support"]).optional(),
    active: z.boolean().optional(),
    password: z.string().min(8).optional(),
  })
  .refine(
    (value) =>
      value.role !== undefined || value.active !== undefined || value.password !== undefined,
    { message: "Aucune modification demandée" },
  );

async function requireOwner(request: NextRequest): Promise<NextResponse | null> {
  const session = await getAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (session.role !== "owner") {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  return null;
}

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
  const denied = await requireOwner(request);
  if (denied) return denied;
  return NextResponse.json({ admins: await list() });
}

export async function POST(request: NextRequest) {
  const denied = await requireOwner(request);
  if (denied) return denied;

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

  const email = parsed.data.email.toLowerCase();
  try {
    await db.adminUser.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Cet e-mail a déjà un compte admin" }, { status: 409 });
    }
    console.error("admin account creation:", error);
    return NextResponse.json({ error: "Création du compte impossible" }, { status: 500 });
  }

  await logAudit({
    action: "create",
    entity: "settings",
    entityId: email,
    summary: `Compte admin créé : ${parsed.data.name} (${parsed.data.role})`,
  });
  return NextResponse.json({ admins: await list() }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const denied = await requireOwner(request);
  if (denied) return denied;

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

  const removesActiveOwner =
    existing.active &&
    existing.role === "owner" &&
    ((fields.role !== undefined && fields.role !== "owner") || fields.active === false);
  if (removesActiveOwner) {
    const activeOwners = await db.adminUser.count({ where: { role: "owner", active: true } });
    if (activeOwners <= 1) {
      return NextResponse.json(
        { error: "Impossible de désactiver ou rétrograder le dernier owner actif" },
        { status: 409 },
      );
    }
  }

  await db.$transaction(async (tx) => {
    await tx.adminUser.update({
      where: { id },
      data: { ...fields, ...(password ? { passwordHash: hashPassword(password) } : {}) },
    });
    if (password || fields.active === false) {
      await tx.adminSession.deleteMany({ where: { adminId: id } });
    }
  });

  await logAudit({
    action: "update",
    entity: "settings",
    entityId: existing.email,
    summary: `Compte admin modifié : ${existing.name}${fields.role ? ` → ${fields.role}` : ""}${fields.active === false ? " (désactivé)" : ""}${password ? " (mot de passe renouvelé)" : ""}`,
  });
  return NextResponse.json({ admins: await list() });
}
