import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export const dynamic = "force-dynamic";

/** 監視用ヘルスチェック。DB まで疎通したときだけ ok:true。 */
export async function GET() {
  const started = Date.now();
  try {
    const users = await prisma.user.count();
    const posts = await prisma.post.count();
    return NextResponse.json({
      ok: true,
      service: "sikotter",
      version: process.env.npm_package_version ?? "0.1.0",
      users,
      posts,
      ms: Date.now() - started,
    });
  } catch (error) {
    console.error("[health] db check failed", error);
    return NextResponse.json({ ok: false, service: "sikotter", error: "db_unreachable" }, { status: 503 });
  }
}
