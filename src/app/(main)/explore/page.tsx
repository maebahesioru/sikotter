import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { PostList } from "@/components/post/PostList";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { postInclude, toPostView } from "@/lib/posts";
import { compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type RawPostView = Parameters<typeof toPostView>[0];
const ROW = "[&>div>article]:border-b [&>div>article]:px-4 [&>div>article]:py-3";

type Trend = { tag: string; count: number };

async function getTrends(): Promise<Trend[]> {
  try {
    const since = new Date(Date.now() - 7 * 86400_000);
    const rows = await prisma.$queryRaw<{ tag: string; count: bigint }[]>`
      SELECT (array_agg(m[1]))[1] AS tag, count(*)::bigint AS count
      FROM "Post", regexp_matches(body, '#([^\\s#]{1,30})', 'g') AS m
      WHERE "deletedAt" IS NULL AND "createdAt" > ${since}
      GROUP BY lower(m[1]) ORDER BY count DESC LIMIT 20
    `;
    return rows.map((row) => ({ tag: row.tag, count: Number(row.count) }));
  } catch {
    return [];
  }
}

export default async function ExplorePage() {
  const viewer = await getCurrentUser();
  const viewerId = viewer?.id ?? null;

  const [trends, hotRows] = await Promise.all([
    getTrends(),
    prisma.post.findMany({
      where: { deletedAt: null, parentId: null },
      include: postInclude(viewerId),
      orderBy: [{ likeCount: "desc" }, { createdAt: "desc" }],
      take: 10,
    }),
  ]);

  const hotPosts = (hotRows as unknown as RawPostView[]).map((row) => toPostView(row, viewerId));

  return (
    <div>
      <PageHeader title="話題を検索">
        <form action="/search" className="relative mx-4 mb-3">
          <input name="q" className="input pl-10" placeholder="検索" aria-label="検索" />
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-dim)" }}>
            ⌕
          </span>
        </form>
      </PageHeader>

      <section className="border-b" style={{ borderColor: "var(--border)" }}>
        <h2 className="px-4 pt-4 text-[19px] font-extrabold">いまどうしてる？</h2>
        <p className="px-4 pb-2 text-[13px] muted">直近7日間のハッシュタグ</p>
        {trends.length === 0 ? (
          <p className="px-4 py-6 text-sm muted">まだトレンドはありません。ハッシュタグ付きでポストしてみましょう。</p>
        ) : (
          <ol>
            {trends.map((trend, index) => (
              <li key={trend.tag}>
                <Link
                  href={`/search?q=${encodeURIComponent("#" + trend.tag)}`}
                  className="flex items-start gap-3 px-4 py-2.5 hover:bg-[var(--bg-hover)]"
                >
                  <span className="w-5 shrink-0 pt-0.5 text-[13px] tabular-nums mute2">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">#{trend.tag}</span>
                    <span className="block text-[13px] muted">{compactNumber(trend.count)}件のポスト</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2 className="px-4 pt-4 text-[19px] font-extrabold">話題のポスト</h2>
        <p className="px-4 pb-2 text-[13px] muted">いいねが多いポスト</p>
        <div className={ROW}>
          <PostList posts={hotPosts} empty="まだポストがありません。" />
        </div>
      </section>
    </div>
  );
}
