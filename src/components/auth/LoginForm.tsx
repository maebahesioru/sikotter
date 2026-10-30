"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthFormState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function LoginForm() {
  const [state, formAction] = useActionState<AuthFormState, FormData>(loginAction, {});
  const err = (key: keyof NonNullable<AuthFormState["fieldErrors"]>) => state.fieldErrors?.[key];

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <h1 className="text-[22px] font-extrabold">ログイン</h1>
        <p className="mt-1 text-[13px] muted">IDまたはメールアドレスとパスワードを入力してください。</p>
      </div>

      {state.error && (
        <p className="rounded-xl border px-3 py-2 text-[13px]" style={{ color: "var(--danger)", borderColor: "var(--danger)", background: "var(--bg)" }} role="alert">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="identifier" className="mb-1 block text-[13px] font-bold">
          ID または メールアドレス
        </label>
        <input
          id="identifier"
          name="identifier"
          className="input"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="例）sikotter または you@example.com"
          aria-invalid={Boolean(err("identifier"))}
          required
        />
        {err("identifier") && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--danger)" }}>
            {err("identifier")}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-[13px] font-bold">
          パスワード
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete="current-password"
          placeholder="8文字以上"
          aria-invalid={Boolean(err("password"))}
          required
        />
        {err("password") && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--danger)" }}>
            {err("password")}
          </p>
        )}
      </div>

      <SubmitButton pendingLabel="ログイン中…">ログイン</SubmitButton>

      <p className="text-center text-[13px] muted">
        アカウントをお持ちでない方は{" "}
        <Link href="/register" className="link font-bold">
          新規登録
        </Link>
      </p>
    </form>
  );
}
