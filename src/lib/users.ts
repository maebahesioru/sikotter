import prisma from "@/lib/db";
import { isValidHandle, normalizeHandle } from "@/lib/utils";

/** 予約語。これらのIDは新規取得・変更ともに不可。 */
export const RESERVED_HANDLES = new Set<string>([
  "admin", "administrator", "root", "system", "operator", "staff", "official",
  "support", "help", "info", "contact", "sikotter", "shikotter", "siko", "sikotter_official",
  "api", "login", "logout", "register", "signup", "signin", "verify", "auth",
  "settings", "setting", "home", "explore", "search", "notifications", "notification",
  "wallet", "market", "achievements", "compose", "about", "terms", "privacy",
  "post", "posts", "u", "me", "my", "null", "undefined", "nul", "anonymous", "guest",
  "everyone", "here", "now", "moderator", "mod", "owner", "billing", "upload", "static",
  "assets", "public", "favicon", "robots", "sitemap", "manifest", "report", "dm", "messages",
]);

/** ID変更のコスト（🪙） */
export const HANDLE_CHANGE_COST = 100;
/** ID変更のクールダウン（日） */
export const HANDLE_CHANGE_COOLDOWN_DAYS = 30;

/** 次にIDを変更できる日時。未変更なら null。 */
export function nextHandleChangeAt(handleChangedAt: Date | null): Date | null {
  if (!handleChangedAt) return null;
  return new Date(handleChangedAt.getTime() + HANDLE_CHANGE_COOLDOWN_DAYS * 86400_000);
}

const profileSelect = {
  id: true,
  handle: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  headerUrl: true,
  location: true,
  website: true,
  createdAt: true,
  handleChangedAt: true,
} as const;

export type ProfileUser = {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  headerUrl: string | null;
  location: string | null;
  website: string | null;
  createdAt: Date;
  handleChangedAt: Date | null;
};

/** ハンドル（@なし・大文字小文字を無視）からプロフィールを取得する。不正な形式は null。 */
export async function getUserByHandle(handle: string): Promise<ProfileUser | null> {
  const normalized = normalizeHandle(handle);
  if (!isValidHandle(normalized)) return null;
  return prisma.user.findUnique({ where: { handle: normalized }, select: profileSelect });
}

export type ProfileStats = { posts: number; following: number; followers: number };

export async function getProfileStats(userId: string): Promise<ProfileStats> {
  const [posts, following, followers] = await Promise.all([
    prisma.post.count({ where: { authorId: userId, deletedAt: null } }),
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.follow.count({ where: { followingId: userId } }),
  ]);
  return { posts, following, followers };
}

/** a が b をフォローしているか。自分自身は常に false。 */
export async function isFollowing(followerId: string, followingId: string): Promise<boolean> {
  if (followerId === followingId) return false;
  const row = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId } },
    select: { id: true },
  });
  return Boolean(row);
}

export type UserListItem = {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  followed: boolean;
};

export type UserListPage = {
  users: UserListItem[];
  total: number;
  page: number;
  pageCount: number;
};

export const USER_LIST_PER_PAGE = 20;

type ListableUser = { id: string; handle: string; displayName: string; avatarUrl: string | null; bio: string };

async function withFollowFlags(users: ListableUser[], viewerId: string | null | undefined): Promise<UserListItem[]> {
  if (users.length === 0) return [];
  if (!viewerId) return users.map((u) => ({ ...u, followed: false }));
  const rows = await prisma.follow.findMany({
    where: { followerId: viewerId, followingId: { in: users.map((u) => u.id) } },
    select: { followingId: true },
  });
  const followed = new Set(rows.map((r) => r.followingId));
  return users.map((u) => ({ ...u, followed: followed.has(u.id) }));
}

function pageMeta(total: number, page: number, perPage: number) {
  return { total, page, pageCount: Math.max(1, Math.ceil(total / perPage)) };
}

const listableSelect = { id: true, handle: true, displayName: true, avatarUrl: true, bio: true } as const;

/** フォロワー一覧（新しい順・ページング） */
export async function listFollowers(
  userId: string,
  opts: { page?: number; perPage?: number; viewerId?: string | null } = {},
): Promise<UserListPage> {
  const page = Math.max(1, Math.trunc(opts.page ?? 1));
  const perPage = Math.min(100, Math.max(1, opts.perPage ?? USER_LIST_PER_PAGE));
  const [total, rows] = await Promise.all([
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.findMany({
      where: { followingId: userId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: { follower: { select: listableSelect } },
    }),
  ]);
  const users = await withFollowFlags(rows.map((r) => r.follower), opts.viewerId);
  return { users, ...pageMeta(total, page, perPage) };
}

/** フォロー中一覧（新しい順・ページング） */
export async function listFollowing(
  userId: string,
  opts: { page?: number; perPage?: number; viewerId?: string | null } = {},
): Promise<UserListPage> {
  const page = Math.max(1, Math.trunc(opts.page ?? 1));
  const perPage = Math.min(100, Math.max(1, opts.perPage ?? USER_LIST_PER_PAGE));
  const [total, rows] = await Promise.all([
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.follow.findMany({
      where: { followerId: userId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: { following: { select: listableSelect } },
    }),
  ]);
  const users = await withFollowFlags(rows.map((r) => r.following), opts.viewerId);
  return { users, ...pageMeta(total, page, perPage) };
}

export type SettingsUser = ProfileUser & {
  email: string | null;
  emailVerifiedAt: Date | null;
  balance: number;
  creditLimit: number;
  role: string;
};

/** 設定画面用のフル情報 */
export async function getUserSettings(userId: string): Promise<SettingsUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...profileSelect,
      email: true,
      emailVerifiedAt: true,
      balance: true,
      creditLimit: true,
      role: true,
    },
  });
}
