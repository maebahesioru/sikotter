import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;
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

  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "uploads");
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  } catch {
    return Response.json({ error: "画像を保存できませんでした" }, { status: 500 });
  }

  return Response.json({ url: `/uploads/${name}` });
}
