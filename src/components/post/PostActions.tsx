"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  id: string;
  likeCount: number;
  dislikeCount: number;
  repostCount: number;
  replyCount: number;
  liked: boolean;
  disliked: boolean;
  reposted: boolean;
  bookmarked: boolean;
  isMine: boolean;
};

function compact(n: number) {
  if (n >= 10000) return (n / 10000).toFixed(n % 10000 === 0 ? 0 : 1) + "万";
  return String(n);
}

async function send(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json().catch(() => ({}))) as { count?: number; on?: boolean; redirect?: string; error?: string };
}

export function PostActions(p: Props) {
  const router = useRouter();
  const [like, setLike] = useState({ on: p.liked, count: p.likeCount });
  const [dislike, setDislike] = useState({ on: p.disliked, count: p.dislikeCount });
  const [repost, setRepost] = useState({ on: p.reposted, count: p.repostCount });
  const [bookmark, setBookmark] = useState(p.bookmarked);
  const [shareMsg, setShareMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggle(kind: "like" | "dislike" | "repost" | "bookmark") {
    if (busy) return;
    setBusy(true);
    const prev = kind === "like" ? like : kind === "dislike" ? dislike : kind === "repost" ? repost : bookmark;
    const next = !(kind === "bookmark" ? (prev as boolean) : (prev as { on: boolean }).on);
    // optimistic
    if (kind === "like") setLike((s) => ({ on: next, count: s.count + (next ? 1 : -1) }));
    if (kind === "dislike") setDislike((s) => ({ on: next, count: s.count + (next ? 1 : -1) }));
    if (kind === "repost") setRepost((s) => ({ on: next, count: s.count + (next ? 1 : -1) }));
    if (kind === "bookmark") setBookmark(next);
    try {
      const data = await send(`/api/posts/${p.id}/${kind}`, { on: next });
      if (typeof data.count === "number") {
        if (kind === "like") setLike((s) => ({ on: data.on ?? next, count: data.count as number }));
        if (kind === "dislike") setDislike((s) => ({ on: data.on ?? next, count: data.count as number }));
        if (kind === "repost") setRepost((s) => ({ on: data.on ?? next, count: data.count as number }));
      }
    } catch {
      if (kind === "like") setLike({ on: p.liked, count: p.likeCount });
      if (kind === "dislike") setDislike({ on: p.disliked, count: p.dislikeCount });
      if (kind === "repost") setRepost({ on: p.reposted, count: p.repostCount });
      if (kind === "bookmark") setBookmark(p.bookmarked);
      if (document.cookie.includes("sikotter_session")) setShareMsg("失敗しました");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("このポストを削除しますか？")) return;
    try {
      const data = await send(`/api/posts/${p.id}/delete`, {});
      if (data.redirect) window.location.href = data.redirect;
      else window.location.reload();
    } catch {
      setShareMsg("削除できませんでした");
    }
  }

  async function share() {
    const url = typeof window !== "undefined" ? window.location.origin + "/post/" + p.id : "";
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setShareMsg("コピーしました");
        setTimeout(() => setShareMsg(""), 1800);
      }
    } catch {
      /* cancelled */
    }
  }

  // 375px 幅でも横スクロールを出さないよう、余白を詰めて折返しを許す
  const iconBtn = "group inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-[13px] transition-colors";

  return (
    <div className="mt-1 flex flex-wrap items-center justify-between gap-y-0.5" style={{ color: "var(--text-dim)" }}>
      <Link href={`/post/${p.id}`} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]`} aria-label="返信">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.7 8.7 0 0 1-3.9-.9L3 21l1.9-5.5a8.3 8.3 0 0 1-.9-3.9A8.4 8.4 0 0 1 12.4 3 8.4 8.4 0 0 1 21 11.5Z" /></svg>
        <span>{p.replyCount > 0 ? compact(p.replyCount) : ""}</span>
      </Link>

      <button type="button" onClick={() => toggle("repost")} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--good)]`} style={repost.on ? { color: "var(--good)" } : undefined} aria-pressed={repost.on} aria-label="リポスト">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 2l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>
        <span>{repost.count > 0 ? compact(repost.count) : ""}</span>
      </button>

      <button type="button" onClick={() => toggle("like")} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]`} style={like.on ? { color: "var(--accent)" } : undefined} aria-pressed={like.on} aria-label="いいね">
        <svg width="18" height="18" viewBox="0 0 24 24" fill={like.on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-7.5-4.7-9.3-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.3 6c-1.8 4.3-9.3 9-9.3 9Z" /></svg>
        <span>{like.count > 0 ? compact(like.count) : ""}</span>
      </button>

      <button type="button" onClick={() => toggle("dislike")} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--danger)]`} style={dislike.on ? { color: "var(--danger)" } : undefined} aria-pressed={dislike.on} aria-label="良くないね" title="良くないね">
        <svg width="18" height="18" viewBox="0 0 24 24" fill={dislike.on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M12 3s7.5 4.7 9.3 9A5.4 5.4 0 0 1 12 18a5.4 5.4 0 0 1-9.3-6C4.5 7.7 12 3 12 3Z" /></svg>
        <span>{dislike.count > 0 ? compact(dislike.count) : ""}</span>
      </button>

      <button type="button" onClick={() => toggle("bookmark")} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]`} style={bookmark ? { color: "var(--accent)" } : undefined} aria-pressed={bookmark} aria-label="ブックマーク">
        <svg width="18" height="18" viewBox="0 0 24 24" fill={bookmark ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" /></svg>
      </button>

      <button type="button" onClick={share} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]`} aria-label="共有">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="M12 3v12" /><path d="M8 7l4-4 4 4" /></svg>
      </button>

      <button
        type="button"
        onClick={() => router.push(`/compose?quoted=${p.id}`)}
        className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]`}
        aria-label="引用ポスト"
        title="引用ポスト"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16v10H9l-5 4V6Z" /><path d="M9 11h2" /><path d="M13.5 11h2" /></svg>
      </button>

      {p.isMine && (
        <button type="button" onClick={remove} className={`${iconBtn} hover:bg-[var(--bg-hover)] hover:text-[var(--danger)]`} aria-label="削除">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 15h10l1-15" /></svg>
        </button>
      )}
      {shareMsg && <span className="ml-2 text-[12px]" style={{ color: "var(--accent)" }}>{shareMsg}</span>}
    </div>
  );
}
