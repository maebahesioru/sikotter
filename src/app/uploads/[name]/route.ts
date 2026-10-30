import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

/** ファイル名は生成した uuid + 拡張子のみ許可する（パストラバーサル対策）。 */
const NAME_RE = /^[a-zA-Z0-9_-]{8,64}\.(png|jpg|jpeg|webp|gif)$/;

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  if (!NAME_RE.test(name)) return new Response("Not Found", { status: 404 });
  const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  const type = CONTENT_TYPES[ext];
  if (!type) return new Response("Not Found", { status: 404 });

  try {
    const file = await readFile(path.join(process.cwd(), "uploads", path.basename(name)));
    return new Response(new Uint8Array(file), {
      headers: {
        "content-type": type,
        "x-content-type-options": "nosniff",
        "content-length": String(file.byteLength),
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}
