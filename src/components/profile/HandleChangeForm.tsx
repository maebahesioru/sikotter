"use client";

import { useActionState } from "react";
import { changeHandleAction, type HandleFormState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function HandleChangeForm({
  currentHandle,
  balance,
  cost,
  locked,
  availableLabel,
}: {
  currentHandle: string;
  balance: number;
  cost: number;
  locked: boolean;
  availableLabel: string | null;
}) {
  const [state, formAction] = useActionState<HandleFormState, FormData>(changeHandleAction, {});
  const affordable = balance >= cost;
  const disabled = locked || !affordable;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px]">
        <span className="muted">現在のID:</span>
        <span className="font-bold">@{currentHandle}</span>
      </div>

      <div className="flex flex-col gap-1 text-[12px] muted">
        <span>
          変更には <b style={{ color: "var(--text)" }}>{cost}🪙</b> かかります（所持: {balance}🪙）
        </span>
        <span>前回の変更から30日以上経過している必要があります。</span>
        {locked && availableLabel && (
          <span style={{ color: "var(--warn)" }}>次に変更できるのは {availableLabel} 以降です。</span>
        )}
        {!affordable && <span style={{ color: "var(--danger)" }}>残高が{cost}🪙未満のため変更できません。</span>}
      </div>

      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="new-handle" className="mb-1 block text-[13px] font-bold">
            新しいID
          </label>
          <div className="flex items-center gap-1">
            <span className="text-[15px] muted">@</span>
            <input
              id="new-handle"
              name="handle"
              type="text"
              className="input min-w-0 flex-1"
              placeholder="example_id"
              pattern="[A-Za-z0-9_]{3,15}"
              maxLength={16}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              disabled={locked}
            />
          </div>
          <p className="mt-1 text-[12px] mute2">3〜15文字の半角英数字とアンダースコア（_）。変更後は元に戻せません。</p>
        </div>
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
        <SubmitButton className="btn btn-outline" pendingLabel="変更中…" disabled={disabled}>
          IDを変更する
        </SubmitButton>
      </div>
    </form>
  );
}
