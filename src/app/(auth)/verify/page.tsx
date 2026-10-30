import Link from "next/link";
import { VerifyForm } from "@/components/auth/VerifyForm";
import { sha256 } from "@/lib/auth";
import prisma from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "メールアドレスの確認" };

function Notice({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-[22px] font-extrabold">{title}</h1>
      <p className="text-[13px] muted">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/settings?tab=account" className="btn btn-outline">
          設定を開く
        </Link>
        <Link href="/" className="btn btn-primary">
          ホームへ
        </Link>
      </div>
    </div>
  );
}

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  if (!token) {
    return <Notice title="確認リンクがありません" message="メールに記載された確認リンクを開いてください。設定画面から再発行することもできます。" />;
  }

  const row = await prisma.emailToken.findUnique({
    where: { tokenHash: sha256(token) },
    select: { kind: true, usedAt: true, expiresAt: true },
  });

  if (!row || row.kind !== "verify") {
    return <Notice title="確認リンクが無効です" message="この確認リンクは無効か、すでに再発行されています。設定画面から新しいリンクを発行してください。" />;
  }
  if (row.usedAt) {
    return <Notice title="確認済みです" message="このメールアドレスはすでに確認済みです。" />;
  }
  if (row.expiresAt.getTime() < Date.now()) {
    return <Notice title="有効期限が切れています" message="確認リンクの有効期限が切れました。設定画面から新しいリンクを発行してください。" />;
  }

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-[22px] font-extrabold">メールアドレスの確認</h1>
      <p className="text-[13px] muted">下のボタンを押すと確認が完了します。</p>
      <VerifyForm token={token} />
    </div>
  );
}
