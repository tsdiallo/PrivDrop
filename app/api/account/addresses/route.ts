import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, toPublicUser, updateUser, type Address } from "@/lib/users-server";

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

  const updated = await updateUser(user.id, (u) => {
    const address: Address = {
      id: randomUUID(),
      label: payload.label!.trim(),
      name: payload.name!.trim(),
      address: payload.address!.trim(),
      city: payload.city!.trim(),
      country: payload.country!.trim(),
      phone: payload.phone!.trim(),
      isDefault: payload.isDefault === true || u.addresses.length === 0,
    };
    if (address.isDefault) u.addresses.forEach((a) => (a.isDefault = false));
    u.addresses.push(address);
  });
  return NextResponse.json({ user: toPublicUser(updated!) }, { status: 201 });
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
  if (!payload.id || !user.addresses.some((a) => a.id === payload.id)) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }

  const updated = await updateUser(user.id, (u) => {
    const target = u.addresses.find((a) => a.id === payload.id)!;
    for (const field of ["label", "name", "address", "city", "country", "phone"] as const) {
      const value = payload[field]?.trim();
      if (value) target[field] = value;
    }
    if (payload.isDefault === true) {
      u.addresses.forEach((a) => (a.isDefault = a.id === payload.id));
    }
  });
  return NextResponse.json({ user: toPublicUser(updated!) });
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !user.addresses.some((a) => a.id === id)) {
    return NextResponse.json({ error: "Adresse introuvable" }, { status: 404 });
  }

  const updated = await updateUser(user.id, (u) => {
    const wasDefault = u.addresses.find((a) => a.id === id)?.isDefault;
    u.addresses = u.addresses.filter((a) => a.id !== id);
    if (wasDefault && u.addresses[0]) u.addresses[0].isDefault = true;
  });
  return NextResponse.json({ user: toPublicUser(updated!) });
}
