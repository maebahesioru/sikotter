import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = { title: "アカウント作成" };

export default async function RegisterPage() {
  const user = await getCurrentUser();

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
      <RegisterForm />
      <OAuthButtons />
    </div>
  );
}
