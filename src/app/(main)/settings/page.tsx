import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction, switchAccountAction } from "@/app/actions/auth";
import { DeleteAccountButton } from "@/components/profile/DeleteAccountButton";
import { HandleChangeForm } from "@/components/profile/HandleChangeForm";
import { PasswordForm } from "@/components/profile/PasswordForm";
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import { ScreenHeader } from "@/components/profile/ScreenHeader";
import { ThemeSettings } from "@/components/profile/ThemeSettings";
import { VerifyEmailPanel } from "@/components/profile/VerifyEmailPanel";
import { Avatar } from "@/components/ui/Avatar";
import { listLoggedInAccounts, requireUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { HANDLE_CHANGE_COST, getUserSettings, nextHandleChangeAt } from "@/lib/users";
import { coin } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "設定" };

const TABS = [
  { key: "profile", label: "プロフィール" },
  { key: "account", label: "アカウント" },
  { key: "appearance", label: "外観" },
  { key: "security", label: "セキュリティ" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function isTabKey(value: string | undefined): value is TabKey {
  return TABS.some((tab) => tab.key === value);
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-4">
      <h2 className="text-[15px] font-extrabold">{title}</h2>
      {description && <p className="mt-1 text-[12px] muted">{description}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const current = await requireUser();
  const { tab: rawTab } = await searchParams;
  const tab: TabKey = isTabKey(rawTab) ? rawTab : "profile";

  const me = await getUserSettings(current.id);
  if (!me) redirect("/login");

  const accounts = await listLoggedInAccounts();
  const nextHandleDate = nextHandleChangeAt(me.handleChangedAt);
  const handleLocked = nextHandleDate !== null && nextHandleDate.getTime() > Date.now();
  const handleAvailableLabel = handleLocked
    ? nextHandleDate.toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" })
    : null;

  let hasPassword = false;
  if (tab === "security") {
    const row = await prisma.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    hasPassword = Boolean(row?.passwordHash);
  }

  return (
    <div className="min-w-0">
      <ScreenHeader title="設定" />

      <div className="flex border-b" style={{ borderColor: "var(--border)" }}>
        {TABS.map((item) => {
          const on = item.key === tab;
          return (
            <Link
              key={item.key}
              href={"/settings?tab=" + item.key}
              aria-current={on ? "page" : undefined}
              className="relative flex-1 whitespace-nowrap px-1 py-3 text-center text-[13px] font-bold hover:bg-[var(--bg-hover)]"
              style={{ color: on ? "var(--text)" : "var(--text-dim)" }}
            >
              {item.label}
              {on && (
                <span className="absolute inset-x-2 bottom-0 h-1 rounded-full" style={{ background: "var(--accent)" }} />
              )}
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col gap-4 p-4">
        {tab === "profile" && (
          <Section title="プロフィール" description="表示名や自己紹介など、他のユーザーに表示される情報を編集できます。">
            <ProfileEditForm
              user={{
                displayName: me.displayName,
                bio: me.bio,
                location: me.location,
                website: me.website,
                avatarUrl: me.avatarUrl,
                headerUrl: me.headerUrl,
              }}
            />
          </Section>
        )}

        {tab === "account" && (
          <>
            <Section title="メールアドレス">
              <VerifyEmailPanel email={me.email} verified={Boolean(me.emailVerifiedAt)} />
            </Section>

            <Section title="ウォレット" description="Sikotter の通貨は 🪙 です。">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px]">
                <span>
                  <span className="muted">残高:</span> <b>{coin(me.balance)}</b>
                </span>
                <span>
                  <span className="muted">つかいすぎ上限:</span> <b>{coin(me.creditLimit)}</b>
                </span>
              </div>
              <p className="mt-2 text-[12px] mute2">掛け払いの詳細はウォレット画面で確認できます。</p>
            </Section>

            <Section
              title="ログイン中のアカウント"
              description="複数のアカウントを切り替えて使えます（最大5件）。"
            >
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border)" }}>
                {accounts.map((account) => {
                  const active = account.handle === me.handle;
                  return (
                    <div key={account.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <Avatar name={account.displayName} src={account.avatarUrl} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-bold">{account.displayName}</div>
                        <div className="truncate text-[12px] muted">@{account.handle}</div>
                      </div>
                      {active ? (
                        <span className="chip shrink-0">ログイン中</span>
                      ) : (
                        <form action={switchAccountAction} className="shrink-0">
                          <input type="hidden" name="sessionId" value={account.id} />
                          <button type="submit" className="btn btn-outline px-3 py-1 text-[12px]">
                            切り替え
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <form action={logoutAction}>
                  <button type="submit" className="btn btn-outline">
                    ログアウト
                  </button>
                </form>
                <Link href="/login" className="btn btn-ghost">
                  別のアカウントでログイン
                </Link>
              </div>
            </Section>

            <Section
              title="IDの変更"
              description="IDは30日に1回まで、100🪙で変更できます。以前のIDは他の人が使えるようになります。"
            >
              <HandleChangeForm
                currentHandle={me.handle}
                balance={me.balance}
                cost={HANDLE_CHANGE_COST}
                locked={handleLocked}
                availableLabel={handleAvailableLabel}
              />
            </Section>

            <Section title="退会" description="アカウントとすべてのデータを削除します。この操作は取り消せません。">
              <DeleteAccountButton handle={me.handle} />
            </Section>
          </>
        )}

        {tab === "appearance" && (
          <Section title="テーマ" description="アプリの配色を選べます。">
            <ThemeSettings />
          </Section>
        )}

        {tab === "security" && (
          <>
            <Section title="パスワード" description="定期的に変更することをおすすめします。">
              <PasswordForm hasPassword={hasPassword} />
            </Section>
            <Section title="セッション" description="この端末以外のログインは、パスワード変更時に自動で解除されます。">
              <form action={logoutAction}>
                <button type="submit" className="btn btn-outline">
                  ログアウト
                </button>
              </form>
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
