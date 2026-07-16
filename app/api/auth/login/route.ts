import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  destroySession,
  findUserByEmail,
  getPublicUser,
  USER_COOKIE,
  verifyPassword,
} from "@/lib/users-server";
import {
  clearLoginFailures,
  getLoginRateLimit,
  loginRateLimitKeys,
  recordLoginFailure,
} from "@/lib/rate-limit";

const schema = z
  .object({
    email: z.string().trim().email().max(254),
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
  const identity = parsed.success ? parsed.data.email : "invalid";
  const keys = loginRateLimitKeys("client", request, identity);
  const current = await getLoginRateLimit(keys);
  if (!current.allowed) return limited(current.retryAfterSeconds);

  if (!parsed.success) {
    const failure = await recordLoginFailure(keys);
    return failure.blocked
      ? limited(failure.retryAfterSeconds)
      : NextResponse.json({ error: "E-mail ou mot de passe incorrect" }, { status: 401 });
  }

  const user = await findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    const failure = await recordLoginFailure(keys);
    return failure.blocked
      ? limited(failure.retryAfterSeconds)
      : NextResponse.json({ error: "E-mail ou mot de passe incorrect" }, { status: 401 });
  }

  await clearLoginFailures(keys);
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
