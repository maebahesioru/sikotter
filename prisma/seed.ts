import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return "scrypt$" + salt + "$" + hash;
}

const ACHIEVEMENTS = [
  { key: "welcome", name: "ようこそ", description: "Sikotter に参加した", icon: "🦪", sortOrder: 0 },
  { key: "first_post", name: "初ポスト", description: "はじめてのポストを投稿した", icon: "✍️", sortOrder: 10 },
  { key: "posts_10", name: "常連", description: "10件のポストを投稿した", icon: "📝", sortOrder: 20 },
  { key: "posts_100", name: "看板住人", description: "100件のポストを投稿した", icon: "🏠", sortOrder: 30 },
  { key: "followers_10", name: "ちょっと人気", description: "フォロワーが10人になった", icon: "👥", sortOrder: 40 },
  { key: "followers_100", name: "有名人", description: "フォロワーが100人になった", icon: "🌟", sortOrder: 50 },
  { key: "likes_100", name: "いいね100", description: "累計100いいねを獲得した", icon: "❤️", sortOrder: 60 },
  { key: "handle_sold", name: "命名権", description: "ハンドルネームを売却した", icon: "🏷️", sortOrder: 70 },
  { key: "debt_repaid", name: "完済", description: "掛けを返済した", icon: "🪙", sortOrder: 80 },
];

const USERS = [
  { handle: "sikotter", displayName: "Sikotter公式", email: "admin@sikotter.local", bio: "Sikotter の運営アカウントです。2025年11月に生まれて、2026年に帰ってきました。🦪", role: "admin", balance: 10000, creditLimit: 0, isAdmin: true },
  { handle: "maeba", displayName: "まえば", email: "maeba@sikotter.local", bio: "Sikotter を作りました。好き嫌いは隠さずに言いたい派。", balance: 4200, creditLimit: 300 },
  { handle: "hikamer", displayName: "ヒカマー", email: "hikamer@sikotter.local", bio: "ヒカマニと音MADが好き。掛けは使いません（使いました）。", balance: 180, creditLimit: 500 },
  { handle: "tsumugi", displayName: "つむぎ", email: "tsumugi@sikotter.local", bio: "イラスト描きます。依頼はDMへ。🪙で投げ銭してくれたら喜びます。", balance: 2600, creditLimit: 0 },
  { handle: "north_lover", displayName: "北の民", email: "north@sikotter.local", bio: "north.rip のUIが好き。タイムラインとトレンドだけは譲れない。", balance: 900, creditLimit: 100 },
  { handle: "debtking", displayName: "掛け王", email: "debt@sikotter.local", bio: "残高より信用が大事。今は -260 🪙 です。", balance: -260, creditLimit: 400 },
  { handle: "lailala_fan", displayName: "ライララ民", email: "lailala@sikotter.local", bio: "YouTube コメントを X 風に読める lailala もやってます。", balance: 1500, creditLimit: 0 },
  { handle: "kome", displayName: "こめ", email: "kome@sikotter.local", bio: "白ごはんが主食。SNSは米と同じで、冷めても食べられます。", balance: 760, creditLimit: 200 },
  { handle: "natsu", displayName: "なつ", email: "natsu@sikotter.local", bio: "大学生。授業よりSNSのほうが長い。", balance: 640, creditLimit: 0 },
  { handle: "sora", displayName: "そら", email: "sora@sikotter.local", bio: "空の写真を撮るのが趣味です。", balance: 1120, creditLimit: 0 },
  { handle: "tako", displayName: "たこ", email: "tako@sikotter.local", bio: "たこ焼きが好き。以上。", balance: 330, creditLimit: 100 },
  { handle: "yuki", displayName: "ゆき", email: "yuki@sikotter.local", bio: "Vtuberの切り抜き見てます。", balance: 880, creditLimit: 0 },
  { handle: "maru", displayName: "まる", email: "maru@sikotter.local", bio: "まるいものに弱い。", balance: 1500, creditLimit: 0 },
  { handle: "neko", displayName: "ねこ", email: "neko@sikotter.local", bio: "猫とSNSは相性がいい。", balance: 420, creditLimit: 300 },
];

