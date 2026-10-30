export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return (
    <div className="p-6">
      <h1 className="text-[20px] font-extrabold">@{handle}</h1>
      <p className="mt-2 text-sm muted">プロフィールは準備中です。</p>
    </div>
  );
}
