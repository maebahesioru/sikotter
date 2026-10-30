"use client";

import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, formAction] = useActionState<PasswordState, FormData>(changePasswordAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <p className="text-[12px] muted">
        {hasPassword
          ? "パスワードを変更すると、この端末以外のログインはすべて解除されます。"
          : "パスワードが未設定です。設定すると他の端末からもログインできます。"}
      </p>

      <div>
        <label htmlFor="currentPassword" className="mb-1 block text-[13px] font-bold">
          現在のパスワード
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          className="input"
          autoComplete="current-password"
          required
        />
      </div>

      <div>
        <label htmlFor="newPassword" className="mb-1 block text-[13px] font-bold">
          新しいパスワード
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          className="input"
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
        />
        <p className="mt-1 text-[12px] mute2">8文字以上</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="mb-1 block text-[13px] font-bold">
          新しいパスワード（確認）
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          className="input"
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
        />
      </div>

      {state.error && (
        <p className="text-[13px]" style={{ color: "var(--danger)" }}>
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p className="text-[13px]" style={{ color: "var(--good)" }}>
          {state.message}
        </p>
      )}

      <div className="flex justify-end">
        <SubmitButton className="btn btn-primary" pendingLabel="変更中…">
          パスワードを変更
        </SubmitButton>
      </div>
    </form>
  );
}
