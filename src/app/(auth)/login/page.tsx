import Link from "next/link";
import { LoginForm } from "@/components/auth/LoginForm";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = { title: "ログイン" };

const ERRORS: Record<string, string> = {
  cancelled: "外部ログインがキャンセルされました。",
  state: "外部ログインの検証に失敗しました。もう一度お試しください。",
  oauth: "外部ログインに失敗しました。時間をおいて再度お試しください。",
  provider: "対応していないログイン方法です。",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  const sp = await searchParams;
  const error = sp.error ? (ERRORS[sp.error] ?? ERRORS.oauth) : null;

  return (
    <div className="flex flex-col gap-4">
      {user && (
        <div
          className="rounded-xl border px-3 py-2 text-[13px]"
          style={{ borderColor: "var(--border)", background: "var(--bg)" }}
        >
          <span className="muted">@{user.handle} としてログイン中です。</span>{" "}
          <Link href="/" className="link font-bold">
            そのまま続ける
          </Link>
        </div>
      )}
      {error && (
        <div className="rounded-xl border px-3 py-2 text-[13px]" style={{ borderColor: "#f4212e", color: "#f4212e" }}>
          {error}
        </div>
      )}
      <LoginForm />
      <OAuthButtons />
    </div>
  );
}
