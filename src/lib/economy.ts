import prisma from "@/lib/db";

/**
 * 経済システム（シコイン 🪙）
 * 残高は User.balance。取引は WalletTransaction に記録する。
 * creditLimit を超えない範囲で残高マイナス（掛け）を許す。
 */

export const CURRENCY = "🪙";

export const economyConfig = {
  /** 参加祝い */
  signupBonus: 300,
  /** ポスト1件あたりの獲得 */
  postReward: 2,
  /** もらった「いいね」1件あたりの獲得 */
  likeReward: 1,
  /** もらった「良くないね」1件あたりの減算 */
  dislikePenalty: 1,
  /** 1日あたりのポスト報酬上限 */
  dailyPostRewardCap: 40,
  /** 掛けの初期与信枠 */
  defaultCreditLimit: 100,
  /** ハンドル売買の手数料率 */
  handleMarketFeeRate: 0.1,
};

export type LedgerResult = { ok: true; balanceAfter: number } | { ok: false; error: string };

/**
 * 残高を増減する。amount が負なら減算。
 * allowedOverdraft は creditLimit までマイナスを許すかどうか。
 */
export async function applyLedger(params: {
  userId: string;
  amount: number;
  kind: string;
  memo?: string;
  allowedOverdraft?: boolean;
}): Promise<LedgerResult> {
  const { userId, amount, kind, memo = "", allowedOverdraft = true } = params;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { balance: true, creditLimit: true } });
  if (!user) return { ok: false, error: "ユーザーが存在しません" };
  const next = user.balance + amount;
  const floor = allowedOverdraft ? -Math.max(0, user.creditLimit) : 0;
  if (next < floor) return { ok: false, error: amount < 0 ? "残高が足りません（掛け枠を超えています）" : "残高が不正です" };
  const updated = await prisma.user.update({ where: { id: userId }, data: { balance: next }, select: { balance: true } });
  await prisma.walletTransaction.create({ data: { userId, amount, kind, memo, balanceAfter: updated.balance } });
  return { ok: true, balanceAfter: updated.balance };
}

/** ポスト作成時の報酬。1日の上限つき。 */
export async function rewardPost(userId: string): Promise<void> {
  const since = new Date(Date.now() - 86400_000);
  const today = await prisma.walletTransaction.count({ where: { userId, kind: "post_reward", createdAt: { gt: since } } });
  if (today * economyConfig.postReward >= economyConfig.dailyPostRewardCap) return;
  await applyLedger({ userId, amount: economyConfig.postReward, kind: "post_reward", memo: "ポスト報酬" }).catch(() => undefined);
}

/** いいね/良くないねを受け取ったときに作者へ反映。 */
export async function rewardReaction(authorId: string, kind: "like" | "dislike", on: boolean): Promise<void> {
  const amount = kind === "like" ? economyConfig.likeReward : -economyConfig.dislikePenalty;
  if (!on) return;
  await applyLedger({ userId: authorId, amount, kind: `reaction_${kind}`, memo: kind === "like" ? "いいね報酬" : "良くないね減算" }).catch(() => undefined);
}

/** 掛け（credit）の与信枠を広げる。返済実績などで呼ぶ。 */
export async function raiseCreditLimit(userId: string, newLimit: number): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { creditLimit: Math.max(0, Math.min(newLimit, 5000)) } });
}

/** 実績の判定と付与。呼ぶのは各アクション後。 */
export async function evaluateAchievements(userId: string): Promise<string[]> {
  const [postCount, followers, likesReceived, sales, user] = await Promise.all([
    prisma.post.count({ where: { authorId: userId, deletedAt: null } }),
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.post.aggregate({ where: { authorId: userId }, _sum: { likeCount: true } }),
    prisma.handleSale.count({ where: { sellerId: userId, status: "sold" } }),
    prisma.user.findUnique({ where: { id: userId }, select: { balance: true, creditLimit: true } }),
  ]);
  const likes = likesReceived._sum.likeCount ?? 0;
  const earned: string[] = [];
  if (postCount >= 1) earned.push("first_post");
  if (postCount >= 10) earned.push("posts_10");
  if (postCount >= 100) earned.push("posts_100");
  if (followers >= 10) earned.push("followers_10");
  if (followers >= 100) earned.push("followers_100");
  if (likes >= 100) earned.push("likes_100");
  if (sales >= 1) earned.push("handle_sold");
  if (user && user.balance > 0 && user.creditLimit > 0) earned.push("debt_free");
  const unlocked: string[] = [];
  for (const key of earned) {
    const exists = await prisma.achievement.findUnique({ where: { key } });
    if (!exists) continue;
    const have = await prisma.userAchievement.findUnique({ where: { userId_achievementKey: { userId, achievementKey: key } } });
    if (have) continue;
    await prisma.userAchievement.create({ data: { userId, achievementKey: key } });
    unlocked.push(key);
  }
  return unlocked;
}
