import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { getCmsContent, saveCmsContent } from "@/lib/cms";

const schema = z.object({
  marquee: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
  hero: z.object({
    kicker: z.string().trim().max(80),
    title1: z.string().trim().min(1).max(80),
    title2: z.string().trim().max(80),
    subtitle: z.string().trim().max(400),
  }),
  faq: z
    .array(
      z.object({
        q: z.string().trim().min(3).max(200),
        a: z.string().trim().min(3).max(1000),
      }),
    )
    .min(1)
    .max(30),
});

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.json({ content: await getCmsContent() });
}

export async function PUT(request: NextRequest) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Contenu invalide" },
      { status: 400 },
    );
  }
  await saveCmsContent(parsed.data);
  await logAudit({
    action: "settings",
    entity: "settings",
    entityId: "cms",
    summary: "Contenu boutique mis à jour (hero, marquee, FAQ)",
  });
  return NextResponse.json({ content: await getCmsContent() });
}
