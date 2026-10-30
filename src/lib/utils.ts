import { formatDistanceToNowStrict, format } from "date-fns";
import { ja } from "date-fns/locale";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function relativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "たった今";
  return formatDistanceToNowStrict(d, { addSuffix: true, locale: ja });
}

export function absoluteTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "yyyy年M月d日 H:mm", { locale: ja });
}

export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}千`;
  if (n < 100000000) return `${(n / 10000).toFixed(1).replace(/\.0$/, "")}万`;
  return `${(n / 100000000).toFixed(1).replace(/\.0$/, "")}億`;
}

export function coin(n: number): string {
  return `${n.toLocaleString("ja-JP")} 🪙`;
}

const HANDLE_RE = /^[a-z0-9_]{3,15}$/;

export function normalizeHandle(input: string): string {
  return input.trim().toLowerCase().replace(/^@/, "");
}

export function isValidHandle(input: string): boolean {
  return HANDLE_RE.test(normalizeHandle(input));
}

export function extractMentions(text: string): string[] {
  const found = text.match(/@([a-z0-9_]{3,15})/gi) ?? [];
  return Array.from(new Set(found.map((m) => m.slice(1).toLowerCase())));
}

export function extractHashtags(text: string): string[] {
  const found = text.match(/#([^\s#]{1,30})/g) ?? [];
  return Array.from(new Set(found.map((m) => m.slice(1))));
}

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function avatarColor(seed: string): string {
  const colors = ["#f43f5e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#6366f1", "#14b8a6"];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 100000;
  return colors[h % colors.length];
}

export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://sikotter.hikamers.app";
}
