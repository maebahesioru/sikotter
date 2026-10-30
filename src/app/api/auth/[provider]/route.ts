import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { OAUTH_STATE_COOKIE, authorizeUrl, enabledProviders, newPkce, providerFromSlug } from "@/lib/oauth";

export const dynamic = "force-dynamic";

/** OAuth 開始。state と PKCE verifier を Cookie に置いてプロバイダへ飛ばす。 */
export async function GET(_req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider: slug } = await ctx.params;
  const provider = providerFromSlug(slug);
  if (!provider) {
    return NextResponse.json({ error: "unknown provider" }, { status: 404 });
  }
  // 資格情報が無いプロバイダは存在しない扱い（ボタンも出ない）。
  if (!enabledProviders().some((p) => p.key === provider)) {
    return NextResponse.json({ error: "provider not configured" }, { status: 404 });
  }

  const state = randomBytes(16).toString("base64url");
  const { verifier, challenge } = newPkce();
  const jar = await cookies();
  jar.set(OAUTH_STATE_COOKIE, `${provider}:${state}:${verifier}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  return NextResponse.redirect(authorizeUrl(provider, state, challenge));
}
