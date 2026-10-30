import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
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

/** チップ・ハンドル価格の入力範囲（サーバー側の最終防衛線）。 */
export const economyLimits = {
  tipMin: 1,
  tipMax: 1000,
  handlePriceMin: 100,
  handlePriceMax: 100000,
} as const;

export type LedgerResult = { ok: true; balanceAfter: number } | { ok: false; error: string };

type Tx = Prisma.TransactionClient;

/** 想定内の失敗。トランザクションを巻き戻すために throw する。 */
class EconomyError extends Error {}

/** トランザクション内で残高と取引履歴を更新する。 */
async function ledgerInTx(
  tx: Tx,
  params: { userId: string; amount: number; kind: string; memo?: string; allowedOverdraft?: boolean },
): Promise<LedgerResult> {
  const { userId, amount, kind, memo = "", allowedOverdraft = true } = params;
  if (!Number.isInteger(amount)) return { ok: false, error: "金額は整数で指定してください" };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { balance: true, creditLimit: true } });
    if (!user) return { ok: false, error: "ユーザーが存在しません" };
    const next = user.balance + amount;
    // 減算のときだけ下限を見る（返済のようにマイナス残高を戻す加算はここを通さない）。
    if (amount < 0) {
      const floor = allowedOverdraft ? -Math.max(0, user.creditLimit) : 0;
      if (next < floor) return { ok: false, error: "残高が足りません（掛け枠を超えています）" };
    }
    // 読んだときと同じ残高のときだけ書き込む（同時実行による二重加算を防ぐ）。
    const updated = await tx.user.updateMany({ where: { id: userId, balance: user.balance }, data: { balance: next } });
    if (updated.count === 1) {
      await tx.walletTransaction.create({ data: { userId, amount, kind, memo, balanceAfter: next } });
      return { ok: true, balanceAfter: next };
    }
  }
  return { ok: false, error: "残高の更新に失敗しました。もう一度お試しください" };
}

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
  return prisma.$transaction((tx) => ledgerInTx(tx, params));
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
  await applyLedger({ userId: authorId, amount, kind: "reaction_" + kind, memo: kind === "like" ? "いいね報酬" : "良くないね減算" }).catch(() => undefined);
}

/** 掛け（credit）の与信枠を広げる。返済実績などで呼ぶ。 */
export async function raiseCreditLimit(userId: string, newLimit: number): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { creditLimit: Math.max(0, Math.min(newLimit, 5000)) } });
}

/** 手数料を差し引いた売却手取りを返す。 */
export function handlePayout(price: number): { fee: number; payout: number } {
  const safe = Math.max(0, Math.trunc(price));
  const fee = Math.floor(safe * economyConfig.handleMarketFeeRate);
  return { fee, payout: safe - fee };
}

/** 取引履歴の表示名。未知の種別はそのまま出す。 */
const KIND_LABELS: Record<string, string> = {
  signup_bonus: "参加祝い",
  post_reward: "ポスト報酬",
  reaction_like: "いいね報酬",
  reaction_dislike: "良くないね減算",
  tip_sent: "チップ送付",
  tip_received: "チップ受領",
  handle_buy: "ハンドル購入",
  handle_sold: "ハンドル売却",
  repay: "掛けの返済",
  admin: "運営調整",
};

export function kindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? kind;
}

/**
 * ポストにチップ（投げ銭）を送る。送り手は掛け不可。
 * 送付・受領・通知を1トランザクションで処理し、失敗時は全巻き戻し（補償）。
 */
export async function tipPost(params: { fromUserId: string; postId: string; amount: number }): Promise<LedgerResult> {
  const amount = Math.trunc(Number(params.amount));
  if (!Number.isFinite(amount) || amount < economyLimits.tipMin || amount > economyLimits.tipMax) {
    return {
      ok: false,
      error: "チップは" + economyLimits.tipMin + "〜" + economyLimits.tipMax.toLocaleString("ja-JP") + CURRENCY + "で送れます",
    };
  }
  const post = await prisma.post.findFirst({
    where: { id: params.postId, deletedAt: null },
    select: { id: true, authorId: true },
  });
  if (!post) return { ok: false, error: "ポストが見つかりません" };
  if (post.authorId === params.fromUserId) return { ok: false, error: "自分のポストにはチップを送れません" };

  try {
    return await prisma.$transaction(async (tx) => {
      const sent = await ledgerInTx(tx, {
        userId: params.fromUserId,
        amount: -amount,
        kind: "tip_sent",
        memo: "ポストへのチップ",
        allowedOverdraft: false,
      });
      if (!sent.ok) throw new EconomyError(sent.error);

      const received = await ledgerInTx(tx, {
        userId: post.authorId,
        amount,
        kind: "tip_received",
        memo: "チップが届きました",
      });
      if (!received.ok) throw new EconomyError("受け取り側の残高を更新できませんでした");

      await tx.notification.create({
        data: {
          userId: post.authorId,
          actorId: params.fromUserId,
          type: "tip",
          postId: post.id,
          body: amount.toLocaleString("ja-JP") + CURRENCY + " のチップが届きました",
        },
      });
      return { ok: true as const, balanceAfter: sent.balanceAfter };
    });
  } catch (error) {
    return { ok: false, error: error instanceof EconomyError ? error.message : "チップを送れませんでした" };
  }
}

