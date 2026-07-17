import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addAddress,
  deleteAddress,
  getSessionUser,
  updateAddress,
} from "@/lib/users-server";

// Carnet d'adresses : création, modification, suppression, adresse par défaut.

const fieldsSchema = z.object({
  label: z.string().trim().min(1, "Libellé requis").max(50),
  name: z.string().trim().min(2, "Nom requis").max(120),
  address: z.string().trim().min(5, "Adresse requise").max(300),
  city: z.string().trim().min(2, "Ville requise").max(120),
  country: z.string().trim().min(2, "Pays requis").max(120),
  phone: z.string().trim().min(5, "Téléphone requis").max(40),
  isDefault: z.boolean().optional(),
});

const createSchema = fieldsSchema.strict();
const updateSchema = fieldsSchema
  .partial()
  .extend({ id: z.string().trim().min(1) })
  .strict()
  .refine(
    (value) =>
      Object.entries(value).some(([key, field]) => key !== "id" && field !== undefined),
    { message: "Aucune modification demandée" },
  );

function validationError(error: z.ZodError): NextResponse {
  return NextResponse.json(
    { error: error.issues[0]?.message ?? "Adresse invalide" },
    { status: 400 },
  );
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const publicUser = await addAddress(user.id, {
    ...parsed.data,
    isDefault: parsed.data.isDefault === true,
  });
  return NextResponse.json({ user: publicUser }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const { id, ...patch } = parsed.data;
  const publicUser = await updateAddress(user.id, id, patch);
  if (!publicUser) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }
  return NextResponse.json({ user: publicUser });
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });

  const publicUser = await deleteAddress(user.id, id);
  if (!publicUser) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }
  return NextResponse.json({ user: publicUser });
}
