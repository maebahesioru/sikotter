import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** 本人または管理者のみ論理削除できる。 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "ログインが必要です" }, { status: 401 });

  const { id } = await ctx.params;
  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, authorId: true, parentId: true },
  });
  if (!post) return Response.json({ redirect: "/" });
  if (post.authorId !== user.id && user.role !== "admin") {
    return Response.json({ error: "このポストを削除する権限がありません" }, { status: 403 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.post.update({ where: { id: post.id }, data: { deletedAt: new Date() } });
    if (post.parentId) {
      const parent = await tx.post.findUnique({ where: { id: post.parentId }, select: { replyCount: true } });
      if (parent && parent.replyCount > 0) {
        await tx.post.update({ where: { id: post.parentId }, data: { replyCount: { decrement: 1 } } });
      }
    }
  });

  revalidatePath("/");
  revalidatePath(`/post/${post.id}`);
  if (post.parentId) revalidatePath(`/post/${post.parentId}`);
  return Response.json({ redirect: "/" });
}