type SeedPost = { handle: string; body: string; hoursAgo: number; likes: string[]; dislikes?: string[]; replies?: { handle: string; body: string; hoursAgo: number }[] };

const POSTS: SeedPost[] = [
  {
    handle: "sikotter",
    body: "Sikotter 復活しました 🦪\n2025年11月に一度リリースして、バグだらけで、ソースも失われて、そこから作り直しました。\n\n・X風タイムライン\n・良くないねボタン\n・🪙経済と掛け払い\n・ハンドルネーム売却市場\n・実績\n\nよろしくお願いします。#Sikotter復活",
    hoursAgo: 2,
    likes: ["maeba", "hikamer", "tsumugi", "north_lover", "kome", "natsu", "sora", "tako", "yuki", "maru", "neko", "lailala_fan", "debtking"],
    replies: [
      { handle: "maeba", body: "おかえり。今度はソースを消さないようにバックアップを取ります。", hoursAgo: 1.8 },
      { handle: "north_lover", body: "トレンドに件数が出るの、地味に好きです。", hoursAgo: 1.6 },
    ],
  },
  { handle: "maeba", body: "前回のSikotterで一番ひどかったバグは、メール確認URLが localhost を指してたこと。今度は環境変数から組み立ててるので大丈夫です。", hoursAgo: 1.5, likes: ["sikotter", "hikamer", "kome", "natsu", "sora", "maru"], dislikes: ["debtking"] },
  { handle: "hikamer", body: "朝からSikotter見てる。タイムラインの並びが自然でいい感じ。#Sikotter復活", hoursAgo: 1.2, likes: ["maeba", "tsumugi", "north_lover", "neko"] },
  { handle: "north_lover", body: "north.rip みたいにトレンドに「57件のポスト」って出るの良い。あれだけで賑わって見える。", hoursAgo: 1, likes: ["maeba", "sikotter", "lailala_fan", "kome", "maru"], dislikes: ["tako"] },
  { handle: "tsumugi", body: "プロフィールのヘッダー画像、グラデでも十分きれいに出るのね。あとで描き下ろしにする。", hoursAgo: 0.8, likes: ["sikotter", "neko", "yuki"] },
  { handle: "debtking", body: "掛け払いの仕組みが面白すぎる。残高 -260 まで行ったけど与信400あるのでまだ生きてます。", hoursAgo: 0.6, likes: ["hikamer", "tako"], dislikes: ["maeba", "kome", "natsu"] },
  { handle: "lailala_fan", body: "ハンドル市場で公式アカウントが売られたら面白いのに、公式だから売れないらしい。残念。", hoursAgo: 0.5, likes: ["tsumugi", "maru"] },
  { handle: "maeba", body: "「良くないね」は正直に押せるのがコンセプトです。押された側は🪙が1減ります。つまり経済圏。", hoursAgo: 0.3, likes: ["sikotter", "hikamer", "north_lover", "kome", "sora", "yuki", "maru", "neko"], dislikes: ["debtking", "tako"] },
  { handle: "hikamer", body: "音MAD用の素材、Sikotterでも探せるようにしたい。#音MAD", hoursAgo: 5, likes: ["kome", "maru", "natsu"] },
  { handle: "tsumugi", body: "投げ銭のテスト。まえばさんに 50🪙 送ってみた。", hoursAgo: 4, likes: ["maeba", "sikotter"] },
  { handle: "north_lover", body: "PWA対応してるのでホーム画面に追加できます。地味に嬉しい。", hoursAgo: 3, likes: ["sikotter", "maeba", "sora", "yuki", "kome"] },
  { handle: "sikotter", body: "不具合報告はこのアカウントへのリプライまで。 #Sikotter復活", hoursAgo: 2.5, likes: ["maeba", "tsumugi", "neko", "maru"] },
  { handle: "sora", body: "空の写真を上げる場所としても使えそう。#空 #写真好きな人と繋がりたい", hoursAgo: 6, likes: ["yuki", "maru"] },
  { handle: "kome", body: "白ごはんの話をしてもいいSNSですか。", hoursAgo: 7, likes: ["maeba", "hikamer", "tako", "neko"], replies: [{ handle: "sikotter", body: "歓迎します。🪙も白ごはんも大事。", hoursAgo: 6.5 }] },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "sikotter-admin-2026";
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({ where: { key: a.key }, update: a, create: a });
  }

  const firstBoot = (await prisma.user.count()) === 0;
  const ids: Record<string, string> = {};

  for (const u of USERS) {
    const existing = await prisma.user.findUnique({ where: { handle: u.handle } });
    if (existing) {
      ids[u.handle] = existing.id;
      continue;
    }
    if (!firstBoot) continue;
    const user = await prisma.user.create({
      data: {
        handle: u.handle,
        displayName: u.displayName,
        email: u.email,
        emailVerifiedAt: new Date(),
        passwordHash: hashPassword(u.isAdmin ? adminPassword : "sikotter-demo"),
        bio: u.bio,
        role: u.role ?? "user",
        balance: u.balance,
        creditLimit: u.creditLimit,
      },
    });
    ids[u.handle] = user.id;
    await prisma.userAchievement.create({ data: { userId: user.id, achievementKey: "welcome" } }).catch(() => undefined);
  }

  if (firstBoot) {
    for (const p of POSTS) {
      const authorId = ids[p.handle];
      if (!authorId) continue;
      const createdAt = new Date(Date.now() - p.hoursAgo * 3600000);
      const post = await prisma.post.create({
        data: {
          authorId,
          body: p.body,
          createdAt,
          likeCount: p.likes.filter((h) => ids[h]).length,
          dislikeCount: (p.dislikes ?? []).filter((h) => ids[h]).length,
        },
      });
      for (const h of p.likes) {
        if (!ids[h]) continue;
        await prisma.like.create({ data: { userId: ids[h], postId: post.id } }).catch(() => undefined);
      }
      for (const h of p.dislikes ?? []) {
        if (!ids[h]) continue;
        await prisma.dislike.create({ data: { userId: ids[h], postId: post.id } }).catch(() => undefined);
      }
      let replyCount = 0;
      for (const r of p.replies ?? []) {
        if (!ids[r.handle]) continue;
        const reply = await prisma.post.create({
          data: { authorId: ids[r.handle], body: r.body, parentId: post.id, createdAt: new Date(Date.now() - r.hoursAgo * 3600000) },
        });
        replyCount += 1;
        await prisma.like.create({ data: { userId: authorId, postId: reply.id } }).catch(() => undefined);
        await prisma.post.update({ where: { id: reply.id }, data: { likeCount: 1 } });
      }
      if (replyCount) await prisma.post.update({ where: { id: post.id }, data: { replyCount } });
    }

    const all = Object.values(ids);
    for (const a of all) {
      for (const b of all) {
        if (a === b) continue;
        await prisma.follow.upsert({
          where: { followerId_followingId: { followerId: a, followingId: b } },
          update: {},
          create: { followerId: a, followingId: b },
        }).catch(() => undefined);
      }
    }

    for (const l of [ { handle: "debtking", price: 1200 }, { handle: "north_lover", price: 2400 } ]) {
      const sellerId = ids[l.handle];
      if (!sellerId) continue;
      await prisma.handleSale.create({ data: { handle: l.handle, sellerId, price: l.price } }).catch(() => undefined);
    }
  }

  const maeba = ids["maeba"];
  if (maeba && (await prisma.walletTransaction.count({ where: { userId: maeba } })) === 0) {
    await prisma.walletTransaction.create({ data: { userId: maeba, amount: 300, kind: "signup", memo: "参加祝い", balanceAfter: 300 } });
    await prisma.walletTransaction.create({ data: { userId: maeba, amount: 2, kind: "post_reward", memo: "ポスト報酬", balanceAfter: 302 } });
    await prisma.walletTransaction.create({ data: { userId: maeba, amount: 50, kind: "tip_received", memo: "投げ銭 (tsumugi)", balanceAfter: 352 } });
  }

  console.log("seed done:", Object.keys(ids).length, "users,", await prisma.post.count(), "posts,", await prisma.like.count(), "likes");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
