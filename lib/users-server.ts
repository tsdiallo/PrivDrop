// Comptes clients et sessions côté serveur (Prisma).
// Mots de passe hachés en scrypt + sel aléatoire, sessions par jeton
// aléatoire en cookie httpOnly (30 jours).

import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { db } from "./db";

export const USER_COOKIE = "privdrop-user";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface Address {
  id: string;
  label: string;
  name: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

/** Projection sans secret, sûre à renvoyer au navigateur. */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  addresses: Address[];
  wishlist: string[];
}

async function loadPublicUser(id: string): Promise<PublicUser | undefined> {
  const user = await db.user.findUnique({
    where: { id },
    include: { addresses: true, wishlist: { orderBy: { addedAt: "asc" } } },
  });
  if (!user) return undefined;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
    addresses: user.addresses.map((a) => ({
      id: a.id,
      label: a.label,
      name: a.name,
      address: a.address,
      city: a.city,
      country: a.country,
      phone: a.phone,
      isDefault: a.isDefault,
    })),
    wishlist: user.wishlist.map((w) => w.productId),
  };
}

// --- Mots de passe ---

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// --- Utilisateurs ---

export async function findUserByEmail(email: string) {
  return db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
}

export async function createUser(input: { email: string; password: string; name: string }) {
  return db.user.create({
    data: {
      email: input.email.trim().toLowerCase(),
      passwordHash: hashPassword(input.password),
      name: input.name.trim(),
    },
  });
}

export async function getPublicUser(id: string): Promise<PublicUser | undefined> {
  return loadPublicUser(id);
}

export async function updateProfile(
  id: string,
  data: { name?: string; passwordHash?: string },
): Promise<PublicUser | undefined> {
  await db.user.update({ where: { id }, data });
  return loadPublicUser(id);
}

// --- Adresses ---

export async function addAddress(
  userId: string,
  input: Omit<Address, "id" | "isDefault"> & { isDefault?: boolean },
): Promise<PublicUser | undefined> {
  const count = await db.address.count({ where: { userId } });
  const isDefault = input.isDefault === true || count === 0;
  if (isDefault) {
    await db.address.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  await db.address.create({ data: { ...input, userId, isDefault } });
  return loadPublicUser(userId);
}

export async function updateAddress(
  userId: string,
  addressId: string,
  patch: Partial<Omit<Address, "id">>,
): Promise<PublicUser | undefined> {
  const existing = await db.address.findFirst({ where: { id: addressId, userId } });
  if (!existing) return undefined;
  if (patch.isDefault === true) {
    await db.address.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  const { isDefault, ...fields } = patch;
  await db.address.update({
    where: { id: addressId },
    data: { ...fields, ...(isDefault === true ? { isDefault: true } : {}) },
  });
  return loadPublicUser(userId);
}

export async function deleteAddress(
  userId: string,
  addressId: string,
): Promise<PublicUser | undefined> {
  const existing = await db.address.findFirst({ where: { id: addressId, userId } });
  if (!existing) return undefined;
  await db.address.delete({ where: { id: addressId } });
  if (existing.isDefault) {
    const first = await db.address.findFirst({ where: { userId } });
    if (first) await db.address.update({ where: { id: first.id }, data: { isDefault: true } });
  }
  return loadPublicUser(userId);
}

// --- Liste d'envies ---

export async function toggleWishlist(
  userId: string,
  productId: string,
): Promise<PublicUser | undefined> {
  const key = { userId_productId: { userId, productId } };
  const existing = await db.wishlistItem.findUnique({ where: key });
  if (existing) await db.wishlistItem.delete({ where: key });
  else await db.wishlistItem.create({ data: { userId, productId } });
  return loadPublicUser(userId);
}

// --- Sessions ---

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.session.create({
    data: { token, userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return token;
}

export async function destroySession(token: string): Promise<void> {
  await db.session.deleteMany({ where: { token } });
}

/** Utilisateur connecté d'après le cookie de session, sinon undefined. */
export async function getSessionUser(request: NextRequest) {
  const token = request.cookies.get(USER_COOKIE)?.value;
  if (!token) return undefined;
  const session = await db.session.findUnique({ where: { token }, include: { user: true } });
  if (!session || session.expiresAt <= new Date()) return undefined;
  return session.user;
}
