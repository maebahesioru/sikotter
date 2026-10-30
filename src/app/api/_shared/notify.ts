import prisma from "@/lib/db";

/**
 * 通知を作成する。同一 actor / post / type の通知が24時間以内に既にあれば作らない。
 * 通知の失敗で本体の処理（いいね等）を落とさないため、例外は握りつぶす。
 */
export async function notifyOnce(params: {
  userId: string;
  actorId: string;
  type: string;
  postId?: string | null;
  body?: string | null;
}): Promise<void> {
  const { userId, actorId, type, postId = null, body = null } = params;
  if (userId === actorId) return;
  try {
    const since = new Date(Date.now() - 86400_000);
    const recent = await prisma.notification.findFirst({
      where: { userId, actorId, type, postId, createdAt: { gt: since } },
      select: { id: true },
    });
    if (recent) return;
    await prisma.notification.create({ data: { userId, actorId, type, postId, body } });
  } catch {
    /* 通知は本質的な処理ではないので無視する */
  }
}
