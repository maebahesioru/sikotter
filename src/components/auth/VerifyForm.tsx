"use client";

import Link from "next/link";
import { useActionState } from "react";
import { verifyEmailAction, type VerifyState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function VerifyForm({ token }: { token: string }) {
  const [state, formAction] = useActionState<VerifyState, FormData>(verifyEmailAction, {});

  if (state.ok) {
    return (
      <div className="flex flex-col gap-4 fade-in">
        <h1 className="text-[20px] font-extrabold">メールアドレスを確認しました</h1>
        <p className="text-[13px] muted">{state.email ? state.email + " を確認済みにしました。" : "確認済みにしました。"}</p>
        {state.handle && (
          <Link href={"/u/" + state.handle} className="btn btn-primary w-full">
            @{state.handle} のプロフィールへ
          </Link>
        )}
        <Link href="/" className="btn btn-outline w-full">
          ホームへ
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <h1 className="text-[20px] font-extrabold">メールアドレスの確認</h1>
      <p className="text-[13px] muted">下のボタンを押すとメールアドレスが確認済みになります。</p>

      {state.error && (
        <p className="rounded-xl border px-3 py-2 text-[13px]" style={{ color: "var(--danger)", borderColor: "var(--danger)", background: "var(--bg)" }} role="alert">
          {state.error}
        </p>
      )}

      <input type="hidden" name="token" value={token} />
      <SubmitButton pendingLabel="確認中…">メールアドレスを確認する</SubmitButton>
      <Link href="/settings?tab=account" className="text-center text-[13px] link">
        設定のアカウント画面へ
      </Link>
    </form>
  );
}
