import Link from "next/link";

export type TabLink = { key: string; href: string; label: string };

/** ホーム / 検索 などで使うタブ。サーバーコンポーネントから描画する。 */
export function TabLinks({ tabs, active, label = "表示切替" }: { tabs: TabLink[]; active: string; label?: string }) {
  return (
    <nav className="flex" aria-label={label}>
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className="relative flex min-w-0 flex-1 items-center justify-center px-2 py-3 text-[15px] transition-colors hover:bg-[var(--bg-hover)]"
            style={{ fontWeight: isActive ? 800 : 500, color: isActive ? "var(--text)" : "var(--text-dim)" }}
          >
            <span className="truncate">{tab.label}</span>
            {isActive && (
              <span className="absolute bottom-0 h-[3px] w-12 rounded-full" style={{ background: "var(--accent)" }} />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
