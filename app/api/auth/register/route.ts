import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  createUser,
  findUserByEmail,
  getPublicUser,
  USER_COOKIE,
} from "@/lib/users-server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let payload: { email?: string; password?: string; name?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";
  const name = payload.name?.trim() ?? "";

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Adresse e-mail invalide" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Le mot de passe doit faire au moins 8 caractères" },
      { status: 400 },
    );
  }
  if (name.length < 2) {
    return NextResponse.json({ error: "Indique ton nom" }, { status: 400 });
  }
  if (await findUserByEmail(email)) {
    return NextResponse.json(
      { error: "Un compte existe déjà avec cet e-mail — connecte-toi" },
      { status: 409 },
    );
  }

  const user = await createUser({ email, password, name });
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
