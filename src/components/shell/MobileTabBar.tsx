import Link from "next/link";
import { NavIcon } from "@/components/shell/NavLink";

const ITEMS = [
  { href: "/", icon: "home" as const, label: "ホーム" },
  { href: "/explore", icon: "search" as const, label: "検索" },
  { href: "/notifications", icon: "bell" as const, label: "通知" },
  { href: "/wallet", icon: "wallet" as const, label: "ウォレット" },
];

export function MobileTabBar() {
  return (
    <nav className="tabbar fixed inset-x-0 bottom-0 z-30 flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] sm:hidden" aria-label="メインナビゲーション">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} className="flex min-w-[56px] flex-col items-center gap-0.5 py-2.5" style={{ color: "var(--text-dim)" }}>
          <NavIcon icon={item.icon} />
          <span className="text-[10px] font-semibold">{item.label}</span>
        </Link>
      ))}
      <Link href="/compose" className="mb-1 flex h-11 w-11 items-center justify-center rounded-full text-2xl" style={{ background: "var(--accent)", color: "#fff" }} aria-label="ポストする">
        +
      </Link>
    </nav>
  );
}
