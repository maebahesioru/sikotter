import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { TabLinks } from "@/components/feed/TabLinks";
import { PostList } from "@/components/post/PostList";
import { Avatar } from "@/components/ui/Avatar";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { searchPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

const ROW = "[&>div>article]:border-b [&>div>article]:px-4 [&>div>article]:py-3";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const tab = sp.tab === "users" ? "users" : "posts";
  const viewer = await getCurrentUser();
  const viewerId = viewer?.id ?? null;

  const encoded = encodeURIComponent(q);
  const postsHref = q ? `/search?q=${encoded}&tab=posts` : "/search?tab=posts";
  const usersHref = q ? `/search?q=${encoded}&tab=users` : "/search?tab=users";

  const posts = q && tab === "posts" ? await searchPosts(q, viewerId, 20) : [];
  const users =
    q && tab === "users"
      ? await prisma.user.findMany({
          where: {
            OR: [
              { handle: { contains: q.toLowerCase(), mode: "insensitive" } },
              { displayName: { contains: q, mode: "insensitive" } },
            ],
          },
          orderBy: [{ followers: { _count: "desc" } }, { createdAt: "asc" }],
          take: 10,
          select: { id: true, handle: true, displayName: true, avatarUrl: true, bio: true },
        })
      : [];

  return (
    <div>
      <PageHeader title="検索" subtitle={q ? `「${q}」の検索結果` : undefined}>
        <form action="/search" className="relative mx-4 mb-3">
          <input
            name="q"
            defaultValue={q}
            className="input pl-10"
            placeholder="キーワード・#ハッシュタグ・@ユーザー"
            aria-label="検索"
          />
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-dim)" }}>
            ⌕
          </span>
        </form>
        <TabLinks
          active={tab}
          label="検索対象"
          tabs={[
            { key: "posts", href: postsHref, label: "投稿" },
            { key: "users", href: usersHref, label: "ユーザー" },
          ]}
        />
      </PageHeader>

      {!q ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-bold">キーワードを入力してください</p>
          <p className="mt-1 text-sm muted">本文・ハッシュタグ・ユーザー名から探せます。</p>
        </div>
      ) : tab === "posts" ? (
        <div className={ROW}>
          <PostList posts={posts} empty={`「${q}」に一致するポストはありませんでした。`} />
        </div>
      ) : users.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-bold">該当するユーザーはいません</p>
          <p className="mt-1 text-sm muted">ハンドル名（@）または表示名で検索できます。</p>
        </div>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id} className="border-b" style={{ borderColor: "var(--border)" }}>
              <Link href={`/u/${user.handle}`} className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--bg-hover)]">
                <Avatar name={user.displayName} src={user.avatarUrl} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold">{user.displayName}</span>
                  <span className="block truncate text-[13px] muted">@{user.handle}</span>
                  {user.bio && (
                    <span className="mt-0.5 block overflow-hidden text-[14px] leading-snug" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                      {user.bio}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
