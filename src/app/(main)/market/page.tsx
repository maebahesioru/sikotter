import Link from "next/link";
import { PageHeader } from "@/components/feed/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { BuyButton } from "@/components/economy/BuyButton";
import { CancelListingButton } from "@/components/economy/CancelListingButton";
import { ListHandleForm } from "@/components/economy/ListHandleForm";
import { requireUser } from "@/lib/auth";
import { economyConfig, getWallet, listHandleMarket } from "@/lib/economy";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MarketPage() {
  const user = await requireUser();
  const [market, wallet] = await Promise.all([listHandleMarket(), getWallet(user.id)]);
  const myOpen = market.open.find((sale) => sale.seller.id === user.id) ?? null;
  const yen = (n: number) => n.toLocaleString("ja-JP");

  return (
    <div>
      <PageHeader title="ハンドル市場" subtitle="自分のハンドルを売りに出せます" />

      <section className="mx-4 my-4 rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-elev)" }}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold">出品する</h2>
          <span className="shrink-0 text-[12px] mute2">残高 {yen(wallet?.balance ?? user.balance)}🪙</span>
        </div>
        <ListHandleForm
          handle={user.handle}
          openHandle={myOpen ? myOpen.handle : null}
          feeRate={economyConfig.handleMarketFeeRate}
        />
      </section>

      <section className="panel mx-4 mb-4">
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-[15px] font-bold">出品中</h2>
          <span className="text-[12px] mute2">{market.open.length}件</span>
        </div>
        {market.open.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] muted">出品中のハンドルはありません。</p>
        ) : (
          <ul>
            {market.open.map((sale) => {
              const mine = sale.seller.id === user.id;
              return (
                <li key={sale.id} className="flex items-start gap-3 border-b px-4 py-3 last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-extrabold">@{sale.handle}</p>
                    <p className="mt-0.5 text-[15px] font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                      🪙 {yen(sale.price)}
                    </p>
                    <div className="mt-1 flex min-w-0 items-center gap-1.5">
                      <Avatar name={sale.seller.displayName} src={sale.seller.avatarUrl} size={18} />
                      <Link href={"/u/" + sale.seller.handle} className="truncate text-[12px] muted">
                        @{sale.seller.handle}
                      </Link>
                      <span className="shrink-0 text-[11px] mute2">・{relativeTime(sale.createdAt)}</span>
                    </div>
                  </div>
                  {mine ? (
                    <CancelListingButton saleId={sale.id} handle={sale.handle} />
                  ) : (
                    <BuyButton saleId={sale.id} handle={sale.handle} price={sale.price} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel mx-4 mb-6">
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-[15px] font-bold">取引履歴</h2>
          <span className="text-[12px] mute2">{market.sold.length}件</span>
        </div>
        {market.sold.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] muted">まだ成立した取引はありません。</p>
        ) : (
          <ul>
            {market.sold.map((sale) => (
              <li key={sale.id} className="border-b px-4 py-3 last:border-b-0" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate text-[14px] font-bold">@{sale.handle}</p>
                  <p className="shrink-0 text-[14px] font-bold tabular-nums" style={{ color: "var(--good)" }}>
                    🪙 {yen(sale.price)}
                  </p>
                </div>
                <p className="mt-1 truncate text-[12px] muted">
                  売り手 @{sale.seller.handle} → 買い手 @{sale.buyer ? sale.buyer.handle : "-"}
                </p>
                <p className="mt-0.5 text-[11px] mute2">{sale.soldAt ? relativeTime(sale.soldAt) : "-"}に成立</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
