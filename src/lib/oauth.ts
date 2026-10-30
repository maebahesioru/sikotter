import { createHash, randomBytes } from "node:crypto";
import prisma from "@/lib/db";
import { RESERVED_HANDLES } from "@/lib/users";
import { isValidHandle } from "@/lib/utils";

export type ProviderKey = "discord" | "x";

/** OAuth の state / PKCE verifier を一時的に保持する Cookie 名。 */
export const OAUTH_STATE_COOKIE = "sikotter_oauth_state";

type ProviderSpec = {
  label: string;
  authorizeUrl: string;
  scope: string;
  /** PKCE を使うか（X は必須、Discord は任意なので使わない） */
  pkce: boolean;
};

export const PROVIDERS: Record<ProviderKey, ProviderSpec> = {
  discord: {
    label: "Discord",
    authorizeUrl: "https://discord.com/api/oauth2/authorize",
    scope: "identify email",
    pkce: false,
  },
  x: {
    label: "X",
    authorizeUrl: "https://twitter.com/i/oauth2/authorize",
    scope: "users.read tweet.read",
    pkce: true,
  },
};

export type ProviderProfile = {
  providerUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  email: string | null;
};

function envFor(provider: ProviderKey) {
  const prefix = provider === "discord" ? "DISCORD" : "X";
  return {
    clientId: process.env[`${prefix}_CLIENT_ID`] ?? "",
    clientSecret: process.env[`${prefix}_CLIENT_SECRET`] ?? "",
  };
}

/** 資格情報が入っているプロバイダだけを返す（未設定ならログインボタンを出さない）。 */
export function enabledProviders(): { key: ProviderKey; label: string }[] {
  return (Object.keys(PROVIDERS) as ProviderKey[])
    .filter((key) => envFor(key).clientId !== "")
    .map((key) => ({ key, label: PROVIDERS[key].label }));
}

export function providerFromSlug(slug: string): ProviderKey | null {
  return slug === "discord" || slug === "x" ? slug : null;
}

export function redirectUri(provider: ProviderKey): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/api/auth/${provider}/callback`;
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function newPkce() {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

export function authorizeUrl(provider: ProviderKey, state: string, challenge: string): string {
  const spec = PROVIDERS[provider];
  const { clientId } = envFor(provider);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(provider),
    response_type: "code",
    scope: spec.scope,
    state,
  });
  if (spec.pkce) {
    params.set("code_challenge", challenge);
    params.set("code_challenge_method", "S256");
  }
  return `${spec.authorizeUrl}?${params.toString()}`;
}

export async function exchangeCode(
  provider: ProviderKey,
  code: string,
  verifier: string,
): Promise<ProviderProfile> {
  const { clientId, clientSecret } = envFor(provider);
  const uri = redirectUri(provider);

  if (provider === "discord") {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: uri,
    });
    const res = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) throw new Error(`discord token ${res.status}`);
    const token = (await res.json()) as { access_token?: string };
    if (!token.access_token) throw new Error("discord token missing");
    const meRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    if (!meRes.ok) throw new Error(`discord me ${meRes.status}`);
    const me = (await meRes.json()) as {
      id: string;
      username: string;
      global_name?: string | null;
      avatar?: string | null;
      email?: string | null;
    };
    return {
      providerUserId: me.id,
      username: me.username,
      displayName: me.global_name || me.username,
      avatarUrl: me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=128` : null,
      email: me.email ?? null,
    };
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: uri,
    client_id: clientId,
    code_verifier: verifier,
  });
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (clientSecret) {
    headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`;
  }
  const res = await fetch("https://api.twitter.com/2/oauth2/token", { method: "POST", headers, body });
  if (!res.ok) throw new Error(`x token ${res.status}`);
  const token = (await res.json()) as { access_token?: string };
  if (!token.access_token) throw new Error("x token missing");
  const meRes = await fetch("https://api.twitter.com/2/users/me?user.fields=profile_image_url", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!meRes.ok) throw new Error(`x me ${meRes.status}`);
  const me = (await meRes.json()) as {
    data?: { id: string; name: string; username: string; profile_image_url?: string };
  };
  if (!me.data) throw new Error("x me empty");
  return {
    providerUserId: me.data.id,
    username: me.data.username,
    displayName: me.data.name || me.data.username,
    avatarUrl: me.data.profile_image_url?.replace("_normal", "_200x200") ?? null,
    email: null,
  };
}

function sanitizeHandle(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 15);
  if (cleaned.length >= 3) return cleaned;
  return `user${cleaned}`.slice(0, 15);
}

/** 空いているIDを探す（予約語と既存IDを避ける）。 */
async function freeHandle(raw: string): Promise<string> {
  const base = sanitizeHandle(raw);
  for (let i = 0; i < 50; i += 1) {
    const candidate = i === 0 ? base : `${base.slice(0, 12)}${i}`;
    if (!isValidHandle(candidate) || RESERVED_HANDLES.has(candidate)) continue;
    const existing = await prisma.user.findUnique({ where: { handle: candidate }, select: { id: true } });
    if (!existing) return candidate;
  }
  return `u${Date.now().toString(36).slice(-8)}`;
}

/** OAuth ログイン。既存の紐付けがあれば再利用し、無ければユーザーを作る。 */
export async function findOrCreateOAuthUser(provider: ProviderKey, profile: ProviderProfile): Promise<string> {
  const linked = await prisma.oAuthAccount.findUnique({
    where: { provider_providerUserId: { provider, providerUserId: profile.providerUserId } },
    select: { userId: true },
  });
  if (linked) return linked.userId;

  const handle = await freeHandle(profile.username);
  const email = profile.email;
  const emailTaken = email
    ? await prisma.user.findUnique({ where: { email }, select: { id: true } })
    : null;

  const user = await prisma.user.create({
    data: {
      handle,
      displayName: profile.displayName.slice(0, 40) || handle,
      avatarUrl: profile.avatarUrl,
      email: emailTaken ? null : email,
      emailVerifiedAt: emailTaken ? null : email ? new Date() : null,
      passwordHash: null,
      creditLimit: 100,
      oauthAccounts: { create: { provider, providerUserId: profile.providerUserId } },
    },
    select: { id: true },
  });
  await prisma.userAchievement
    .create({ data: { userId: user.id, achievementKey: "welcome" } })
    .catch(() => undefined);
  return user.id;
}
