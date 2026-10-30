import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { getCurrentUser } from "@/lib/auth";
import { listAchievements } from "@/lib/economy";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const user = await getCurrentUser();
  const { items, earned, total } = await listAchievements(user ? user.id : null);
  const rate = total > 0 ? Math.round((earned / total) * 100) : 0;

  return (
    <div>
      <PageHeader
        title="実績"
        subtitle={total > 0 ? (user ? earned + " / " + total + " 獲得" : total + "件の実績") : undefined}
      />

      {total > 0 && (
        <div className="px-4 pt-4">
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--bg-elev2)" }}>
            <div className="h-full rounded-full" style={{ width: rate + "%", background: "var(--accent)" }} />
          </div>
        </div>
      )}

      {!user && (
        <p className="px-4 pt-3 text-[12px] muted">
          <Link href="/login" className="link">
            ログイン
          </Link>
          すると獲得状況が表示されます。
        </p>
      )}

      {items.length === 0 ? (
        <p className="px-4 py-10 text-center text-[13px] muted">実績がまだ登録されていません。</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          {items.map((item) => {
            const unlocked = item.unlockedAt !== null;
            const earnedNow = unlocked && user !== null;
            return (
              <li
                key={item.key}
                className="card flex min-w-0 items-start gap-3 p-3"
                style={{
                  borderColor: earnedNow ? "var(--accent)" : "var(--border)",
                  background: earnedNow ? "var(--accent-weak)" : "var(--bg-elev)",
                }}
              >
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[22px]"
                  style={{
                    background: earnedNow ? "var(--bg)" : "var(--bg-elev2)",
                    filter: earnedNow ? "none" : "grayscale(1)",
                    opacity: earnedNow ? 1 : 0.55,
                  }}
                  aria-hidden
                >
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2
                      className="truncate text-[14px] font-bold"
                      style={{ color: earnedNow ? "var(--text)" : "var(--text-dim)" }}
                    >
                      {item.name}
                    </h2>
                    {earnedNow && <span className="badge">獲得済み</span>}
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed muted">{item.description}</p>
                  {earnedNow && item.unlockedAt && (
                    <p className="mt-1 text-[11px] mute2">{relativeTime(item.unlockedAt)}に獲得</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
