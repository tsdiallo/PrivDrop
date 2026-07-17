import { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { db } from "./db";

const WINDOW_MS = 15 * 60_000;
const BLOCK_MS = 15 * 60_000;
const MAX_FAILURES = 5;

export function getRequestIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function loginRateLimitKeys(
  scope: "client" | "admin",
  request: NextRequest,
  identity: string,
): string[] {
  const ip = getRequestIp(request);
  const normalized = identity.trim().toLowerCase() || "legacy";
  return [`login:${scope}:ip:${ip}`, `login:${scope}:account:${normalized}`];
}

export async function getLoginRateLimit(
  keys: string[],
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = new Date();
  const rows = await db.rateLimitBucket.findMany({ where: { key: { in: keys } } });
  const blockedUntil = rows.reduce<Date | null>((latest, row) => {
    if (!row.blockedUntil || row.blockedUntil <= now) return latest;
    return !latest || row.blockedUntil > latest ? row.blockedUntil : latest;
  }, null);
  if (!blockedUntil) return { allowed: true, retryAfterSeconds: 0 };
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((blockedUntil.getTime() - now.getTime()) / 1000)),
  };
}

export async function recordLoginFailure(
  keys: string[],
): Promise<{ blocked: boolean; retryAfterSeconds: number }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await db.$transaction(
        async (tx) => {
          const now = new Date();
          let blockedUntil: Date | null = null;
          for (const key of keys) {
            const existing = await tx.rateLimitBucket.findUnique({ where: { key } });
            const inWindow = existing && existing.expiresAt > now;
            const count = inWindow ? existing.count + 1 : 1;
            const nextBlockedUntil =
              existing?.blockedUntil && existing.blockedUntil > now
                ? existing.blockedUntil
                : count >= MAX_FAILURES
                  ? new Date(now.getTime() + BLOCK_MS)
                  : null;
            await tx.rateLimitBucket.upsert({
              where: { key },
              create: {
                key,
                count,
                windowStart: now,
                blockedUntil: nextBlockedUntil,
                expiresAt: new Date(now.getTime() + WINDOW_MS),
              },
              update: {
                count,
                ...(inWindow ? {} : { windowStart: now }),
                blockedUntil: nextBlockedUntil,
                expiresAt: new Date(now.getTime() + WINDOW_MS),
              },
            });
            if (nextBlockedUntil && (!blockedUntil || nextBlockedUntil > blockedUntil)) {
              blockedUntil = nextBlockedUntil;
            }
          }
          return {
            blocked: blockedUntil !== null,
            retryAfterSeconds: blockedUntil
              ? Math.max(1, Math.ceil((blockedUntil.getTime() - now.getTime()) / 1000))
              : 0,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        attempt === 0 &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        continue;
      }
      throw error;
    }
  }
  return { blocked: true, retryAfterSeconds: Math.ceil(BLOCK_MS / 1000) };
}

export async function clearLoginFailures(keys: string[]): Promise<void> {
  await db.rateLimitBucket.deleteMany({ where: { key: { in: keys } } });
}
