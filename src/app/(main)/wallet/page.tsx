import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { RepayForm } from "@/components/economy/RepayForm";
import { requireUser } from "@/lib/auth";
import { getWallet, kindLabel } from "@/lib/economy";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Stat({
  label,
  value,
  note,
  color,
}: {
  label: string;
  value: string;
  note?: string;
  color?: string;
}) {
  return (
    <div className="card min-w-0 p-3">
      <p className="truncate text-[12px] muted">{label}</p>
      <p className="mt-1 truncate text-[20px] font-extrabold tabular-nums" style={{ color: color ?? "var(--text)" }}>
        {value}
      </p>
      {note && <p className="mt-0.5 truncate text-[11px] mute2">{note}</p>}
    </div>
  );
}

export default async function WalletPage() {
  const user = await requireUser();
  const wallet = await getWallet(user.id);

  if (!wallet) {
    return (
      <div>
        <PageHeader title="ウォレット" />
        <p className="p-6 text-[14px] muted">ウォレットを読み込めませんでした。</p>
      </div>
    );
  }

  const yen = (n: number) => n.toLocaleString("ja-JP");

  return (
    <div>
      <PageHeader title="ウォレット" subtitle={"@" + user.handle} />

      <div className="grid grid-cols-2 gap-3 p-4">
        <Stat label="残高" value={"🪙 " + yen(wallet.balance)} color="var(--accent)" note="シコイン" />
        <Stat label="掛け枠" value={"🪙 " + yen(wallet.creditLimit)} note="マイナスにできる上限" />
        <Stat
          label="借金"
          value={"🪙 " + yen(wallet.debt)}
          note={wallet.debt > 0 ? "返済してください" : "借金なし"}
          color={wallet.debt > 0 ? "var(--danger)" : "var(--text)"}
        />
        <Stat label="利用可能額" value={"🪙 " + yen(wallet.available)} note="残高＋掛け枠" color="var(--good)" />
      </div>

      <section className="mx-4 mb-4 rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-elev)" }}>
        <h2 className="text-[14px] font-bold">掛け（ツケ）について</h2>
        <p className="mt-1 text-[13px] leading-relaxed muted">
          残高がマイナスになっても、掛け枠（{yen(wallet.creditLimit)}🪙）までは支払いに使えます。使いすぎた分は「借金」として残り、
          入金があると自動で埋まります。チップの送付やハンドルの購入は掛け不可（残高が足りないと失敗します）。
        </p>
        <div className="mt-3">
          <RepayForm debt={wallet.debt} />
        </div>
      </section>

      <section className="panel mx-4 mb-4">
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-[15px] font-bold">取引履歴</h2>
          <span className="text-[12px] mute2">直近50件</span>
        </div>
        {wallet.transactions.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] muted">まだ取引がありません。</p>
        ) : (
          <ul>
            {wallet.transactions.map((tx) => (
              <li key={tx.id} className="flex items-start gap-3 border-b px-4 py-3 last:border-b-0" style={{ borderColor: "var(--border)" }}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-[13px] font-bold">{kindLabel(tx.kind)}</span>
                    <span className="shrink-0 text-[11px] mute2">{relativeTime(tx.createdAt)}</span>
                  </div>
                  {tx.memo && <p className="mt-0.5 truncate text-[12px] muted">{tx.memo}</p>}
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[14px] font-bold" style={{ color: tx.amount >= 0 ? "var(--good)" : "var(--danger)" }}>
                    {tx.amount > 0 ? "+" : ""}
                    {yen(tx.amount)}🪙
                  </p>
                  <p className="text-[11px] mute2">残高 {yen(tx.balanceAfter)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="px-4 pb-6 text-[13px] muted">
        <Link href="/market" className="link">
          ハンドル市場
        </Link>
        でハンドルを売買できます。実績は
        <Link href="/achievements" className="link">
          実績
        </Link>
        から確認できます。
      </p>
    </div>
  );
}
