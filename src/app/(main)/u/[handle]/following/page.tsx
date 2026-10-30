import Link from "next/link";
import { notFound } from "next/navigation";
import { ScreenHeader } from "@/components/profile/ScreenHeader";
import { UserCard } from "@/components/profile/UserCard";
import { getCurrentUser } from "@/lib/auth";
import { listFollowing, getUserByHandle } from "@/lib/users";
import { compactNumber, normalizeHandle } from "@/lib/utils";

export const dynamic = "force-dynamic";

const isFollowersView = false;

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const user = await getUserByHandle(handle);
  if (!user) return { title: "フォロー中" };
  return { title: "@" + user.handle + " のフォロー中" };
}

function toPage(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export default async function FollowingPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { handle: rawHandle } = await params;
  const { page: rawPage } = await searchParams;
  const handle = normalizeHandle(rawHandle);
  const user = await getUserByHandle(handle);
  if (!user) notFound();

  const viewer = await getCurrentUser();
  const page = toPage(rawPage);
  const result = await listFollowing(user.id, { page, viewerId: viewer?.id ?? null });
  const basePath = "/u/" + user.handle + "/following";

  return (
    <div className="min-w-0">
      <ScreenHeader
        title={user.displayName}
        subtitle={compactNumber(result.total) + (isFollowersView ? " フォロワー" : " フォロー中")}
        backHref={"/u/" + user.handle}
      />

      {result.users.length === 0 ? (
        <p className="px-4 py-10 text-center text-[13px] muted">まだ誰もフォローしていません</p>
      ) : (
        <div>
          {result.users.map((item) => (
            <UserCard key={item.id} user={item} viewerId={viewer?.id ?? null} />
          ))}
        </div>
      )}

      {result.pageCount > 1 && (
        <div
          className="flex items-center justify-between gap-2 border-t px-4 py-3 text-[13px]"
          style={{ borderColor: "var(--border)" }}
        >
          {result.page > 1 ? (
            <Link href={basePath + "?page=" + (result.page - 1)} className="link">
              ← 前のページ
            </Link>
          ) : (
            <span className="mute2">前のページ</span>
          )}
          <span className="muted">
            {result.page} / {result.pageCount}
          </span>
          {result.page < result.pageCount ? (
            <Link href={basePath + "?page=" + (result.page + 1)} className="link">
              次のページ →
            </Link>
          ) : (
            <span className="mute2">次のページ</span>
          )}
        </div>
      )}
    </div>
  );
}
