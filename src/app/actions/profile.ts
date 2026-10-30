"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import {
  HANDLE_CHANGE_COST,
  HANDLE_CHANGE_COOLDOWN_DAYS,
  RESERVED_HANDLES,
  nextHandleChangeAt,
} from "@/lib/users";
import { isValidHandle, normalizeHandle } from "@/lib/utils";

export type FollowActionResult =
  | { ok: true; following: boolean; followers: number }
  | { ok: false; error: string };

export type ProfileFormState = {
  error?: string;
  ok?: boolean;
  message?: string;
  fieldErrors?: { displayName?: string; bio?: string; location?: string; website?: string; avatarUrl?: string; headerUrl?: string };
};

export type HandleFormState = {
  error?: string;
  ok?: boolean;
  message?: string;
};

const LIMITS = { displayName: 30, bio: 160, location: 50, url: 500 } as const;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

async function followersOf(userId: string): Promise<number> {
  return prisma.follow.count({ where: { followingId: userId } });
}

async function revalidateProfiles(...handles: Array<string | null | undefined>): Promise<void> {
  revalidatePath("/");
  revalidatePath("/settings");
  for (const handle of handles) {
    if (handle) {
      revalidatePath("/u/" + handle);
      revalidatePath("/u/" + handle + "/followers");
      revalidatePath("/u/" + handle + "/following");
    }
  }
}

export async function followAction(targetUserId: string): Promise<FollowActionResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "ログインが必要です" };
  if (!targetUserId || me.id === targetUserId) return { ok: false, error: "自分自身はフォローできません" };

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true, handle: true } });
  if (!target) return { ok: false, error: "ユーザーが見つかりません" };

  const existing = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId: me.id, followingId: target.id } },
    select: { id: true },
  });

  if (!existing) {
    try {
      await prisma.follow.create({ data: { followerId: me.id, followingId: target.id } });
    } catch (error) {
      // 二重クリック等でユニーク制約に当たった場合は「すでにフォロー済み」として扱う
      if (!isUniqueViolation(error)) return { ok: false, error: "フォローできませんでした" };
    }
    try {
      const pending = await prisma.notification.findFirst({
        where: { userId: target.id, actorId: me.id, type: "follow", readAt: null },
        select: { id: true },
      });
      if (!pending) {
        await prisma.notification.create({ data: { userId: target.id, actorId: me.id, type: "follow" } });
      }
    } catch {
      /* 通知の失敗はフォロー自体を失敗させない */
    }
  }

  await revalidateProfiles(target.handle, me.handle);
  return { ok: true, following: true, followers: await followersOf(target.id) };
}

export async function unfollowAction(targetUserId: string): Promise<FollowActionResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "ログインが必要です" };
  if (!targetUserId) return { ok: false, error: "ユーザーが見つかりません" };

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true, handle: true } });
  if (!target) return { ok: false, error: "ユーザーが見つかりません" };

  await prisma.follow.deleteMany({ where: { followerId: me.id, followingId: target.id } });
  await prisma.notification
    .deleteMany({ where: { userId: target.id, actorId: me.id, type: "follow", readAt: null } })
    .catch(() => undefined);

  await revalidateProfiles(target.handle, me.handle);
  return { ok: true, following: false, followers: await followersOf(target.id) };
}

function cleanUrl(value: string): { value: string | null; invalid: boolean } {
  const trimmed = value.trim();
  if (!trimmed) return { value: null, invalid: false };
  if (trimmed.length > LIMITS.url) return { value: null, invalid: true };
  if (trimmed.startsWith("/")) return { value: trimmed, invalid: false };
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return { value: null, invalid: true };
    return { value: parsed.toString(), invalid: false };
  } catch {
    return { value: null, invalid: true };
  }
}

