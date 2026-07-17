import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  createUser,
  getPublicUser,
  USER_COOKIE,
} from "@/lib/users-server";

const schema = z
  .object({
    email: z.string().trim().email("Adresse e-mail invalide").max(254),
    password: z
      .string()
      .min(8, "Le mot de passe doit faire au moins 8 caractères")
      .max(200),
    name: z.string().trim().min(2, "Indique ton nom").max(120),
  })
  .strict();

export async function POST(request: NextRequest) {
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

  let user;
  try {
    user = await createUser(parsed.data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cet e-mail — connecte-toi" },
        { status: 409 },
      );
    }
    console.error("registration:", error);
    return NextResponse.json({ error: "Création du compte impossible" }, { status: 500 });
  }

  const token = await createSession(user.id);
  const response = NextResponse.json({ user: await getPublicUser(user.id) }, { status: 201 });
  response.cookies.set(USER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
