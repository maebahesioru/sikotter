import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rewardReaction } from "@/lib/economy";
import { notifyOnce } from "@/app/api/_shared/notify";

export type ReactionKind = "like" | "dislike" | "repost";

type ApplyResult = { added: boolean };

async function readOn(req: Request): Promise<boolean> {
  try {
    const data = (await req.json()) as { on?: unknown } | null;
    if (data && typeof data.on === "boolean") return data.on;
  } catch {
    /* body なしは「付与」として扱う */
  }
  return true;
}

/** いいね / 良くないね / リポストを排他制御しつつ ON/OFF する。 */
async function applyReaction(
  tx: Prisma.TransactionClient,
  kind: ReactionKind,
  userId: string,
  postId: string,
  on: boolean,
): Promise<ApplyResult> {
  if (kind === "like") {
    const mine = await tx.like.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    if (!on) {
      if (!mine) return { added: false };
      await tx.like.delete({ where: { id: mine.id } });
      await tx.post.updateMany({ where: { id: postId, likeCount: { gt: 0 } }, data: { likeCount: { decrement: 1 } } });
      return { added: false };
    }
    if (mine) return { added: false };
    const opposite = await tx.dislike.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    if (opposite) {
      await tx.dislike.delete({ where: { id: opposite.id } });
      await tx.post.updateMany({ where: { id: postId, dislikeCount: { gt: 0 } }, data: { dislikeCount: { decrement: 1 } } });
    }
    await tx.like.create({ data: { userId, postId } });
    await tx.post.update({ where: { id: postId }, data: { likeCount: { increment: 1 } } });
    return { added: true };
  }

  if (kind === "dislike") {
    const mine = await tx.dislike.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    if (!on) {
      if (!mine) return { added: false };
      await tx.dislike.delete({ where: { id: mine.id } });
      await tx.post.updateMany({ where: { id: postId, dislikeCount: { gt: 0 } }, data: { dislikeCount: { decrement: 1 } } });
      return { added: false };
    }
    if (mine) return { added: false };
    const opposite = await tx.like.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    if (opposite) {
      await tx.like.delete({ where: { id: opposite.id } });
      await tx.post.updateMany({ where: { id: postId, likeCount: { gt: 0 } }, data: { likeCount: { decrement: 1 } } });
    }
    await tx.dislike.create({ data: { userId, postId } });
    await tx.post.update({ where: { id: postId }, data: { dislikeCount: { increment: 1 } } });
    return { added: true };
  }

  const mine = await tx.repost.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
  if (!on) {
    if (!mine) return { added: false };
    await tx.repost.delete({ where: { id: mine.id } });
    await tx.post.updateMany({ where: { id: postId, repostCount: { gt: 0 } }, data: { repostCount: { decrement: 1 } } });
    return { added: false };
  }
  if (mine) return { added: false };
  await tx.repost.create({ data: { userId, postId } });
  await tx.post.update({ where: { id: postId }, data: { repostCount: { increment: 1 } } });
  return { added: true };
}

/** 現在のカウントと自分の状態を読む（楽観更新の補正に使う）。 */
async function currentState(kind: ReactionKind, userId: string, postId: string): Promise<{ count: number; on: boolean }> {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { likeCount: true, dislikeCount: true, repostCount: true },
  });
  const count = !post ? 0 : kind === "like" ? post.likeCount : kind === "dislike" ? post.dislikeCount : post.repostCount;
  if (kind === "like") {
    const row = await prisma.like.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    return { count, on: Boolean(row) };
  }
  if (kind === "dislike") {
    const row = await prisma.dislike.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
    return { count, on: Boolean(row) };
  }
  const row = await prisma.repost.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } });
  return { count, on: Boolean(row) };
}

/** POST /api/posts/[id]/{like,dislike,repost} の本体。 */
export async function toggleReaction(req: Request, kind: ReactionKind, postId: string): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "ログインが必要です" }, { status: 401 });

  const on = await readOn(req);
  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { id: true, authorId: true },
  });
  if (!post) return Response.json({ error: "ポストが見つかりません" }, { status: 404 });

  let added = false;
  try {
    // like / dislike の排他を同時実行でも守るため直列化可能で実行する
    const result = await prisma.$transaction((tx) => applyReaction(tx, kind, user.id, post.id, on), {
      isolationLevel: "Serializable",
    });
    added = result.added;
  } catch {
    // 二重送信でユニーク制約に当たった場合など。カウントは下で読み直す。
    added = false;
  }

  if (added) {
    await notifyOnce({ userId: post.authorId, actorId: user.id, type: kind, postId: post.id });
    if (kind !== "repost") {
      try {
        await rewardReaction(post.authorId, kind, true);
      } catch (error) {
        console.error("[reaction] rewardReaction failed", error);
      }
    }
  }

  return Response.json(await currentState(kind, user.id, post.id));
}

/** POST /api/posts/[id]/bookmark の本体。カウント・通知は持たない。 */
export async function toggleBookmark(req: Request, postId: string): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "ログインが必要です" }, { status: 401 });

  const on = await readOn(req);
  const post = await prisma.post.findFirst({ where: { id: postId, deletedAt: null }, select: { id: true } });
  if (!post) return Response.json({ error: "ポストが見つかりません" }, { status: 404 });

  try {
    await prisma.$transaction(async (tx) => {
      const mine = await tx.bookmark.findUnique({ where: { userId_postId: { userId: user.id, postId: post.id } }, select: { id: true } });
      if (on && !mine) await tx.bookmark.create({ data: { userId: user.id, postId: post.id } });
      if (!on && mine) await tx.bookmark.delete({ where: { id: mine.id } });
    });
  } catch {
    /* 二重送信は無視 */
  }

  const row = await prisma.bookmark.findUnique({ where: { userId_postId: { userId: user.id, postId: post.id } }, select: { id: true } });
  return Response.json({ on: Boolean(row) });
}
