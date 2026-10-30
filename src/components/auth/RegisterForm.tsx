"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { registerAction, type AuthFormState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/auth/SubmitButton";

function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline w-full text-[14px]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "コピーしました" : "確認URLをコピー"}
    </button>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState<AuthFormState, FormData>(registerAction, {});
  const err = (key: keyof NonNullable<AuthFormState["fieldErrors"]>) => state.fieldErrors?.[key];

  if (state.done) {
    return (
      <div className="flex flex-col gap-4 fade-in">
        <div>
          <h1 className="text-[22px] font-extrabold">アカウントを作成しました</h1>
          <p className="mt-1 text-[13px] muted">@{state.handle} でログインしています。</p>
        </div>

        {state.verifyUrl ? (
          <div className="rounded-xl border p-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
            <p className="text-[13px] font-bold">メールアドレスの確認URL</p>
            <p className="mt-1 text-[12px] muted">
              SMTPが未設定のため、確認用のURLをここに表示しています。開くとメールアドレスが確認済みになります。
            </p>
            <p className="mt-2 break-all rounded-lg px-2 py-1.5 text-[12px]" style={{ background: "var(--bg-elev2)", color: "var(--text-dim)" }}>
              {state.verifyUrl}
            </p>
            <div className="mt-2">
              <CopyLinkButton url={state.verifyUrl} />
            </div>
          </div>
        ) : null}

        <Link href="/" className="btn btn-primary w-full">
          Sikotter をはじめる
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <h1 className="text-[22px] font-extrabold">アカウント作成</h1>
        <p className="mt-1 text-[13px] muted">参加すると 300🪙 がもらえます。</p>
      </div>

      {state.error && (
        <p className="rounded-xl border px-3 py-2 text-[13px]" style={{ color: "var(--danger)", borderColor: "var(--danger)", background: "var(--bg)" }} role="alert">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="handle" className="mb-1 block text-[13px] font-bold">
          ID
        </label>
        <div className="flex items-center gap-1">
          <span className="text-[15px] muted">@</span>
          <input
            id="handle"
            name="handle"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="sikotter"
            maxLength={15}
            aria-invalid={Boolean(err("handle"))}
            required
          />
        </div>
        <p className="mt-1 text-[12px] mute2">3〜15文字の半角英数字とアンダースコア（_）。後から変更できます（有料）。</p>
        {err("handle") && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--danger)" }}>
            {err("handle")}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="displayName" className="mb-1 block text-[13px] font-bold">
          表示名
        </label>
        <input
          id="displayName"
          name="displayName"
          className="input"
          autoComplete="nickname"
          placeholder="シコッター太郎"
          maxLength={30}
          aria-invalid={Boolean(err("displayName"))}
          required
        />
        {err("displayName") && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--danger)" }}>
            {err("displayName")}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="mb-1 block text-[13px] font-bold">
          メールアドレス（任意）
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          aria-invalid={Boolean(err("email"))}
        />
        {err("email") && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--danger)" }}>
            {err("email")}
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
          autoComplete="new-password"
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

      <SubmitButton pendingLabel="作成中…">アカウントを作成</SubmitButton>

      <p className="text-center text-[13px] muted">
        すでにアカウントをお持ちの方は{" "}
        <Link href="/login" className="link font-bold">
          ログイン
        </Link>
      </p>
    </form>
  );
}
