"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { buyHandle, cancelListing, evaluateAchievements, listHandle, repay, tipPost } from "@/lib/economy";

export type EconomyActionResult = { ok?: boolean; error?: string; message?: string };

function issueMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "入力内容を確認してください";
  if (issue.message.startsWith("Invalid input")) return "数値を入力してください";
  return issue.message;
}

const tipSchema = z.object({
  postId: z.string().min(1, "ポストが指定されていません"),
  amount: z.coerce
    .number()
    .int("金額は整数で入力してください")
    .min(1, "1🪙以上で入力してください")
    .max(1000, "1,000🪙以下で入力してください"),
});

const priceSchema = z.object({
  price: z.coerce
    .number()
    .int("価格は整数で入力してください")
    .min(100, "100🪙以上で入力してください")
    .max(100000, "100,000🪙以下で入力してください"),
});

const repaySchema = z.object({
  amount: z.coerce.number().int("返済額は整数で入力してください").min(1, "1🪙以上で入力してください"),
});

const saleIdSchema = z.object({
  saleId: z.string().min(1, "出品が指定されていません"),
});

/** チップ（投げ銭）を送る。 */
export async function tipAction(_prev: EconomyActionResult, formData: FormData): Promise<EconomyActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "チップを送るにはログインしてください" };
  const parsed = tipSchema.safeParse({ postId: formData.get("postId"), amount: formData.get("amount") });
  if (!parsed.success) return { error: issueMessage(parsed.error) };

  const result = await tipPost({ fromUserId: user.id, postId: parsed.data.postId, amount: parsed.data.amount });
  if (!result.ok) return { error: result.error };

  revalidatePath("/wallet");
  return { ok: true, message: "チップを送りました" };
}

/** 自分のハンドルを出品する。 */
export async function listHandleAction(_prev: EconomyActionResult, formData: FormData): Promise<EconomyActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "出品するにはログインしてください" };
  const parsed = priceSchema.safeParse({ price: formData.get("price") });
  if (!parsed.success) return { error: issueMessage(parsed.error) };

  const result = await listHandle({ userId: user.id, price: parsed.data.price });
  if (!result.ok) return { error: result.error };

  revalidatePath("/market");
  return { ok: true, message: "ハンドルを出品しました" };
}

/** 出品を取り消す。 */
export async function cancelListingAction(
  _prev: EconomyActionResult,
  formData: FormData,
): Promise<EconomyActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "取り消すにはログインしてください" };
  const parsed = saleIdSchema.safeParse({ saleId: formData.get("saleId") });
  if (!parsed.success) return { error: issueMessage(parsed.error) };

  const result = await cancelListing({ userId: user.id, saleId: parsed.data.saleId });
  if (!result.ok) return { error: result.error ?? "取り消せませんでした" };

  revalidatePath("/market");
  return { ok: true, message: "出品を取り消しました" };
}

/** 出品中のハンドルを購入する。 */
export async function buyHandleAction(_prev: EconomyActionResult, formData: FormData): Promise<EconomyActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "購入するにはログインしてください" };
  const parsed = saleIdSchema.safeParse({ saleId: formData.get("saleId") });
  if (!parsed.success) return { error: issueMessage(parsed.error) };

  const result = await buyHandle({ buyerId: user.id, saleId: parsed.data.saleId });
  if (!result.ok) return { error: result.error };

  revalidatePath("/market");
  revalidatePath("/wallet");
  return { ok: true, message: "@" + result.handle + " を購入しました" };
}

/** 掛け（マイナス残高）を返済する。 */
export async function repayAction(_prev: EconomyActionResult, formData: FormData): Promise<EconomyActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "返済するにはログインしてください" };
  const parsed = repaySchema.safeParse({ amount: formData.get("amount") });
  if (!parsed.success) return { error: issueMessage(parsed.error) };

  const result = await repay({ userId: user.id, amount: parsed.data.amount });
  if (!result.ok) return { error: result.error };

  await evaluateAchievements(user.id).catch(() => []);
  revalidatePath("/wallet");
  revalidatePath("/achievements");
  return { ok: true, message: "返済しました" };
}
