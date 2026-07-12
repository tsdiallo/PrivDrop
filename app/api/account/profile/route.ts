import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  hashPassword,
  toPublicUser,
  updateUser,
  verifyPassword,
} from "@/lib/users-server";

// Mise à jour du profil : nom, et/ou changement de mot de passe (l'ancien
// mot de passe est exigé pour le remplacer).

export async function PATCH(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let payload: { name?: string; currentPassword?: string; newPassword?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const name = payload.name?.trim();
  if (name !== undefined && name.length < 2) {
    return NextResponse.json({ error: "Nom trop court" }, { status: 400 });
  }

  let newHash: string | undefined;
  if (payload.newPassword) {
    if (payload.newPassword.length < 8) {
      return NextResponse.json(
        { error: "Le nouveau mot de passe doit faire au moins 8 caractères" },
        { status: 400 },
      );
    }
    if (!verifyPassword(payload.currentPassword ?? "", user.passwordHash)) {
      return NextResponse.json({ error: "Mot de passe actuel incorrect" }, { status: 403 });
    }
    newHash = hashPassword(payload.newPassword);
  }

  const updated = await updateUser(user.id, (u) => {
    if (name) u.name = name;
    if (newHash) u.passwordHash = newHash;
  });
  return NextResponse.json({ user: toPublicUser(updated!) });
}
