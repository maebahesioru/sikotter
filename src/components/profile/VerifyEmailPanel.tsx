"use client";

import { useActionState, useState } from "react";
import { reissueVerifyAction, type VerifyLinkState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/auth/SubmitButton";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline px-3 py-1 text-[12px]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "コピーしました" : "コピー"}
    </button>
  );
}

export function VerifyEmailPanel({
  email,
  verified,
}: {
  email: string | null;
  verified: boolean;
}) {
  const [state, formAction] = useActionState<VerifyLinkState, FormData>(reissueVerifyAction, {});

  if (!email) {
    return (
      <p className="text-[13px] muted">
        メールアドレスが登録されていません。プロフィール設定から追加できます（現在は未対応）。
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="muted">メールアドレス:</span>
        <span className="break-all font-bold">{email}</span>
        {verified ? (
          <span className="badge" style={{ color: "var(--good)", borderColor: "var(--good)" }}>
            確認済み
          </span>
        ) : (
          <span className="badge" style={{ color: "var(--warn)", borderColor: "var(--warn)" }}>
            未確認
          </span>
        )}
      </div>

      {verified ? (
        <p className="text-[12px] mute2">このメールアドレスは確認済みです。</p>
      ) : (
        <>
          <p className="text-[12px] muted">
            SMTP が設定されていないため、確認リンクはこの画面に表示されます。リンクを開くと確認が完了します。
          </p>
          <form action={formAction}>
            <SubmitButton className="btn btn-outline" pendingLabel="発行中…">
              確認リンクを発行
            </SubmitButton>
          </form>
          {state.error && (
            <p className="text-[13px]" style={{ color: "var(--danger)" }}>
              {state.error}
            </p>
          )}
          {state.message && (
            <p className="text-[13px]" style={{ color: "var(--good)" }}>
              {state.message}
            </p>
          )}
          {state.verifyUrl && (
            <div
              className="flex flex-col gap-2 rounded-xl border p-3"
              style={{ borderColor: "var(--border)", background: "var(--bg)" }}
            >
              <a href={state.verifyUrl} className="link break-all text-[12px]">
                {state.verifyUrl}
              </a>
              <div className="flex justify-end">
                <CopyButton value={state.verifyUrl} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
