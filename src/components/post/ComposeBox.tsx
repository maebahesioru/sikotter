"use client";

import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createPost } from "@/app/actions/post";
import { Avatar } from "@/components/ui/Avatar";

const BODY_LIMIT = 280;
const IMAGE_LIMIT = 4;

export type ComposeUser = { displayName: string; handle: string; avatarUrl: string | null };

export type QuotedPreview = {
  body: string;
  author: { displayName: string; handle: string; avatarUrl: string | null };
};

export function ComposeBox({
  me,
  parentId,
  quotedId,
  quotedPreview = null,
  placeholder = "いまどうしてる？",
  large = false,
  autoFocus = false,
}: {
  me: ComposeUser;
  parentId?: string | null;
  quotedId?: string | null;
  quotedPreview?: QuotedPreview | null;
  placeholder?: string;
  large?: boolean;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);

  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const remaining = BODY_LIMIT - body.length;
  const tooLong = body.length > BODY_LIMIT;
  const canSubmit = body.trim().length > 0 && !tooLong && !uploading && !pending;
  const submitLabel = parentId ? "返信する" : quotedId ? "引用ポスト" : "ポストする";

  async function onPickImages(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (picked.length === 0) return;
    setError("");
    setUploading(true);
    try {
      for (const file of picked.slice(0, IMAGE_LIMIT - images.length)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok || typeof data.url !== "string") {
          setError(data.error ?? "画像をアップロードできませんでした");
          continue;
        }
        const url = data.url;
        setImages((prev) => (prev.length >= IMAGE_LIMIT ? prev : [...prev, url]));
      }
    } catch {
      setError("画像をアップロードできませんでした");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    if (!canSubmit) return;
    setError("");
    startTransition(async () => {
      const result = await createPost({
        body,
        images,
        parentId: parentId ?? null,
        quotedId: quotedId ?? null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBody("");
      setImages([]);
      if (pathname === "/compose") router.push(`/post/${result.id}`);
      else router.refresh();
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex gap-3 px-4 py-3">
      <Avatar name={me.displayName} src={me.avatarUrl} size={large ? 44 : 40} />

      <div className="min-w-0 flex-1">
        <label className="sr-only" htmlFor={`compose-${parentId ?? "root"}`}>
          ポスト本文
        </label>
        <textarea
          id={`compose-${parentId ?? "root"}`}
          ref={areaRef}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          rows={large ? 5 : 2}
          className={`w-full resize-none border-0 bg-transparent p-0 text-[17px] leading-relaxed outline-none placeholder:text-[var(--text-mute)] ${large ? "min-h-[132px]" : "min-h-[56px]"}`}
          style={{ color: "var(--text)" }}
        />

        {quotedPreview && (
          <div className="mt-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
            <div className="flex min-w-0 items-center gap-2">
              <Avatar name={quotedPreview.author.displayName} src={quotedPreview.author.avatarUrl} size={24} />
              <span className="truncate text-[13px] font-bold">{quotedPreview.author.displayName}</span>
              <span className="truncate text-[12px] muted">@{quotedPreview.author.handle}</span>
            </div>
            <p
              className="mt-1 overflow-hidden text-[13px] leading-snug"
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                whiteSpace: "pre-wrap",
              }}
            >
              {quotedPreview.body}
            </p>
          </div>
        )}

        {images.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {images.map((src) => (
              <div key={src} className="relative overflow-hidden rounded-xl" style={{ border: "1px solid var(--border)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-28 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((item) => item !== src))}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full text-[13px] font-bold"
                  style={{ background: "rgba(0,0,0,0.62)", color: "#fff" }}
                  aria-label="画像を削除"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {error && (
          <p className="mt-2 text-[13px]" style={{ color: "var(--danger)" }} role="alert">
            {error}
          </p>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={onPickImages}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading || images.length >= IMAGE_LIMIT}
              className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-40"
              style={{ color: "var(--accent)" }}
              aria-label="画像を追加"
              title="画像を追加"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="1.6" />
                <path d="M4 18l5-5 4 3.5 3-2.5 4 4" />
              </svg>
            </button>
            {uploading && <span className="text-[12px] muted">アップロード中…</span>}
          </div>

          <div className="flex items-center gap-3">
            {body.length > 0 && (
              <span
                className="text-[13px] tabular-nums"
                style={{ color: tooLong ? "var(--danger)" : remaining <= 20 ? "var(--warn)" : "var(--text-dim)" }}
                aria-live="polite"
              >
                {remaining}
              </span>
            )}
            <button type="button" onClick={submit} disabled={!canSubmit} className="btn btn-primary px-4 py-2 text-[14px]">
              {pending ? "送信中…" : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
