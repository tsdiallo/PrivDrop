import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, checkPassword, isDefaultPassword } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  let password = "";
  try {
    password = ((await request.json()) as { password?: string }).password ?? "";
  } catch {
    /* corps invalide → mot de passe vide → refus */
  }

  const token = await checkPassword(password);
  if (!token) {
    return NextResponse.json({ error: "Mot de passe incorrect" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, defaultPassword: await isDefaultPassword() });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE);
  return response;
}
