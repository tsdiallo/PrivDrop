import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { centsToEur, eurToCents } from "@/lib/money";

const couponSchema = z.object({
  id: z.string().optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,30}$/, "Code : 3-30 caractères A-Z, 0-9, tirets"),
  type: z.enum(["percent", "fixed"]),
  value: z.number().positive("Valeur requise").max(90, "Maximum 90 (% ou €)"),
  minSubtotalEur: z.number().min(0).default(0),
  startsAt: z.string().nullable().default(null),
  endsAt: z.string().nullable().default(null),
  maxUses: z.number().int().positive().nullable().default(null),
  active: z.boolean().default(true),
});

async function listCoupons() {
  const rows = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map((coupon) => ({
    ...coupon,
    value: coupon.type === "percent" ? coupon.value : centsToEur(coupon.value),
    minSubtotalEur: centsToEur(coupon.minSubtotalCents),
  }));
}

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.json({ coupons: await listCoupons() });
}

async function upsert(request: NextRequest, isUpdate: boolean) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }

  const { id, startsAt, endsAt, minSubtotalEur, value, ...fields } = parsed.data;
  const storedValue = fields.type === "percent" ? Math.round(value) : eurToCents(value);
  const data = {
    ...fields,
    value: storedValue,
    minSubtotalCents: eurToCents(minSubtotalEur),
    startsAt: startsAt ? new Date(startsAt) : null,
    endsAt: endsAt ? new Date(endsAt) : null,
  };

  try {
    if (isUpdate) {
      if (!id) return NextResponse.json({ error: "Identifiant manquant" }, { status: 400 });
      await db.coupon.update({ where: { id }, data });
    } else {
      await db.coupon.create({ data });
    }
  } catch {
    return NextResponse.json(
      { error: "Ce code existe déjà ou le coupon est introuvable" },
      { status: 409 },
    );
  }
  await logAudit({
    action: isUpdate ? "update" : "create",
    entity: "settings",
    entityId: data.code,
    summary: `Coupon ${data.code} ${isUpdate ? "modifié" : "créé"} (${fields.type === "percent" ? `-${Math.round(value)} %` : `-${value.toFixed(2)} €`}${data.active ? "" : ", inactif"})`,
    after: { ...data, value, minSubtotalEur },
  });
  return NextResponse.json({ coupons: await listCoupons() }, { status: isUpdate ? 200 : 201 });
}

export async function POST(request: NextRequest) {
  return upsert(request, false);
}

export async function PUT(request: NextRequest) {
  return upsert(request, true);
}
