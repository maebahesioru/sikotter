import { toggleReaction } from "@/app/api/_shared/reaction";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return toggleReaction(req, "dislike", id);
}
