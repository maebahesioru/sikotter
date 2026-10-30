import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OAUTH_STATE_COOKIE } from "@/lib/oauth";
import { createSession } from "@/lib/auth";
import { exchangeCode, findOrCreateOAuthUser, providerFromSlug } from "@/lib/oauth";

export const dynamic = "force-dynamic";

function fail(base: string, code: string) {
  return NextResponse.redirect(`${base}/login?error=${code}`);
}

/** OAuth コールバック。state を照合してセッションを作り、ホームへ戻す。 */
export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const { provider: slug } = await ctx.params;
  const provider = providerFromSlug(slug);
  if (!provider) return fail(base, "provider");

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error") || !code || !state) return fail(base, "cancelled");

  const jar = await cookies();
  const raw = jar.get(OAUTH_STATE_COOKIE)?.value ?? "";
  jar.delete(OAUTH_STATE_COOKIE);
  const [cookieProvider, cookieState, verifier] = raw.split(":");
  if (cookieProvider !== provider || !cookieState || cookieState !== state) {
    return fail(base, "state");
  }

  try {
    const profile = await exchangeCode(provider, code, verifier ?? "");
    const userId = await findOrCreateOAuthUser(provider, profile);
    await createSession(userId);
  } catch (error) {
    console.error("oauth callback failed", provider, error);
    return fail(base, "oauth");
  }
  return NextResponse.redirect(`${base}/`);
}