export type ListingResult = { ok: true; saleId: string } | { ok: false; error: string };

/** 自分のハンドルを売りに出す。1人1件まで（出品中があるときはエラー）。 */
export async function listHandle(params: { userId: string; price: number }): Promise<ListingResult> {
  const price = Math.trunc(Number(params.price));
  if (!Number.isFinite(price) || price < economyLimits.handlePriceMin || price > economyLimits.handlePriceMax) {
    return {
      ok: false,
      error:
        "価格は" +
        economyLimits.handlePriceMin.toLocaleString("ja-JP") +
        "〜" +
        economyLimits.handlePriceMax.toLocaleString("ja-JP") +
        CURRENCY +
        "で指定してください",
    };
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: params.userId }, select: { id: true, handle: true } });
    if (!user) return { ok: false as const, error: "ユーザーが存在しません" };

    const mine = await tx.handleSale.findFirst({ where: { sellerId: user.id, status: "open" }, select: { id: true } });
    if (mine) return { ok: false as const, error: "すでに出品中のハンドルがあります。取り消してから出品してください" };

    const taken = await tx.handleSale.findFirst({ where: { handle: user.handle, status: "open" }, select: { id: true } });
    if (taken) return { ok: false as const, error: "このハンドルはすでに出品されています" };

    const sale = await tx.handleSale.create({
      data: { handle: user.handle, sellerId: user.id, price, status: "open" },
      select: { id: true },
    });
    return { ok: true as const, saleId: sale.id };
  });
}

/** 出品を取り消す。出品中（status=open）の自分の出品だけ。 */
export async function cancelListing(params: { userId: string; saleId: string }): Promise<{ ok: boolean; error?: string }> {
  const result = await prisma.handleSale.updateMany({
    where: { id: params.saleId, sellerId: params.userId, status: "open" },
    data: { status: "cancelled" },
  });
  if (result.count !== 1) return { ok: false, error: "出品中のハンドルが見つかりません" };
  return { ok: true };
}

