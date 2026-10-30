import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;

/** 拡張子と実体が食い違うファイルを保存しないための先頭バイト判定。 */
function matchesSignature(type: string, bytes: Uint8Array): boolean {
  if (type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/gif") return bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  if (type === "image/webp") {
    return (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  return false;
}
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** 画像を1枚アップロードする。multipart の file フィールドを受け取る。 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "ログインが必要です" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "リクエストの形式が不正です" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "画像ファイルがありません" }, { status: 400 });

  const ext = EXTENSIONS[file.type];
  if (!ext) {
    return Response.json({ error: "PNG / JPEG / WebP / GIF のみアップロードできます" }, { status: 415 });
  }
  if (file.size === 0) return Response.json({ error: "ファイルが空です" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "画像は5MBまでです" }, { status: 413 });

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(file.type, buffer)) {
    return Response.json({ error: "画像として読み込めないファイルです" }, { status: 415 });
  }

  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "uploads");
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), buffer);
  } catch {
    return Response.json({ error: "画像を保存できませんでした" }, { status: 500 });
  }

  return Response.json({ url: `/uploads/${name}` });
}
