"use client";

import { useRef, useState } from "react";

type UploadResponse = { url?: string; path?: string };

export function ImageField({
  name,
  label,
  initialValue,
  variant = "banner",
  hint,
}: {
  name: string;
  label: string;
  initialValue: string | null;
  variant?: "banner" | "avatar";
  hint?: string;
}) {
  const [value, setValue] = useState(initialValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as UploadResponse;
      const url = typeof data.url === "string" ? data.url : typeof data.path === "string" ? data.path : "";
      if (!url) throw new Error("no url");
      setValue(url);
    } catch {
      setError("アップロードに失敗しました。画像のURLを直接入力してください。");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[13px] font-bold">{label}</span>
        <label className={"btn btn-outline px-3 py-1 text-[12px] " + (busy ? "opacity-50" : "")} aria-disabled={busy}>
          {busy ? "送信中…" : "画像を選択"}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </label>
      </div>

      {variant === "banner" ? (
        <div
          className="mb-2 h-[90px] w-full overflow-hidden rounded-xl border"
          style={{
            borderColor: "var(--border)",
            background: value ? undefined : "linear-gradient(135deg, var(--accent), var(--bg-elev2))",
          }}
        >
          {value && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          )}
        </div>
      ) : (
        <div className="mb-2 flex items-center gap-3">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <div className="h-16 w-16 rounded-full" style={{ background: "var(--bg-elev2)" }} />
          )}
          <span className="text-[12px] mute2">推奨: 400×400px の正方形</span>
        </div>
      )}

      <input
        type="text"
        className="input"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={variant === "avatar" ? "https://… または /uploads/…" : "https://… または /uploads/…"}
        aria-label={label + "のURL"}
        spellCheck={false}
      />
      <input type="hidden" name={name} value={value} />
      {hint && <p className="mt-1 text-[12px] mute2">{hint}</p>}
      {error && (
        <p className="mt-1 text-[12px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
