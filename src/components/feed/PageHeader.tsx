import Link from "next/link";

/** 画面上部の固定ヘッダ。children にタブ等を並べる。 */
export function PageHeader({
  title,
  subtitle,
  back,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  children?: React.ReactNode;
}) {
  return (
    <header
      className="sticky top-0 z-20 border-b backdrop-blur"
      style={{ background: "color-mix(in srgb, var(--bg) 88%, transparent)", borderColor: "var(--border)" }}
    >
      <div className="flex items-center gap-2 px-4 py-2.5">
        {back && (
          <Link
            href={back}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-[var(--bg-hover)]"
            aria-label="戻る"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-[19px] font-extrabold">{title}</h1>
          {subtitle && <p className="truncate text-[12px] muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}
