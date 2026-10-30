import Link from "next/link";
import { enabledProviders } from "@/lib/oauth";

/**
 * 外部ログイン（Discord / X）。資格情報が未設定のプロバイダは表示しない。
 * env: DISCORD_CLIENT_ID + DISCORD_CLIENT_SECRET / X_CLIENT_ID + X_CLIENT_SECRET
 */
export function OAuthButtons({ next }: { next?: string }) {
  const providers = enabledProviders();
  if (providers.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1" style={{ background: "var(--border)" }} />
        <span className="text-[12px] muted">または外部アカウントで</span>
        <span className="h-px flex-1" style={{ background: "var(--border)" }} />
      </div>
      <div className="grid gap-2">
        {providers.map((p) => (
          <Link
            key={p.key}
            href={`/api/auth/${p.key}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            prefetch={false}
            className="btn justify-center border"
            style={{ borderColor: "var(--border)", background: "var(--bg)" }}
          >
            <span className="font-bold">{p.label} でログイン</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
