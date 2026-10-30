import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { TabLinks } from "@/components/feed/TabLinks";
import { ComposeBox } from "@/components/post/ComposeBox";
import { PostList } from "@/components/post/PostList";
import { getCurrentUser } from "@/lib/auth";
import { feedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

/** PostCard 側に余白が無いので、この画面でカード外側に余白を付ける。 */
const ROW = "[&>div>article]:border-b [&>div>article]:px-4 [&>div>article]:py-3";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; cursor?: string }>;
}) {
  const sp = await searchParams;
  const tab = sp.tab === "following" ? "following" : "all";
  const cursor = typeof sp.cursor === "string" && sp.cursor.length > 0 ? sp.cursor : null;
  const viewer = await getCurrentUser();
  const needsLogin = tab === "following" && !viewer;

  const rows = needsLogin
    ? []
    : await feedPosts({ viewerId: viewer?.id ?? null, mode: tab, cursor, limit: PAGE_SIZE + 1 });
  const posts = rows.slice(0, PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;
  const nextCursor = hasMore ? (posts[posts.length - 1]?.id ?? null) : null;
  const moreHref = tab === "following" ? `/?tab=following&cursor=${nextCursor}` : `/?cursor=${nextCursor}`;

  return (
    <div>
      <PageHeader title="ホーム">
        <TabLinks
          active={tab}
          tabs={[
            { key: "all", href: "/", label: "おすすめ" },
            { key: "following", href: "/?tab=following", label: "フォロー中" },
          ]}
        />
      </PageHeader>

      {viewer ? (
        <div className="border-b" style={{ borderColor: "var(--border)" }}>
          <ComposeBox me={{ displayName: viewer.displayName, handle: viewer.handle, avatarUrl: viewer.avatarUrl }} />
        </div>
      ) : (
        <section className="border-b px-4 py-4" style={{ borderColor: "var(--border)" }}>
          <p className="text-[15px] font-bold">Sikotter へようこそ</p>
          <p className="mt-1 text-[14px] muted">ログインすると、ポスト・いいね・返信ができます。</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/login" className="btn btn-primary">ログイン</Link>
            <Link href="/register" className="btn btn-outline">新規登録</Link>
          </div>
        </section>
      )}

      {needsLogin ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[16px] font-bold">フォロー中のポストを見るにはログインが必要です</p>
          <p className="mt-1 text-[14px] muted">フォローしている人のポストを時系列で表示します。</p>
          <Link href="/login" className="btn btn-primary mt-4">ログイン</Link>
        </div>
      ) : (
        <>
          <div className={ROW}>
            <PostList posts={posts} empty="最初のポストをしてみましょう。" />
          </div>
          {nextCursor ? (
            <div className="border-t p-4 text-center" style={{ borderColor: "var(--border)" }}>
              <Link href={moreHref} className="link text-[15px] font-bold">もっと見る</Link>
              {cursor && (
                <Link href={tab === "following" ? "/?tab=following" : "/"} className="ml-4 text-[13px] muted hover:underline">
                  先頭に戻る
                </Link>
              )}
            </div>
          ) : (
            cursor && (
              <div className="border-t p-4 text-center text-[13px] muted" style={{ borderColor: "var(--border)" }}>
                これ以上のポストはありません。
                <Link href={tab === "following" ? "/?tab=following" : "/"} className="ml-2 link">先頭に戻る</Link>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
