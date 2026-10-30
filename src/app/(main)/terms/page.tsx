export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="p-6 leading-relaxed">
      <h1 className="text-[22px] font-extrabold">利用規約</h1>
      <div className="mt-4 space-y-3 text-[15px]"><p>本サービスは実験的なコミュニティSNSです。以下の行為を禁止します。</p><ul className="list-disc pl-5"><li>他人への脅迫・個人情報の晒し</li><li>スパム・自動投稿によるタイムラインの占有</li><li>経済システムの不具合を利用した通貨の増殖</li></ul><p className="muted">運営は予告なく機能を変更・停止することがあります。</p></div>
    </div>
  );
}
