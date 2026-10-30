import Link from "next/link";
import { MarkNotificationsRead } from "@/components/feed/MarkNotificationsRead";
import { PageHeader } from "@/components/feed/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const META: Record<string, { icon: string; color: string; text: string }> = {
  like: { icon: "♥", color: "var(--accent)", text: "があなたのポストにいいねしました" },
  dislike: { icon: "✖", color: "var(--danger)", text: "があなたのポストに良くないねしました" },
  repost: { icon: "⇄", color: "var(--good)", text: "があなたのポストをリポストしました" },
  reply: { icon: "💬", color: "var(--accent)", text: "があなたに返信しました" },
  follow: { icon: "＋", color: "var(--accent)", text: "があなたをフォローしました" },
  mention: { icon: "@", color: "var(--warn)", text: "があなたをメンションしました" },
  achievement: { icon: "★", color: "var(--warn)", text: "実績を解除しました" },
  tip: { icon: "🪙", color: "var(--good)", text: "がチップを送りました" },
  handle_sold: { icon: "🏷", color: "var(--warn)", text: "があなたのハンドルを購入しました" },
};

const FALLBACK = { icon: "•", color: "var(--text-dim)", text: "新しい通知があります" };

export default async function NotificationsPage() {
  const user = await requireUser();

  const rows = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { actor: { select: { id: true, handle: true, displayName: true, avatarUrl: true } } },
  });

  // 未読ハイライトは取得時点の状態で描画し、既読化はクライアントのマウント後に行う
  const unread = new Set(rows.filter((row) => row.readAt === null).map((row) => row.id));

  const postIds = Array.from(new Set(rows.map((row) => row.postId).filter((id): id is string => Boolean(id))));
  const posts = postIds.length
    ? await prisma.post.findMany({ where: { id: { in: postIds } }, select: { id: true, body: true } })
    : [];
  const bodyById = new Map(posts.map((post) => [post.id, post.body]));

  return (
    <div>
      <PageHeader title="通知" />
      {unread.size > 0 && <MarkNotificationsRead />}

      {rows.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-bold">通知はまだありません</p>
          <p className="mt-1 text-sm muted">ポストやいいねが届くとここに表示されます。</p>
        </div>
      ) : (
        <ul>
          {rows.map((row) => {
            const meta = META[row.type] ?? FALLBACK;
            const isUnread = unread.has(row.id);
            const snippet = row.postId ? bodyById.get(row.postId) ?? "" : "";
            const href = row.postId ? `/post/${row.postId}` : row.actor ? `/u/${row.actor.handle}` : "/";
            return (
              <li key={row.id} style={isUnread ? { background: "var(--accent-weak)" } : undefined}>
                <Link href={href} className="flex gap-3 px-4 py-3 hover:bg-[var(--bg-hover)]">
                  <span
                    className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px]"
                    style={{ background: "var(--bg-elev2)", color: meta.color }}
                    aria-hidden="true"
                  >
                    {meta.icon}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {row.actor && <Avatar name={row.actor.displayName} src={row.actor.avatarUrl} size={28} />}
                      <span className="min-w-0 text-[14px] leading-snug">
                        {row.actor ? (
                          <>
                            <b className="font-bold">{row.actor.displayName}</b>
                            <span className="muted"> {meta.text}</span>
                          </>
                        ) : (
                          <span className="font-bold">{row.type === "achievement" ? "実績" : "Sikotter"}</span>
                        )}
                      </span>
                    </span>

                    {row.body && (row.type === "achievement" || row.type === "tip" || row.type === "handle_sold") && (
                      <span className="mt-1 block truncate text-[14px] font-bold">{row.body}</span>
                    )}
                    {snippet && (
                      <span className="mt-1 block truncate text-[13px] muted">{snippet}</span>
                    )}
                    <span className="mt-1 block text-[12px] mute2">{relativeTime(row.createdAt)}</span>
                  </span>

                  {isUnread && (
                    <span className="mt-3 h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--accent)" }}>
                      <span className="sr-only">未読</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
