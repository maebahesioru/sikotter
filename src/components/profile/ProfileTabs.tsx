import Link from "next/link";

const TABS = [
  { key: "posts", label: "ポスト" },
  { key: "replies", label: "返信" },
  { key: "media", label: "メディア" },
  { key: "likes", label: "いいね" },
] as const;

export type ProfileTabKey = (typeof TABS)[number]["key"];

export const PROFILE_TAB_KEYS: ProfileTabKey[] = TABS.map((t) => t.key);

export function ProfileTabs({ handle, active }: { handle: string; active: ProfileTabKey }) {
  return (
    <div className="flex border-b" style={{ borderColor: "var(--border)" }} role="tablist" aria-label="プロフィールのタブ">
      {TABS.map((tab) => {
        const on = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={"/u/" + handle + "?tab=" + tab.key}
            role="tab"
            aria-selected={on}
            className="relative flex-1 px-1 py-3 text-center text-[14px] font-bold hover:bg-[var(--bg-hover)]"
            style={{ color: on ? "var(--text)" : "var(--text-dim)" }}
          >
            {tab.label}
            {on && (
              <span className="absolute inset-x-3 bottom-0 h-1 rounded-full" style={{ background: "var(--accent)" }} />
            )}
          </Link>
        );
      })}
    </div>
  );
}
