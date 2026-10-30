export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="p-6 leading-relaxed">
      <h1 className="text-[22px] font-extrabold">プライバシーポリシー</h1>
      <div className="mt-4 space-y-3 text-[15px]"><p>取得する情報: メールアドレス（任意）、投稿内容、IPアドレス（レート制限と不正対策のため）。</p><p>第三者提供は行いません。Cookieはログイン状態の維持にのみ使用します。</p></div>
    </div>
  );
}
