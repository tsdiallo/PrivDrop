import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  destroySession,
  findUserByEmail,
  getPublicUser,
  USER_COOKIE,
  verifyPassword,
} from "@/lib/users-server";

export async function POST(request: NextRequest) {
  let payload: { email?: string; password?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const user = await findUserByEmail(payload.email ?? "");
  if (!user || !verifyPassword(payload.password ?? "", user.passwordHash)) {
    return NextResponse.json({ error: "E-mail ou mot de passe incorrect" }, { status: 401 });
  }

  const token = await createSession(user.id);
  const response = NextResponse.json({ user: await getPublicUser(user.id) });
  response.cookies.set(USER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(USER_COOKIE)?.value;
  if (token) await destroySession(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(USER_COOKIE);
  return response;
}
