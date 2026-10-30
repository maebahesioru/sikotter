import { PostCard } from "@/components/post/PostCard";
import type { PostView } from "@/lib/posts";

export function PostList({ posts, empty = "まだポストがありません" }: { posts: PostView[]; empty?: string }) {
  if (posts.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-[15px] font-bold">まだ何もありません</p>
        <p className="mt-1 text-sm muted">{empty}</p>
      </div>
    );
  }
  return (
    <div>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}
