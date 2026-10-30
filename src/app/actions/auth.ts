"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import prisma from "@/lib/db";
import {
  SESSION_COOKIE,
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  newToken,
  sha256,
  switchAccount,
  verifyPassword,
} from "@/lib/auth";
import { RESERVED_HANDLES } from "@/lib/users";
import { clientIp, rateLimit, resetRateLimit, retryMessage } from "@/lib/ratelimit";
import { isValidHandle, normalizeHandle, siteUrl } from "@/lib/utils";

const VERIFY_TOKEN_DAYS = 7;

type FieldErrors = {
  handle?: string;
  displayName?: string;
  email?: string;
  password?: string;
  identifier?: string;
};

export type AuthFormState = {
  error?: string;
  fieldErrors?: FieldErrors;
  done?: boolean;
  verifyUrl?: string;
  handle?: string;
};

export type VerifyState = {
  error?: string;
  ok?: boolean;
  handle?: string;
  email?: string | null;
};

export type VerifyLinkState = {
  error?: string;
  message?: string;
  verifyUrl?: string;
};

export type PasswordState = {
  error?: string;
  ok?: boolean;
  message?: string;
};

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

function hasErrors(errors: FieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

/** メール確認トークンを発行して確認URLを返す（SMTP未設定のため画面に表示する）。 */
async function issueVerifyUrl(userId: string): Promise<string> {
  const token = newToken();
  await prisma.emailToken.create({
    data: {
      tokenHash: sha256(token),
      userId,
      kind: "verify",
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_DAYS * 86400_000),
    },
  });
  return siteUrl() + "/verify?token=" + encodeURIComponent(token);
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const limited = rateLimit("register:" + (await clientIp()), 5, 10 * 60_000);
  if (!limited.ok) return { error: retryMessage("アカウント作成の試行が多すぎます", limited.retryAfter) };

  const handle = normalizeHandle(String(formData.get("handle") ?? ""));
  const displayName = String(formData.get("displayName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const fieldErrors: FieldErrors = {};
  if (!isValidHandle(handle)) {
    fieldErrors.handle = "IDは3〜15文字の半角英数字とアンダースコア（_）で入力してください";
  } else if (RESERVED_HANDLES.has(handle)) {
    fieldErrors.handle = "このIDは使用できません";
  }
  if (displayName.length < 1 || displayName.length > 30) {
    fieldErrors.displayName = "表示名は1〜30文字で入力してください";
  }
  if (email && !z.email().safeParse(email).success) {
    fieldErrors.email = "メールアドレスの形式が正しくありません";
  }
  if (password.length < 8) {
    fieldErrors.password = "パスワードは8文字以上で入力してください";
  } else if (password.length > 200) {
    fieldErrors.password = "パスワードが長すぎます";
  }
  if (hasErrors(fieldErrors)) return { error: "入力内容を確認してください", fieldErrors };

  const [takenHandle, takenEmail] = await Promise.all([
    prisma.user.findUnique({ where: { handle }, select: { id: true } }),
    email ? prisma.user.findUnique({ where: { email }, select: { id: true } }) : Promise.resolve(null),
  ]);
  if (takenHandle) {
    return { error: "入力内容を確認してください", fieldErrors: { handle: "このIDは既に使われています" } };
  }
  if (takenEmail) {
    return { error: "入力内容を確認してください", fieldErrors: { email: "このメールアドレスは既に登録されています" } };
  }

  let user: { id: string; handle: string };
  try {
    user = await prisma.user.create({
      data: {
        handle,
        displayName,
        email: email || null,
        passwordHash: hashPassword(password),
        // 新規ユーザーも掛け払いを試せるよう、小さめの与信枠を最初から持たせる。
        creditLimit: 100,
      },
      select: { id: true, handle: true },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "このIDかメールアドレスは既に使われています" };
    return { error: "登録できませんでした。時間をおいてもう一度お試しください" };
  }

  await prisma.userAchievement
    .create({ data: { userId: user.id, achievementKey: "welcome" } })
    .catch(() => undefined);
  await createSession(user.id);
  const verifyUrl = await issueVerifyUrl(user.id);
  revalidatePath("/");
  revalidatePath("/settings");
  return { done: true, verifyUrl, handle: user.handle };
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const ip = await clientIp();
  const limited = rateLimit("login:" + ip, 10, 5 * 60_000);
  if (!limited.ok) return { error: retryMessage("ログインの試行が多すぎます", limited.retryAfter) };

  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const fieldErrors: FieldErrors = {};
  if (!identifier) fieldErrors.identifier = "IDまたはメールアドレスを入力してください";
  if (!password) fieldErrors.password = "パスワードを入力してください";
  if (hasErrors(fieldErrors)) return { fieldErrors };

  const byEmail = identifier.includes("@");
  const user = byEmail
    ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() }, select: { id: true, passwordHash: true } })
    : await (async () => {
        const handle = normalizeHandle(identifier);
        if (!isValidHandle(handle)) return null;
        return prisma.user.findUnique({ where: { handle }, select: { id: true, passwordHash: true } });
      })();

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "IDかパスワードが違います" };
  }

  await createSession(user.id);
  resetRateLimit("login:" + ip);
  revalidatePath("/");
  revalidatePath("/settings");
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/");
  redirect("/login");
}