export async function updateProfileAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const me = await requireUser();

  const displayName = String(formData.get("displayName") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const website = String(formData.get("website") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  const headerUrl = String(formData.get("headerUrl") ?? "").trim();

  const fieldErrors: NonNullable<ProfileFormState["fieldErrors"]> = {};
  if (displayName.length < 1 || displayName.length > LIMITS.displayName) {
    fieldErrors.displayName = "表示名は1〜" + LIMITS.displayName + "文字で入力してください";
  }
  if (bio.length > LIMITS.bio) {
    fieldErrors.bio = "自己紹介は" + LIMITS.bio + "文字以内で入力してください";
  }
  if (location.length > LIMITS.location) {
    fieldErrors.location = "場所は" + LIMITS.location + "文字以内で入力してください";
  }
  const site = cleanUrl(website);
  if (site.invalid) fieldErrors.website = "ウェブサイトのURLが正しくありません";
  const avatar = cleanUrl(avatarUrl);
  if (avatar.invalid) fieldErrors.avatarUrl = "画像URLが正しくありません";
  const header = cleanUrl(headerUrl);
  if (header.invalid) fieldErrors.headerUrl = "画像URLが正しくありません";

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "入力内容を確認してください", fieldErrors };
  }

  await prisma.user.update({
    where: { id: me.id },
    data: {
      displayName,
      bio,
      location: location || null,
      website: site.value,
      avatarUrl: avatar.value,
      headerUrl: header.value,
    },
  });

  await revalidateProfiles(me.handle);
  return { ok: true, message: "プロフィールを更新しました" };
}

class HandleChangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HandleChangeError";
  }
}

export async function changeHandleAction(_prev: HandleFormState, formData: FormData): Promise<HandleFormState> {
  const me = await requireUser();
  const next = normalizeHandle(String(formData.get("handle") ?? ""));

  if (!isValidHandle(next)) {
    return { error: "IDは3〜15文字の半角英数字とアンダースコア（_）で入力してください" };
  }
  if (RESERVED_HANDLES.has(next)) return { error: "このIDは使用できません" };
  if (next === me.handle) return { error: "現在のIDと同じです" };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: me.id },
        select: { handle: true, balance: true, handleChangedAt: true },
      });
      if (!user) throw new HandleChangeError("ユーザーが見つかりません");

      const availableAt = nextHandleChangeAt(user.handleChangedAt);
      if (availableAt && availableAt.getTime() > Date.now()) {
        const label = availableAt.toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
        throw new HandleChangeError("IDを変更できるのは " + label + " 以降です（前回変更から" + HANDLE_CHANGE_COOLDOWN_DAYS + "日）");
      }
      if (user.balance < HANDLE_CHANGE_COST) {
        throw new HandleChangeError("IDの変更には" + HANDLE_CHANGE_COST + "🪙必要です（現在 " + user.balance + "🪙）");
      }

      const taken = await tx.user.findUnique({ where: { handle: next }, select: { id: true } });
      if (taken) throw new HandleChangeError("このIDは既に使われています");

      const released = await tx.handleSale.findFirst({
        where: { handle: next, status: "open" },
        select: { id: true },
      });
      if (released) throw new HandleChangeError("このIDはハンドル市場に出品中です");

      await tx.pastHandle.create({ data: { userId: me.id, handle: user.handle, reason: "changed" } });

      const balanceAfter = user.balance - HANDLE_CHANGE_COST;
      await tx.user.update({
        where: { id: me.id },
        data: { handle: next, handleChangedAt: new Date(), balance: balanceAfter },
      });
      await tx.walletTransaction.create({
        data: {
          userId: me.id,
          amount: -HANDLE_CHANGE_COST,
          kind: "handle_change",
          memo: "ID変更 @" + user.handle + " → @" + next,
          balanceAfter,
        },
      });

      return { from: user.handle, to: next };
    });

    await revalidateProfiles(result.from, result.to);
    return { ok: true, message: "@" + result.from + " から @" + result.to + " に変更しました（-" + HANDLE_CHANGE_COST + "🪙）" };
  } catch (error) {
    if (error instanceof HandleChangeError) return { error: error.message };
    if (isUniqueViolation(error)) return { error: "このIDは既に使われています" };
    return { error: "IDを変更できませんでした。時間をおいてもう一度お試しください" };
  }
}
