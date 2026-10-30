import prisma from "@/lib/db";

export type PostAuthor = { id: string; handle: string; displayName: string; avatarUrl: string | null };

export type PostView = {
  id: string;
  body: string;
  images: string[];
  createdAt: Date;
  author: PostAuthor;
  parentId: string | null;
  quotedId: string | null;
  likeCount: number;
  dislikeCount: number;
  repostCount: number;
  replyCount: number;
  viewCount: number;
  liked: boolean;
  disliked: boolean;
  reposted: boolean;
  bookmarked: boolean;
  isMine: boolean;
  repostedBy?: { handle: string; displayName: string } | null;
  quoted?: PostView | null;
};

const authorSelect = { id: true, handle: true, displayName: true, avatarUrl: true } as const;

/** Prisma include used for viewer-specific flags. Pass null viewerId for anonymous. */
export function postInclude(viewerId: string | null) {
  return {
    author: { select: authorSelect },
    likes: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
    dislikes: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
    reposts: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
    bookmarks: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
  } as const;
}

type RawPost = {
  id: string;
  body: string;
  images: string[];
  createdAt: Date;
  parentId: string | null;
  quotedId: string | null;
  likeCount: number;
  dislikeCount: number;
  repostCount: number;
  replyCount: number;
  viewCount: number;
  author: PostAuthor;
  likes?: { id: string }[];
  dislikes?: { id: string }[];
  reposts?: { id: string }[];
  bookmarks?: { id: string }[];
};

export function toPostView(p: RawPost, viewerId: string | null): PostView {
  return {
    id: p.id,
    body: p.body,
    images: p.images ?? [],
    createdAt: p.createdAt,
    author: p.author,
    parentId: p.parentId,
    quotedId: p.quotedId,
    likeCount: p.likeCount,
    dislikeCount: p.dislikeCount,
    repostCount: p.repostCount,
    replyCount: p.replyCount,
    viewCount: p.viewCount,
    liked: Boolean(p.likes && p.likes.length > 0),
    disliked: Boolean(p.dislikes && p.dislikes.length > 0),
    reposted: Boolean(p.reposts && p.reposts.length > 0),
    bookmarked: Boolean(p.bookmarks && p.bookmarks.length > 0),
    isMine: viewerId !== null && p.author.id === viewerId,
  };
}

export type FeedMode = "all" | "following" | "media";

export async function feedPosts(opts: {
  viewerId: string | null;
  mode?: FeedMode;
  cursor?: string | null;
  limit?: number;
  handle?: string;
  q?: string;
}): Promise<PostView[]> {
  const { viewerId, mode = "all", cursor, limit = 20 } = opts;
  const where: Record<string, unknown> = { deletedAt: null, parentId: null };
  if (mode === "media") where.images = { isEmpty: false };
  if (opts.handle) where.author = { handle: opts.handle };
  if (opts.q) where.OR = [{ body: { contains: opts.q, mode: "insensitive" } }];

  if (mode === "following" && viewerId) {
    const follows = await prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } });
    where.authorId = { in: [viewerId, ...follows.map((f) => f.followingId)] };
  }

  const rows = await prisma.post.findMany({
    where: where as never,
    include: postInclude(viewerId),
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  return (rows as unknown as RawPost[]).map((r) => toPostView(r, viewerId));
}

export async function repliesOf(postId: string, viewerId: string | null, limit = 50): Promise<PostView[]> {
  const rows = await prisma.post.findMany({
    where: { parentId: postId, deletedAt: null },
    include: postInclude(viewerId),
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  return (rows as unknown as RawPost[]).map((r) => toPostView(r, viewerId));
}

export async function postById(id: string, viewerId: string | null): Promise<PostView | null> {
  const row = await prisma.post.findFirst({ where: { id, deletedAt: null }, include: postInclude(viewerId) });
  if (!row) return null;
  const view = toPostView(row as unknown as RawPost, viewerId);
  if (view.quotedId) {
    const quoted = await prisma.post.findFirst({ where: { id: view.quotedId, deletedAt: null }, include: postInclude(viewerId) });
    view.quoted = quoted ? toPostView(quoted as unknown as RawPost, viewerId) : null;
  }
  return view;
}

export async function userPosts(userId: string, viewerId: string | null, tab: "posts" | "replies" | "likes" | "media" = "posts", limit = 20): Promise<PostView[]> {
  if (tab === "likes") {
    const likes = await prisma.like.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit, select: { postId: true } });
    const rows = await prisma.post.findMany({ where: { id: { in: likes.map((l) => l.postId) }, deletedAt: null }, include: postInclude(viewerId) });
    const map = new Map((rows as unknown as RawPost[]).map((r) => [r.id, toPostView(r, viewerId)]));
    return likes.map((l) => map.get(l.postId)).filter((p): p is PostView => Boolean(p));
  }
  const where: Record<string, unknown> = { authorId: userId, deletedAt: null };
  if (tab === "posts") where.parentId = null;
  if (tab === "replies") where.parentId = { not: null };
  if (tab === "media") where.images = { isEmpty: false };
  const rows = await prisma.post.findMany({ where: where as never, include: postInclude(viewerId), orderBy: { createdAt: "desc" }, take: limit });
  return (rows as unknown as RawPost[]).map((r) => toPostView(r, viewerId));
}

export async function searchPosts(q: string, viewerId: string | null, limit = 20): Promise<PostView[]> {
  const rows = await prisma.post.findMany({
    where: { deletedAt: null, body: { contains: q, mode: "insensitive" } },
    include: postInclude(viewerId),
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return (rows as unknown as RawPost[]).map((r) => toPostView(r, viewerId));
}

export async function countPosts(): Promise<number> {
  return prisma.post.count({ where: { deletedAt: null } });
}
