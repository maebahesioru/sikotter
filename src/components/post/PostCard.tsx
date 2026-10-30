import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { PostActions } from "@/components/post/PostActions";
import { PostBody } from "@/components/post/PostBody";
import type { PostView } from "@/lib/posts";
import { relativeTime } from "@/lib/utils";

export function PostCard({
  post,
  quote = false,
  threadLine = false,
}: {
  post: PostView;
  quote?: boolean;
  threadLine?: boolean;
}) {
  return (
    <article className={`post-row ${quote ? "rounded-2xl border p-3" : ""}`} style={quote ? { borderColor: "var(--border)" } : undefined}>
      <div className="flex gap-3">
        <div className="flex flex-col items-center">
          <Link href={`/u/${post.author.handle}`} aria-label={post.author.displayName}>
            <Avatar name={post.author.displayName} src={post.author.avatarUrl} size={quote ? 32 : 40} />
          </Link>
          {threadLine && <div className="mt-1 w-0.5 flex-1" style={{ background: "var(--border)" }} />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 text-[15px]">
            <Link href={`/u/${post.author.handle}`} className="truncate font-bold hover:underline">
              {post.author.displayName}
            </Link>
            <Link href={`/u/${post.author.handle}`} className="truncate text-[14px]" style={{ color: "var(--text-dim)" }}>
              @{post.author.handle}
            </Link>
            <span style={{ color: "var(--text-dim)" }}>·</span>
            <Link href={`/post/${post.id}`} className="text-[13px] hover:underline" style={{ color: "var(--text-dim)" }} title={post.createdAt.toISOString()}>
              {relativeTime(post.createdAt)}
            </Link>
          </div>

          {post.body && <PostBody body={post.body} className="mt-0.5" />}

          {post.images.length > 0 && (
            <div className={`mt-2 grid gap-1 overflow-hidden rounded-2xl ${post.images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              {post.images.slice(0, 4).map((src) => (
                <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="max-h-[400px] w-full object-cover" loading="lazy" />
                </a>
              ))}
            </div>
          )}

          {post.quoted && (
            <Link href={`/post/${post.quoted.id}`} className="mt-2 block">
              <PostCard post={post.quoted} quote />
            </Link>
          )}

          {!quote && (
            <PostActions
              id={post.id}
              likeCount={post.likeCount}
              dislikeCount={post.dislikeCount}
              repostCount={post.repostCount}
              replyCount={post.replyCount}
              liked={post.liked}
              disliked={post.disliked}
              reposted={post.reposted}
              bookmarked={post.bookmarked}
              isMine={post.isMine}
            />
          )}
        </div>
      </div>
    </article>
  );
}
