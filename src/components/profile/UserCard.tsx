import Link from "next/link";
import { FollowButton } from "@/components/profile/FollowButton";
import { Avatar } from "@/components/ui/Avatar";
import type { UserListItem } from "@/lib/users";

export function UserCard({ user, viewerId }: { user: UserListItem; viewerId: string | null }) {
  const isSelf = viewerId === user.id;
  return (
    <div className="post-row flex items-start gap-3 px-4 py-3">
      <Link href={"/u/" + user.handle} className="shrink-0" aria-label={user.displayName}>
        <Avatar name={user.displayName} src={user.avatarUrl} size={44} />
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={"/u/" + user.handle} className="block truncate text-[15px] font-bold hover:underline">
          {user.displayName}
        </Link>
        <div className="truncate text-[13px] muted">@{user.handle}</div>
        {user.bio && <p className="mt-1 break-words text-[13px] muted">{user.bio.length > 120 ? user.bio.slice(0, 120) + "…" : user.bio}</p>}
      </div>

      <div className="shrink-0">
        {isSelf ? (
          <span className="chip">あなた</span>
        ) : (
          <FollowButton
            targetUserId={user.id}
            initialFollowing={user.followed}
            isLoggedIn={Boolean(viewerId)}
            size="sm"
          />
        )}
      </div>
    </div>
  );
}
