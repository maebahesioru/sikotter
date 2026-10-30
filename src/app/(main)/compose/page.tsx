import { PageHeader } from "@/components/feed/PageHeader";
import { ComposeBox } from "@/components/post/ComposeBox";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ComposePage({
  searchParams,
}: {
  searchParams: Promise<{ quoted?: string | string[] }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const raw = Array.isArray(sp.quoted) ? sp.quoted[0] : sp.quoted;
  const quotedId = typeof raw === "string" && raw.length > 0 && raw.length <= 64 ? raw : null;

  // 引用元が無い/削除済み/不正なIDなら通常のポスト投稿として扱う
  const quoted = quotedId
    ? await prisma.post
        .findFirst({
          where: { id: quotedId, deletedAt: null },
          select: {
            id: true,
            body: true,
            author: { select: { displayName: true, handle: true, avatarUrl: true } },
          },
        })
        .catch(() => null)
    : null;

  return (
    <div>
      <PageHeader title={quoted ? "引用ポスト" : "ポストする"} back={quoted ? `/post/${quoted.id}` : "/"} />
      <ComposeBox
        large
        autoFocus
        placeholder={quoted ? "コメントを追加" : "いまどうしてる？"}
        quotedId={quoted?.id ?? null}
        quotedPreview={quoted ? { body: quoted.body, author: quoted.author } : null}
        me={{ displayName: user.displayName, handle: user.handle, avatarUrl: user.avatarUrl }}
      />
      <p className="px-4 pb-8 text-[13px] muted">
        280文字まで投稿できます。画像は4枚まで、1枚5MBまで添付できます。
      </p>
    </div>
  );
}
