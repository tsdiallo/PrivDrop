import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  createSession,
  getSessionUser,
  hashPassword,
  updateProfile,
  USER_COOKIE,
  verifyPassword,
} from "@/lib/users-server";

// Mise à jour du profil : nom, et/ou changement de mot de passe (l'ancien
// mot de passe est exigé pour le remplacer).

const schema = z
  .object({
    name: z.string().trim().min(2, "Nom trop court").max(120).optional(),
    currentPassword: z.string().max(200).optional(),
    newPassword: z
      .string()
      .min(8, "Le nouveau mot de passe doit faire au moins 8 caractères")
      .max(200)
      .optional(),
  })
  .strict()
  .refine((value) => value.name !== undefined || value.newPassword !== undefined, {
    message: "Aucune modification demandée",
  })
  .refine((value) => value.newPassword === undefined || Boolean(value.currentPassword), {
    message: "Mot de passe actuel requis",
    path: ["currentPassword"],
  });

export async function PATCH(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }

  let newHash: string | undefined;
  if (parsed.data.newPassword !== undefined) {
    if (!verifyPassword(parsed.data.currentPassword ?? "", user.passwordHash)) {
      return NextResponse.json({ error: "Mot de passe actuel incorrect" }, { status: 403 });
    }
    newHash = hashPassword(parsed.data.newPassword);
  }

  const updated = await updateProfile(user.id, {
    ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
    ...(newHash ? { passwordHash: newHash } : {}),
  });
  const response = NextResponse.json({ user: updated });

  if (newHash) {
    // Un changement de mot de passe invalide tous les appareils, puis ouvre
    // une nouvelle session pour le navigateur courant.
    await db.session.deleteMany({ where: { userId: user.id } });
    const token = await createSession(user.id);
    response.cookies.set(USER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return response;
}
