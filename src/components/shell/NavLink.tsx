"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  search: "M10.5 3a7.5 7.5 0 1 0 4.55 13.46l4.24 4.24 1.42-1.42-4.24-4.24A7.5 7.5 0 0 0 10.5 3m0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11",
  bell: "M12 2a6 6 0 0 0-6 6v4.6L4 17h16l-2-4.4V8a6 6 0 0 0-6-6m0 20a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3",
  wallet: "M3 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-2v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2 0v13h14v-3h-4a3 3 0 0 1 0-6h4V6z",
  market: "M4 4h16l-1.5 12.5a2 2 0 0 1-2 1.8H7.5a2 2 0 0 1-2-1.8L4 4zm0-2a2 2 0 0 0-2 2.2l1.5 12.5A4 4 0 0 0 7.5 20.3h9a4 4 0 0 0 4-3.6L22 4.2A2 2 0 0 0 20 2zM9 7v6m6-6v6",
  trophy: "M7 4h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 15.9V18h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 13H8a4 4 0 0 1-4-4V6h3zm0 4H6v1a2 2 0 0 0 1 1.7zm12 0h-1v2.7A2 2 0 0 0 19 9z",
  user: "M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9m0 11c4 0 7 2 7 4.5V21H5v-2.5C5 16 8 14 12 14",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4m-1.2-8h2.4l.4 2.4a7.6 7.6 0 0 1 1.9 1.1l2.3-.8 1.2 2.1-1.8 1.6c.1.5.2 1.1.2 1.6l1.8 1.4-1.1 2.2-2.4-.6c-.5.5-1.1.9-1.7 1.2L13 22h-2.4l-.4-2.4c-.7-.3-1.3-.6-1.9-1.1l-2.3.8L4.8 17l1.8-1.6a7 7 0 0 1 0-2.8L4.8 11l1.2-2.1 2.3.8c.6-.5 1.2-.9 1.9-1.1z",
};

export function NavLink({
  href,
  icon,
  label,
  exact = false,
}: {
  href: string;
  icon: keyof typeof ICONS | string;
  label: string;
  exact?: boolean;
}) {
  const pathname = usePathname() || "/";
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const d = ICONS[icon] ?? ICONS.home;
  return (
    <Link href={href} className={`navlink ${active ? "navlink-active" : ""}`} aria-current={active ? "page" : undefined}>
      <svg className="navicon" width="26" height="26" viewBox="0 0 24 24" fill="currentColor" style={{ color: active ? "var(--accent)" : "var(--text)" }}>
        <path d={d} />
      </svg>
      <span className="hide-sm">{label}</span>
    </Link>
  );
}

export function NavIcon({ icon }: { icon: keyof typeof ICONS }) {
  const d = ICONS[icon] ?? ICONS.home;
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
      <path d={d} />
    </svg>
  );
}
