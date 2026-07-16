import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE, adminLogin, adminLogout, isDefaultPassword } from "@/lib/admin-auth";
import {
  clearLoginFailures,
  getLoginRateLimit,
  loginRateLimitKeys,
  recordLoginFailure,
} from "@/lib/rate-limit";

const schema = z
  .object({
    email: z.string().trim().email().max(254).optional().or(z.literal("")),
    password: z.string().min(1).max(200),
  })
  .strict();

function limited(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Trop de tentatives. Réessaie plus tard." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  const identity = parsed.success ? parsed.data.email || "legacy" : "invalid";
  const keys = loginRateLimitKeys("admin", request, identity);
  const current = await getLoginRateLimit(keys);
  if (!current.allowed) return limited(current.retryAfterSeconds);

  if (!parsed.success) {
    const failure = await recordLoginFailure(keys);
    return failure.blocked
      ? limited(failure.retryAfterSeconds)
      : NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  const session = await adminLogin(parsed.data.email ?? "", parsed.data.password);
  if (!session) {
    const failure = await recordLoginFailure(keys);
    return failure.blocked
      ? limited(failure.retryAfterSeconds)
      : NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  await clearLoginFailures(keys);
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
