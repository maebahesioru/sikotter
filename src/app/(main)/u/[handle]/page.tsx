import Link from "next/link";
import { notFound } from "next/navigation";
import { PostList } from "@/components/post/PostList";
import { FollowButton } from "@/components/profile/FollowButton";
import { PROFILE_TAB_KEYS, ProfileTabs, type ProfileTabKey } from "@/components/profile/ProfileTabs";
import { ScreenHeader } from "@/components/profile/ScreenHeader";
import { Avatar } from "@/components/ui/Avatar";
import { getCurrentUser } from "@/lib/auth";
import { userPosts } from "@/lib/posts";
import { getProfileStats, getUserByHandle, isFollowing } from "@/lib/users";
import { compactNumber, normalizeHandle } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const user = await getUserByHandle(handle);
  if (!user) return { title: "ユーザーが見つかりません" };
  return {
    title: user.displayName + " (@" + user.handle + ")",
    description: user.bio || "@" + user.handle + " のプロフィール",
  };
}

const TAB_EMPTY: Record<ProfileTabKey, string> = {
  posts: "まだポストがありません",
  replies: "まだ返信がありません",
  media: "メディア付きのポストがありません",
  likes: "いいねしたポストがありません",
};

function pickTab(value: string | undefined): ProfileTabKey {
  return PROFILE_TAB_KEYS.includes(value as ProfileTabKey) ? (value as ProfileTabKey) : "posts";
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { handle: rawHandle } = await params;
  const { tab: rawTab } = await searchParams;
  const handle = normalizeHandle(rawHandle);
  const user = await getUserByHandle(handle);
  if (!user) notFound();

  const tab = pickTab(rawTab);
  const viewer = await getCurrentUser();
  const [stats, following, posts] = await Promise.all([
    getProfileStats(user.id),
    viewer && viewer.id !== user.id ? isFollowing(viewer.id, user.id) : Promise.resolve(false),
    userPosts(user.id, viewer?.id ?? null, tab),
  ]);

  const isSelf = viewer?.id === user.id;
  const joined = user.createdAt.toLocaleDateString("ja-JP", { year: "numeric", month: "long" });

  return (
    <div className="min-w-0">
      <ScreenHeader title={user.displayName} subtitle={compactNumber(stats.posts) + " ポスト"} />

      <div
        className="h-[130px] w-full overflow-hidden sm:h-[170px]"
        style={{ background: "linear-gradient(135deg, var(--accent), var(--bg-elev2))" }}
      >
        {user.headerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.headerUrl} alt="" className="h-full w-full object-cover" />
        )}
      </div>

      <div className="px-4 pb-3">
        <div className="-mt-12 flex items-end justify-between gap-2">
          <div className="rounded-full p-1" style={{ background: "var(--bg)" }}>
            <Avatar name={user.displayName} src={user.avatarUrl} size={84} />
          </div>
          <div className="pb-1">
            {isSelf ? (
              <Link href="/settings" className="btn btn-outline">
                プロフィール編集
              </Link>
            ) : (
              <FollowButton
                targetUserId={user.id}
                initialFollowing={following}
                initialFollowers={stats.followers}
                isLoggedIn={Boolean(viewer)}
              />
            )}
          </div>
        </div>

        <div className="mt-2">
          <h2 className="break-words text-[19px] font-extrabold leading-tight">{user.displayName}</h2>
          <p className="text-[14px] muted">@{user.handle}</p>
        </div>

        {user.bio && <p className="mt-3 whitespace-pre-wrap break-words text-[14px]">{user.bio}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] muted">
          {user.location && <span>📍 {user.location}</span>}
          {user.website && (
            <a
              href={user.website}
              target="_blank"
              rel="noreferrer noopener nofollow"
              className="link max-w-full truncate"
            >
              🔗 {user.website.replace(/^https?:\/\//, "")}
            </a>
          )}
          <span>🗓 {joined}から利用</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
          <Link href={"/u/" + user.handle + "/following"} className="hover:underline">
            <b>{compactNumber(stats.following)}</b> <span className="muted">フォロー中</span>
          </Link>
          <Link href={"/u/" + user.handle + "/followers"} className="hover:underline">
            <b>{compactNumber(stats.followers)}</b> <span className="muted">フォロワー</span>
          </Link>
        </div>
      </div>

      <ProfileTabs handle={user.handle} active={tab} />
      <div className="[&>div>article]:border-b [&>div>article]:px-4 [&>div>article]:py-3">
        <PostList posts={posts} empty={TAB_EMPTY[tab]} />
      </div>
    </div>
  );
}
