import Link from "next/link";

export function ScreenHeader({
  title,
  subtitle,
  backHref = "/",
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  return (
    <div
      className="sticky top-0 z-20 flex items-center gap-3 border-b px-2 py-2 backdrop-blur"
      style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 82%, transparent)" }}
    >
      <Link
        href={backHref}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[18px] hover:bg-[var(--bg-hover)]"
        aria-label="戻る"
      >
        ←
      </Link>
      <div className="min-w-0">
        <h1 className="truncate text-[17px] font-extrabold leading-tight">{title}</h1>
        {subtitle && <p className="truncate text-[12px] muted">{subtitle}</p>}
      </div>
    </div>
  );
}
