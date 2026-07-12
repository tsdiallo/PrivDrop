// Comptes clients et sessions côté serveur (data/users.json, data/sessions.json).
//
// Mots de passe hachés en scrypt + sel aléatoire, sessions par jeton
// aléatoire en cookie httpOnly (30 jours). Même remarque que les autres
// magasins data/ : en production multi-instance, remplacer par une base.

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { NextRequest } from "next/server";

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

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
  addresses: Address[];
  wishlist: string[];
}

/** Projection sans secret, sûre à renvoyer au navigateur. */
export type PublicUser = Omit<User, "passwordHash">;

export function toPublicUser(user: User): PublicUser {
  const publicUser: Partial<User> = { ...user };
  delete publicUser.passwordHash;
  return publicUser as PublicUser;
}

interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}

const USERS_FILE = path.join(process.cwd(), "data", "users.json");
const SESSIONS_FILE = path.join(process.cwd(), "data", "sessions.json");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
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

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const users = await readJson<User[]>(USERS_FILE, []);
  const normalized = email.trim().toLowerCase();
  return users.find((u) => u.email === normalized);
}

export async function getUserById(id: string): Promise<User | undefined> {
  return (await readJson<User[]>(USERS_FILE, [])).find((u) => u.id === id);
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
}): Promise<User> {
  const user: User = {
    id: randomUUID(),
    email: input.email.trim().toLowerCase(),
    passwordHash: hashPassword(input.password),
    name: input.name.trim(),
    createdAt: new Date().toISOString(),
    addresses: [],
    wishlist: [],
  };
  const users = await readJson<User[]>(USERS_FILE, []);
  users.push(user);
  await writeJson(USERS_FILE, users);
  return user;
}

export async function updateUser(
  id: string,
  mutate: (user: User) => void,
): Promise<User | undefined> {
  const users = await readJson<User[]>(USERS_FILE, []);
  const user = users.find((u) => u.id === id);
  if (!user) return undefined;
  mutate(user);
  await writeJson(USERS_FILE, users);
  return user;
}

// --- Sessions ---

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  const now = Date.now();
  const alive = sessions.filter((s) => Date.parse(s.expiresAt) > now);
  alive.push({ token, userId, expiresAt: new Date(now + SESSION_TTL_MS).toISOString() });
  await writeJson(SESSIONS_FILE, alive);
  return token;
}

export async function destroySession(token: string): Promise<void> {
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  await writeJson(
    SESSIONS_FILE,
    sessions.filter((s) => s.token !== token),
  );
}

/** Utilisateur connecté d'après le cookie de session, sinon undefined. */
export async function getSessionUser(request: NextRequest): Promise<User | undefined> {
  const token = request.cookies.get(USER_COOKIE)?.value;
  if (!token) return undefined;
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  const session = sessions.find((s) => s.token === token);
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return undefined;
  return getUserById(session.userId);
}
