import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import prisma from "@/lib/db";
import { compactNumber } from "@/lib/utils";

async function getTrends() {
  try {
    const since = new Date(Date.now() - 7 * 86400_000);
    const rows = await prisma.$queryRaw<{ tag: string; count: bigint }[]>`
      SELECT (array_agg(m[1]))[1] AS tag, count(*)::bigint AS count
      FROM "Post", regexp_matches(body, '#([^\\s#]{1,30})', 'g') AS m
      WHERE "deletedAt" IS NULL AND "createdAt" > ${since}
      GROUP BY lower(m[1]) ORDER BY count DESC LIMIT 6
    `;
    return rows.map((r) => ({ tag: r.tag, count: Number(r.count) }));
  } catch {
    return [];
  }
}

async function getSuggestions() {
  try {
    return await prisma.user.findMany({
      orderBy: [{ followers: { _count: "desc" } }, { createdAt: "asc" }],
      take: 3,
      select: { id: true, handle: true, displayName: true, avatarUrl: true, bio: true },
    });
  } catch {
    return [];
  }
}

export async function RightRail() {
  const [trends, users] = await Promise.all([getTrends(), getSuggestions()]);
  return (
    <aside className="sticky top-0 hidden h-screen w-[330px] shrink-0 flex-col gap-4 overflow-y-auto py-3 pr-3 lg:flex">
      <form action="/search" className="relative">
        <input name="q" className="input pl-10" placeholder="検索" aria-label="検索" />
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-dim)" }}>⌕</span>
      </form>

      <section className="panel">
        <h2 className="px-4 pt-3 text-[19px] font-extrabold">いまどうしてる？</h2>
        <ul className="mt-1">
          {trends.length === 0 && <li className="px-4 py-3 text-sm muted">まだトレンドはありません</li>}
          {trends.map((t) => (
            <li key={t.tag}>
              <Link href={`/search?q=${encodeURIComponent("#" + t.tag)}`} className="block px-4 py-2.5 hover:bg-[var(--bg-hover)]">
                <div className="text-[13px] muted">トレンド</div>
                <div className="text-[15px] font-bold">#{t.tag}</div>
                <div className="text-[13px] muted">{compactNumber(t.count)}件のポスト</div>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/explore" className="block px-4 py-3 text-[15px] link">もっと見る</Link>
      </section>

      <section className="panel">
        <h2 className="px-4 pt-3 text-[19px] font-extrabold">おすすめユーザー</h2>
        <ul className="mt-1">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/u/${u.handle}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--bg-hover)]">
                <Avatar name={u.displayName} src={u.avatarUrl} size={40} />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold">{u.displayName}</span>
                  <span className="block truncate text-[13px] muted">@{u.handle}</span>
                </span>
              </Link>
            </li>
          ))}
          {users.length === 0 && <li className="px-4 py-3 text-sm muted">まだユーザーがいません</li>}
        </ul>
      </section>

      <section className="panel px-4 py-3">
        <div className="mb-1 text-[11px] font-bold uppercase tracking-wide mute2">広告</div>
        <p className="text-[14px] font-bold">ここに広告が入ります</p>
        <p className="mt-1 text-[13px] muted">Sikotter は広告枠を自前で用意しています。広告の掲載は管理者まで。</p>
      </section>

      <footer className="px-1 pb-10 text-[12px] muted">
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          <Link href="/terms" className="hover:underline">利用規約</Link>
          <Link href="/privacy" className="hover:underline">プライバシー</Link>
          <Link href="/about" className="hover:underline">Sikotterとは</Link>
        </div>
        <div className="mt-2">© 2025-2026 Sikotter</div>
      </footer>
    </aside>
  );
}
