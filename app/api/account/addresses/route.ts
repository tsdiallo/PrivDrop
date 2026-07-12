import { NextRequest, NextResponse } from "next/server";
import {
  addAddress,
  deleteAddress,
  getSessionUser,
  updateAddress,
  type Address,
} from "@/lib/users-server";

// Carnet d'adresses : création, modification, suppression, adresse par défaut.

type AddressInput = Omit<Address, "id">;

function validate(input: Partial<AddressInput>): string | null {
  for (const field of ["label", "name", "address", "city", "country", "phone"] as const) {
    if (!input[field]?.trim()) return `Champ manquant : ${field}`;
  }
  return null;
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let payload: Partial<AddressInput>;
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const invalid = validate(payload);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const publicUser = await addAddress(user.id, {
    label: payload.label!.trim(),
    name: payload.name!.trim(),
    address: payload.address!.trim(),
    city: payload.city!.trim(),
    country: payload.country!.trim(),
    phone: payload.phone!.trim(),
    isDefault: payload.isDefault === true,
  });
  return NextResponse.json({ user: publicUser }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let payload: Partial<Address> & { id?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  if (!payload.id) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }

  const { id, ...patch } = payload;
  const publicUser = await updateAddress(user.id, id, patch);
  if (!publicUser) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }
  return NextResponse.json({ user: publicUser });
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });

  const publicUser = await deleteAddress(user.id, id);
  if (!publicUser) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }
  return NextResponse.json({ user: publicUser });
}
