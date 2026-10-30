"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { extractMentions } from "@/lib/utils";
import { evaluateAchievements, rewardPost } from "@/lib/economy";
import { notifyOnce } from "@/app/api/_shared/notify";
import { rateLimit, retryMessage } from "@/lib/ratelimit";

/** アップロードAPIが返した URL だけを受け付ける。 */
const imageUrl = z
  .string()
  .max(2048)
  .regex(/^\/uploads\/[a-zA-Z0-9_-]{8,64}\.(png|jpg|jpeg|webp|gif)$/, "画像URLが不正です");

const postInput = z.object({
  body: z.string().trim().min(1, "本文を入力してください").max(280, "280文字以内で入力してください"),
  images: z.array(imageUrl).max(4, "画像は4枚までです").default([]),
  parentId: z.string().min(1).nullish(),
  quotedId: z.string().min(1).nullish(),
});

type CreatePostResult = { ok: true; id: string } | { ok: false; error: string };

/** ポストを作成する。返信なら親の返信数、メンション通知、報酬、実績も同時に処理する。 */
export async function createPost(input: unknown): Promise<CreatePostResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  // 連投スパム防止（同一ユーザー 1分あたり15ポスト）
  const limited = rateLimit("post:" + user.id, 15, 60_000);
  if (!limited.ok) return { ok: false, error: retryMessage("ポストの間隔が短すぎます", limited.retryAfter) };

  const parsed = postInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力が不正です" };

  const { body, images, parentId, quotedId } = parsed.data;

  const parent = parentId
    ? await prisma.post.findFirst({ where: { id: parentId, deletedAt: null }, select: { id: true, authorId: true } })
    : null;
  if (parentId && !parent) return { ok: false, error: "返信先のポストが見つかりません" };

  const quoted = quotedId
    ? await prisma.post.findFirst({ where: { id: quotedId, deletedAt: null }, select: { id: true } })
    : null;
  if (quotedId && !quoted) return { ok: false, error: "引用元のポストが見つかりません" };

  const created = await prisma.$transaction(async (tx) => {
    const post = await tx.post.create({
      data: {
        authorId: user.id,
        body,
        images,
        parentId: parent?.id ?? null,
        quotedId: quoted?.id ?? null,
      },
      select: { id: true },
    });
    if (parent) {
      await tx.post.update({ where: { id: parent.id }, data: { replyCount: { increment: 1 } } });
    }
    return post;
  });

  // 投稿自体は既に作成済みなので、通知・報酬・実績の失敗で投稿を失敗にしない
  try {
    const mentions = extractMentions(body);
    if (mentions.length > 0) {
      const targets = await prisma.user.findMany({ where: { handle: { in: mentions } }, select: { id: true } });
      for (const target of targets) {
        await notifyOnce({ userId: target.id, actorId: user.id, type: "mention", postId: created.id, body: body.slice(0, 140) });
      }
    }

    if (parent) {
      await notifyOnce({ userId: parent.authorId, actorId: user.id, type: "reply", postId: created.id });
    }

    await rewardPost(user.id);
    await evaluateAchievements(user.id);
  } catch (error) {
    console.error("[createPost] post-creation side effects failed", error);
  }

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath(`/post/${created.id}`);
  if (parent) revalidatePath(`/post/${parent.id}`);

  return { ok: true, id: created.id };
}

/**
 * 通知ページのマウント後に呼ばれ、未読通知をまとめて既読にする。
 * RSC 描画時ではなくクライアントから呼ぶことで、プリフェッチで早期に既読になるのを防ぐ。
 */
export async function markNotificationsRead(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  try {
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
  } catch (error) {
    console.error("[markNotificationsRead] failed", error);
    return { ok: false };
  }
  return { ok: true };
}
