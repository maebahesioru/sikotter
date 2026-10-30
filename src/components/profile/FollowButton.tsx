"use client";

import Link from "next/link";
import { useState } from "react";
import { followAction, unfollowAction } from "@/app/actions/profile";
import { compactNumber } from "@/lib/utils";

export function FollowButton({
  targetUserId,
  initialFollowing,
  initialFollowers,
  isLoggedIn,
  size = "md",
  showCount = false,
}: {
  targetUserId: string;
  initialFollowing: boolean;
  initialFollowers?: number;
  isLoggedIn: boolean;
  size?: "sm" | "md";
  showCount?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [followers, setFollowers] = useState(initialFollowers ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pad = size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-5 py-2 text-[14px]";

  if (!isLoggedIn) {
    return (
      <Link href="/login" className={"btn btn-primary " + pad} aria-label="フォローするにはログイン">
        フォロー
      </Link>
    );
  }

  async function toggle() {
    if (busy) return;
    const next = !following;
    setBusy(true);
    setError("");
    setFollowing(next);
    setFollowers((n) => Math.max(0, n + (next ? 1 : -1)));
    try {
      const result = next ? await followAction(targetUserId) : await unfollowAction(targetUserId);
      if (result.ok) {
        setFollowing(result.following);
        setFollowers(result.followers);
      } else {
        setFollowing(!next);
        setFollowers((n) => Math.max(0, n + (next ? -1 : 1)));
        setError(result.error);
      }
    } catch {
      setFollowing(!next);
      setError("通信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={following}
        className={"btn " + pad + " " + (following ? "btn-outline" : "btn-primary")}
      >
        {showCount && followers > 0 ? compactNumber(followers) + " " : ""}
        {following ? "フォロー中" : "フォロー"}
      </button>
      {error && (
        <span className="text-[11px]" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      )}
    </div>
  );
}
