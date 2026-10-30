import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/feed/PageHeader";
import { ComposeBox } from "@/components/post/ComposeBox";
import { TipButton } from "@/components/economy/TipButton";
import { PostCard } from "@/components/post/PostCard";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { postById, postInclude, repliesOf, toPostView, type PostView } from "@/lib/posts";

export const dynamic = "force-dynamic";

type RawPostView = Parameters<typeof toPostView>[0];

/** PostCard 側に余白が無いので、この画面の最上位カードにだけ余白を付ける。 */
const ROW = "[&>article]:border-b [&>article]:px-4 [&>article]:py-3";

const SNIPPET_LIMIT = 80;

/** 投稿本文の先頭80字と投稿者名でタイトル/説明を作る。無ければ共通メタデータに任せる。 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const post = await prisma.post
    .findFirst({
      where: { id, deletedAt: null },
      select: {
        body: true,
        images: true,
        author: { select: { displayName: true, handle: true, avatarUrl: true } },
      },
    })
    .catch(() => null);

  if (!post) return { title: "ポストが見つかりません", robots: { index: false, follow: false } };

  const snippet = post.body.replace(/\s+/g, " ").trim().slice(0, SNIPPET_LIMIT) || "本文なし";
  const title = `${post.author.displayName}: ${snippet}`;
  const description = `${post.author.displayName}（@${post.author.handle}）のポスト: ${snippet}`;
  const image = post.images[0] ?? post.author.avatarUrl ?? null;
  const url = `/post/${id}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      images: image ? [{ url: image, alt: `${post.author.displayName}の画像` }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const viewerId = viewer?.id ?? null;

  const post = await postById(id, viewerId);
  if (!post) notFound();

  const ancestors: PostView[] = [];
  let ancestorId = post.parentId;
  for (let depth = 0; depth < 2 && ancestorId; depth += 1) {
    const ancestor = await postById(ancestorId, viewerId);
    if (!ancestor) break;
    ancestors.unshift(ancestor);
    ancestorId = ancestor.parentId;
  }

  const replies = await repliesOf(post.id, viewerId, 50);
  const replyIds = replies.map((reply) => reply.id);
  const childRows = replyIds.length
    ? await prisma.post.findMany({
        where: { parentId: { in: replyIds }, deletedAt: null },
        include: postInclude(viewerId),
        orderBy: { createdAt: "asc" },
        take: 120,
      })
    : [];

  const childrenByParent = new Map<string, PostView[]>();
  for (const row of childRows as unknown as RawPostView[]) {
    const view = toPostView(row, viewerId);
    if (!view.parentId) continue;
    const list = childrenByParent.get(view.parentId) ?? [];
    list.push(view);
    childrenByParent.set(view.parentId, list);
  }

  return (
    <div>
      <PageHeader title="ポスト" subtitle={`@${post.author.handle}`} back="/" />

      {ancestors.length > 0 && (
        <section className="border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
          <p className="mb-2 text-[12px] font-bold mute2">返信先</p>
          <div className="space-y-2">
            {ancestors.map((ancestor) => (
              <PostCard key={ancestor.id} post={ancestor} quote />
            ))}
          </div>
        </section>
      )}

      <div className={ROW}>
        <PostCard post={post} threadLine={replies.length > 0} />
      </div>

      {viewer && !post.isMine && (
        <section className="border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
          <p className="mb-2 text-[13px] font-bold">
            🪙 チップを送る <span className="muted font-normal">（{post.author.displayName} に投げ銭）</span>
          </p>
          <TipButton postId={post.id} />
        </section>
      )}

      <div className="border-b" style={{ borderColor: "var(--border)" }}>
        {viewer ? (
          <ComposeBox
            me={{ displayName: viewer.displayName, handle: viewer.handle, avatarUrl: viewer.avatarUrl }}
            parentId={post.id}
            placeholder={`@${post.author.handle} に返信`}
          />
        ) : (
          <p className="px-4 py-4 text-[14px] muted">
            返信するには
            <Link href="/login" className="link">ログイン</Link>
            が必要です。
          </p>
        )}
      </div>

      {replies.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-bold">まだ返信はありません</p>
          <p className="mt-1 text-sm muted">最初の返信を書いてみましょう。</p>
        </div>
      ) : (
        <div>
          {replies.map((reply) => {
            const children = childrenByParent.get(reply.id) ?? [];
            return (
              <div key={reply.id}>
                <div className={ROW}>
                  <PostCard post={reply} threadLine={children.length > 0} />
                </div>
                {children.map((child) => (
                  <div key={child.id} className={`ml-7 border-l sm:ml-10 ${ROW}`}>
                    <PostCard post={child} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
