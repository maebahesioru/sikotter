import { headers } from "next/headers";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const SWEEP_THRESHOLD = 5000;

/** 期限切れのバケットを間引く（長時間稼働でもメモリが増え続けないように）。 */
function sweep(now: number): void {
  if (buckets.size < SWEEP_THRESHOLD) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfter: number };

/**
 * 固定ウィンドウの簡易レート制限。単一コンテナ前提のためメモリ上に持つ。
 * 複数レプリカに増やす場合は Redis 等の共有ストアに置き換えること。
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { ok: true };
}

/** 成功したらカウンタを消す（正しいログインで失敗回数をリセットする）。 */
export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

/** リバースプロキシ配下のクライアントIP。Traefik / Cloudflare のヘッダ順に見る。 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? "unknown";
}

/** 「N秒後に再試行してください」形式のメッセージ。 */
export function retryMessage(prefix: string, retryAfter: number): string {
  return prefix + "。あと " + retryAfter + " 秒待ってから再度お試しください";
}