/** 空いている仮ハンドル（u＋8桁）を1つ確保する。 */
async function uniqueTempHandle(tx: Tx): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = "u" + randomInt(10_000_000, 100_000_000);
    const exists = await tx.user.findUnique({ where: { handle: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  throw new EconomyError("空きハンドルを確保できませんでした。少し待ってからやり直してください");
}

export type BuyHandleResult = { ok: true; handle: string; price: number } | { ok: false; error: string };

/**
 * 出品中のハンドルを購入する。
 * status='open' を条件にした updateMany の count で二重購入を排他し、ハンドル移動は同一トランザクション。
 */
export async function buyHandle(params: { buyerId: string; saleId: string }): Promise<BuyHandleResult> {
  const sale = await prisma.handleSale.findUnique({
    where: { id: params.saleId },
    include: { seller: { select: { id: true, handle: true } } },
  });
  if (!sale) return { ok: false, error: "出品が見つかりません" };
  if (sale.status !== "open") return { ok: false, error: "この出品はすでに取引済み、または取り消されています" };
  if (sale.sellerId === params.buyerId) return { ok: false, error: "自分の出品は購入できません" };
  if (sale.seller.handle !== sale.handle) {
    await prisma.handleSale.updateMany({ where: { id: sale.id, status: "open" }, data: { status: "cancelled" } });
    return { ok: false, error: "売り手のハンドルがすでに変わっているため、この出品は成立しません（出品を取り下げました）" };
  }

  const { fee, payout } = handlePayout(sale.price);

  try {
    const result = await prisma.$transaction(async (tx) => {
      // ここが排他の要。open のままのときだけ sold に遷移できる。
      const claimed = await tx.handleSale.updateMany({
        where: { id: sale.id, status: "open" },
        data: { status: "sold", buyerId: params.buyerId, soldAt: new Date() },
      });
      if (claimed.count !== 1) throw new EconomyError("この出品はすでに取引されています");

      const buyer = await tx.user.findUnique({ where: { id: params.buyerId }, select: { id: true, handle: true } });
      if (!buyer) throw new EconomyError("購入者が見つかりません");
      const seller = await tx.user.findUnique({ where: { id: sale.sellerId }, select: { id: true, handle: true } });
      if (!seller) throw new EconomyError("売り手が見つかりません");
      if (seller.handle !== sale.handle) throw new EconomyError("売り手のハンドルがすでに変わっているため、この出品は成立しません");

      // 購入者は掛け不可（残高が足りないときは失敗）。
      const paid = await ledgerInTx(tx, {
        userId: buyer.id,
        amount: -sale.price,
        kind: "handle_buy",
        memo: "@" + sale.handle + " を購入",
        allowedOverdraft: false,
      });
      if (!paid.ok) throw new EconomyError(paid.error);

      const earned = await ledgerInTx(tx, {
        userId: seller.id,
        amount: payout,
        kind: "handle_sold",
        memo: "@" + sale.handle + " の売却（手数料 " + fee + CURRENCY + "）",
      });
      if (!earned.ok) throw new EconomyError(earned.error);

      // 売り手のハンドルを仮のものに退避してから買い手へ付け替える（unique 制約のため順序が重要）。
      const tempHandle = await uniqueTempHandle(tx);
      await tx.pastHandle.create({ data: { handle: sale.handle, userId: seller.id, reason: "sold" } });
      await tx.user.update({ where: { id: seller.id }, data: { handle: tempHandle, handleChangedAt: new Date() } });

      await tx.pastHandle.create({ data: { handle: buyer.handle, userId: buyer.id, reason: "changed" } });
      await tx.user.update({ where: { id: buyer.id }, data: { handle: sale.handle, handleChangedAt: new Date() } });

      // 買い手の旧ハンドルの出品は無効になるので取り下げる。
      await tx.handleSale.updateMany({ where: { sellerId: buyer.id, status: "open" }, data: { status: "cancelled" } });

      await tx.notification.create({
        data: {
          userId: seller.id,
          actorId: buyer.id,
          type: "handle_sold",
          body:
            "@" +
            sale.handle +
            " が " +
            sale.price.toLocaleString("ja-JP") +
            CURRENCY +
            " で売れました。手数料 " +
            fee.toLocaleString("ja-JP") +
            CURRENCY +
            " を差し引いた " +
            payout.toLocaleString("ja-JP") +
            CURRENCY +
            " が入金されました",
        },
      });

      return { ok: true as const, handle: sale.handle, price: sale.price };
    });

    // 実績（handle_sold）はコミット後に評価する。
    await evaluateAchievements(sale.sellerId).catch(() => []);
    return result;
  } catch (error) {
    return { ok: false, error: error instanceof EconomyError ? error.message : "購入処理に失敗しました" };
  }
}

export type CreditStatus = { balance: number; creditLimit: number; debt: number; available: number };

/** 残高・掛け枠・借金・利用可能額を返す。 */
export async function creditStatus(userId: string): Promise<CreditStatus | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { balance: true, creditLimit: true } });
  if (!user) return null;
  const debt = user.balance < 0 ? -user.balance : 0;
  return { balance: user.balance, creditLimit: user.creditLimit, debt, available: user.balance + user.creditLimit };
}

/** 掛け（マイナス残高）を返済する。amount は 1〜借金額。 */
export async function repay(params: { userId: string; amount: number }): Promise<LedgerResult> {
  const amount = Math.trunc(Number(params.amount));
  if (!Number.isFinite(amount) || amount < 1) return { ok: false, error: "返済額は1" + CURRENCY + "以上で指定してください" };

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: params.userId }, select: { balance: true, creditLimit: true } });
      if (!user) throw new EconomyError("ユーザーが存在しません");
      const debt = user.balance < 0 ? -user.balance : 0;
      if (debt === 0) throw new EconomyError("借金はありません");
      if (amount > debt) throw new EconomyError("返済額が借金（" + debt.toLocaleString("ja-JP") + CURRENCY + "）を超えています");

      const result = await ledgerInTx(tx, {
        userId: params.userId,
        amount,
        kind: "repay",
        memo: "掛けの返済",
        allowedOverdraft: false,
      });
      if (!result.ok) throw new EconomyError(result.error);
      return { ok: true as const, balanceAfter: result.balanceAfter };
    });
  } catch (error) {
    return { ok: false, error: error instanceof EconomyError ? error.message : "返済に失敗しました" };
  }
}

