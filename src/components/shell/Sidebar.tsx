import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/shell/Logo";
import { NavLink } from "@/components/shell/NavLink";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { getCurrentUser } from "@/lib/auth";
import { compactNumber } from "@/lib/utils";

export async function Sidebar() {
  const user = await getCurrentUser();
  return (
    <aside className="sticky top-0 hidden h-screen w-[88px] shrink-0 flex-col justify-between px-2 py-3 sm:flex xl:w-[275px] xl:px-3">
      <div className="flex flex-col gap-1">
        <Link href="/" className="mb-2 inline-flex px-2 py-2" aria-label="Sikotter ホーム">
          <Logo />
        </Link>
        <NavLink href="/" icon="home" label="ホーム" exact />
        <NavLink href="/explore" icon="search" label="話題を検索" />
        <NavLink href="/notifications" icon="bell" label="通知" />
        <NavLink href="/wallet" icon="wallet" label="ウォレット" />
        <NavLink href="/market" icon="market" label="ハンドル市場" />
        <NavLink href="/achievements" icon="trophy" label="実績" />
        <NavLink href="/settings" icon="settings" label="設定" />
        {user && <NavLink href={`/u/${user.handle}`} icon="user" label="プロフィール" />}

        <Link href="/compose" className="btn btn-primary mt-4 hidden h-12 w-full text-[16px] sm:flex xl:hidden" aria-label="ポストする">
          +
        </Link>
        <Link href="/compose" className="btn btn-primary mt-4 hidden h-12 w-full text-[16px] xl:flex">
          ポストする
        </Link>
      </div>

      <div className="flex flex-col gap-3 pb-2">
        <div className="hidden xl:block">
          <ThemeToggle />
        </div>
        {user ? (
          <Link href={`/u/${user.handle}`} className="flex items-center gap-3 rounded-full p-2 hover:bg-[var(--bg-hover)]">
            <Avatar name={user.displayName} src={user.avatarUrl} size={40} />
            <span className="hidden min-w-0 flex-col xl:flex">
              <span className="truncate text-[15px] font-bold">{user.displayName}</span>
              <span className="truncate text-[13px]" style={{ color: "var(--text-dim)" }}>@{user.handle}</span>
            </span>
            <span className="ml-auto hidden shrink-0 text-[12px] font-bold xl:block" style={{ color: "var(--text-dim)" }}>
              {compactNumber(user.balance)}🪙
            </span>
          </Link>
        ) : (
          <Link href="/login" className="btn btn-primary w-full">ログイン</Link>
        )}
      </div>
    </aside>
  );
}