export async function switchAccountAction(formData: FormData): Promise<void> {
  const sessionId = String(formData.get("sessionId") ?? "");
  const switched = sessionId ? await switchAccount(sessionId) : false;
  if (!switched) redirect("/login");
  revalidatePath("/");
  revalidatePath("/settings");
  redirect("/");
}

export async function verifyEmailAction(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const token = String(formData.get("token") ?? "");
  if (!token) return { error: "確認用トークンが見つかりません" };

  const row = await prisma.emailToken.findUnique({
    where: { tokenHash: sha256(token) },
    select: { id: true, userId: true, kind: true, usedAt: true, expiresAt: true },
  });
  if (!row || row.kind !== "verify") return { error: "この確認リンクは無効です" };
  if (row.usedAt) return { error: "このメールアドレスは既に確認済みです" };
  if (row.expiresAt.getTime() < Date.now()) {
    return { error: "この確認リンクの有効期限が切れています。設定画面から再発行してください" };
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.emailToken.update({ where: { id: row.id }, data: { usedAt: now } }),
    prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: now } }),
  ]);

  const user = await prisma.user.findUnique({ where: { id: row.userId }, select: { handle: true, email: true } });
  revalidatePath("/settings");
  revalidatePath("/");
  return { ok: true, handle: user?.handle, email: user?.email ?? null };
}

/** ログイン中のユーザーのメール確認URLを再発行する（SMTP未設定のため画面に表示する）。 */
export async function reissueVerifyAction(_prev: VerifyLinkState, _formData: FormData): Promise<VerifyLinkState> {
  const me = await getCurrentUser();
  if (!me) return { error: "ログインが必要です" };
  if (!me.email) return { error: "メールアドレスが登録されていません" };
  if (me.emailVerifiedAt) return { message: "このメールアドレスは確認済みです" };

  await prisma.emailToken.updateMany({
    where: { userId: me.id, kind: "verify", usedAt: null },
    data: { expiresAt: new Date(0) },
  });
  const verifyUrl = await issueVerifyUrl(me.id);
  revalidatePath("/settings");
  return { verifyUrl };
}

export async function changePasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const me = await getCurrentUser();
  if (!me) return { error: "ログインが必要です" };

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (next.length < 8) return { error: "新しいパスワードは8文字以上で入力してください" };
  if (next.length > 200) return { error: "新しいパスワードが長すぎます" };
  if (next !== confirm) return { error: "新しいパスワードが一致しません" };
  if (current === next) return { error: "現在とは違うパスワードを入力してください" };

  const row = await prisma.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  if (!row) return { error: "ユーザーが見つかりません" };
  if (row.passwordHash && !verifyPassword(current, row.passwordHash)) {
    return { error: "現在のパスワードが違います" };
  }

  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: hashPassword(next) } });

  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await prisma.session.deleteMany({
    where: { userId: me.id, ...(token ? { tokenHash: { not: sha256(token) } } : {}) },
  });

  revalidatePath("/settings");
  return { ok: true, message: "パスワードを変更しました。他の端末のログインは解除されました" };
}

export type DeleteAccountResult = { ok: boolean; error?: string };

export async function deleteAccountAction(): Promise<DeleteAccountResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "ログインが必要です" };
  try {
    await prisma.user.delete({ where: { id: me.id } });
  } catch {
    return { ok: false, error: "退会できませんでした。時間をおいてもう一度お試しください" };
  }
  await destroySession();
  revalidatePath("/");
  redirect("/");
}