export type WalletEntry = {
  id: string;
  amount: number;
  kind: string;
  memo: string;
  balanceAfter: number;
  createdAt: Date;
};

export type WalletSummary = CreditStatus & { transactions: WalletEntry[] };

/** ウォレット画面用。残高・掛け枠・借金・取引履歴（直近50件）。 */
export async function getWallet(userId: string): Promise<WalletSummary | null> {
  const [user, transactions] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { balance: true, creditLimit: true } }),
    prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, amount: true, kind: true, memo: true, balanceAfter: true, createdAt: true },
    }),
  ]);
  if (!user) return null;
  const debt = user.balance < 0 ? -user.balance : 0;
  return {
    balance: user.balance,
    creditLimit: user.creditLimit,
    debt,
    available: user.balance + user.creditLimit,
    transactions,
  };
}

export type HandleSaleUser = { id: string; handle: string; displayName: string; avatarUrl: string | null };

export type HandleSaleView = {
  id: string;
  handle: string;
  price: number;
  status: string;
  createdAt: Date;
  soldAt: Date | null;
  seller: HandleSaleUser;
  buyer: HandleSaleUser | null;
};

function toHandleSaleView(sale: {
  id: string;
  handle: string;
  price: number;
  status: string;
  createdAt: Date;
  soldAt: Date | null;
  seller: HandleSaleUser;
  buyer: HandleSaleUser | null;
}): HandleSaleView {
  return {
    id: sale.id,
    handle: sale.handle,
    price: sale.price,
    status: sale.status,
    createdAt: sale.createdAt,
    soldAt: sale.soldAt,
    seller: sale.seller,
    buyer: sale.buyer,
  };
}

/** 市場画面用。出品中と成立済みの一覧。 */
export async function listHandleMarket(): Promise<{ open: HandleSaleView[]; sold: HandleSaleView[] }> {
  const userSelect = { id: true, handle: true, displayName: true, avatarUrl: true } as const;
  const [openRows, soldRows] = await Promise.all([
    prisma.handleSale.findMany({
      where: { status: "open" },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { seller: { select: userSelect }, buyer: { select: userSelect } },
    }),
    prisma.handleSale.findMany({
      where: { status: "sold" },
      orderBy: { soldAt: "desc" },
      take: 20,
      include: { seller: { select: userSelect }, buyer: { select: userSelect } },
    }),
  ]);
  return { open: openRows.map((sale) => toHandleSaleView(sale)), sold: soldRows.map((sale) => toHandleSaleView(sale)) };
}

export type AchievementView = {
  key: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  unlockedAt: Date | null;
};

/** 実績一覧。userId が null のときは獲得状態を付けない。 */
export async function listAchievements(
  userId: string | null,
): Promise<{ items: AchievementView[]; earned: number; total: number }> {
  const [all, mine] = await Promise.all([
    prisma.achievement.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    userId
      ? prisma.userAchievement.findMany({ where: { userId }, select: { achievementKey: true, unlockedAt: true } })
      : Promise.resolve([] as { achievementKey: string; unlockedAt: Date }[]),
  ]);
  const unlocked = new Map(mine.map((item) => [item.achievementKey, item.unlockedAt]));
  const items: AchievementView[] = all.map((achievement) => ({
    key: achievement.key,
    name: achievement.name,
    description: achievement.description,
    icon: achievement.icon,
    sortOrder: achievement.sortOrder,
    unlockedAt: unlocked.get(achievement.key) ?? null,
  }));
  return { items, earned: items.filter((item) => item.unlockedAt !== null).length, total: items.length };
}

/** 実績の判定と付与。呼ぶのは各アクション後。 */
export async function evaluateAchievements(userId: string): Promise<string[]> {
  const [postCount, followers, likesReceived, sales, repayments] = await Promise.all([
    prisma.post.count({ where: { authorId: userId, deletedAt: null } }),
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.post.aggregate({ where: { authorId: userId }, _sum: { likeCount: true } }),
    prisma.handleSale.count({ where: { sellerId: userId, status: "sold" } }),
    prisma.walletTransaction.count({ where: { userId, kind: "repay" } }),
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
  if (repayments >= 1) earned.push("debt_repaid");
  const unlocked: string[] = [];
  for (const key of earned) {
    const exists = await prisma.achievement.findUnique({ where: { key } });
    if (!exists) continue;
    const have = await prisma.userAchievement.findUnique({
      where: { userId_achievementKey: { userId, achievementKey: key } },
    });
    if (have) continue;
    await prisma.userAchievement.create({ data: { userId, achievementKey: key } });
    unlocked.push(key);
  }
  return unlocked;
}
