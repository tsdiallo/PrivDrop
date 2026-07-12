import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminLogin, adminLogout, isDefaultPassword } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  let payload: { email?: string; password?: string } = {};
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    /* corps invalide → refus */
  }

  const session = await adminLogin(payload.email ?? "", payload.password ?? "");
  if (!session) {
    return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  const response = NextResponse.json({
    ok: true,
    role: session.role,
    defaultPassword: await isDefaultPassword(),
  });
  response.cookies.set(ADMIN_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (token) await adminLogout(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE);
  return response;
}
