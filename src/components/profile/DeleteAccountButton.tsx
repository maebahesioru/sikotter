"use client";

import { useState } from "react";
import { deleteAccountAction } from "@/app/actions/auth";

export function DeleteAccountButton({ handle }: { handle: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    const ok = window.confirm(
      "@" + handle + " を退会させます。ポスト・フォロー・ウォレット残高などすべてのデータが削除され、元に戻せません。よろしいですか？",
    );
    if (!ok) return;

    setBusy(true);
    setError("");
    try {
      const result = await deleteAccountAction();
      if (!result.ok) setError(result.error ?? "退会できませんでした");
    } catch {
      // redirect は例外として送出されるため、成功時はここに来ない
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" className="btn btn-danger" onClick={run} disabled={busy}>
        {busy ? "処理中…" : "退会する"}
      </button>
      {error && (
        <p className="text-[13px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
