import { cookies, headers } from "next/headers";
import { cache } from "react";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";

export const SESSION_COOKIE = "sikotter_session";
export const ACCOUNTS_COOKIE = "sikotter_accounts";
const SESSION_DAYS = 60;
const MAX_ACCOUNTS = 5;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Creates a DB session and writes the primary cookie. Returns the raw token. */
export async function createSession(userId: string): Promise<string> {
  const token = newToken();
  const ua = (await headers()).get("user-agent") ?? undefined;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { tokenHash: sha256(token), userId, userAgent: ua?.slice(0, 300), expiresAt },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  await rememberAccount(token);
  return token;
}

/** Keeps a rolling list of logged-in sessions so accounts can be switched. */
async function rememberAccount(token: string) {
  const jar = await cookies();
  const raw = jar.get(ACCOUNTS_COOKIE)?.value;
  let list: string[] = [];
  try {
    if (raw) list = JSON.parse(raw);
  } catch {
    list = [];
  }
  if (!Array.isArray(list)) list = [];
  list = list.filter((t) => typeof t === "string" && t !== token);
  list.unshift(token);
  list = list.slice(0, MAX_ACCOUNTS);
  jar.set(ACCOUNTS_COOKIE, JSON.stringify(list), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  const raw = jar.get(ACCOUNTS_COOKIE)?.value;
  let list: string[] = [];
  try {
    if (raw) list = JSON.parse(raw);
  } catch {
    list = [];
  }
  if (Array.isArray(list)) {
    list = list.filter((t) => t !== token);
    if (list.length > 0) {
      jar.set(ACCOUNTS_COOKIE, JSON.stringify(list), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 });
      jar.set(SESSION_COOKIE, list[0], { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 });
      return;
    }
  }
  jar.delete(ACCOUNTS_COOKIE);
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  role: string;
  balance: number;
  creditLimit: number;
  email: string | null;
  emailVerifiedAt: Date | null;
};

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session) return null;
  const now = new Date();
  if (session.expiresAt < now) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  // Sliding expiration: refresh at most once per day so Safari does not log users out.
  if (session.expiresAt.getTime() - now.getTime() < (SESSION_DAYS / 2) * 86400000) {
    await prisma.session
      .update({ where: { id: session.id }, data: { expiresAt: new Date(now.getTime() + SESSION_DAYS * 86400000), lastUsedAt: now } })
      .catch(() => {});
  } else if (now.getTime() - session.lastUsedAt.getTime() > 3600_000) {
    prisma.session.update({ where: { id: session.id }, data: { lastUsedAt: now } }).catch(() => {});
  }
  const u = session.user;
  return {
    id: u.id,
    handle: u.handle,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    role: u.role,
    balance: u.balance,
    creditLimit: u.creditLimit,
    email: u.email,
    emailVerifiedAt: u.emailVerifiedAt,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

/** All logged-in accounts stored on this browser (for the account switcher). */
export async function listLoggedInAccounts() {
  const jar = await cookies();
  const raw = jar.get(ACCOUNTS_COOKIE)?.value;
  let tokens: string[] = [];
  try {
    if (raw) tokens = JSON.parse(raw);
  } catch {
    tokens = [];
  }
  if (!Array.isArray(tokens) || tokens.length === 0) return [];
  const sessions = await prisma.session.findMany({
    where: { tokenHash: { in: tokens.map((t) => sha256(String(t))) }, expiresAt: { gt: new Date() } },
    include: { user: true },
  });
  const byHash = new Map(sessions.map((s) => [s.tokenHash, s]));
  return tokens
    .map((t) => byHash.get(sha256(String(t))))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({ id: s.id, handle: s.user.handle, displayName: s.user.displayName, avatarUrl: s.user.avatarUrl }));
}

export async function switchAccount(sessionId: string) {
  const jar = await cookies();
  const raw = jar.get(ACCOUNTS_COOKIE)?.value;
  let tokens: string[] = [];
  try {
    if (raw) tokens = JSON.parse(raw);
  } catch {
    tokens = [];
  }
  if (!Array.isArray(tokens)) tokens = [];
  for (const t of tokens) {
    const hash = sha256(String(t));
    const s = await prisma.session.findUnique({ where: { tokenHash: hash } });
    if (s && s.id === sessionId) {
      jar.set(SESSION_COOKIE, String(t), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 });
      return true;
    }
  }
  return false;
}
