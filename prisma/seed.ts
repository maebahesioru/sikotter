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
  { key: "debt_free", name: "完済", description: "掛けを完済し与信を得た", icon: "🪙", sortOrder: 80 },
  { key: "goodwill", name: "良くないね耐性", description: "良くないねを10回以上受けても活動している", icon: "🛡️", sortOrder: 90 },
];

const USERS = [
  { handle: "sikotter", displayName: "Sikotter公式", email: "admin@sikotter.local", bio: "Sikotter の運営アカウントです。2025年11月に生まれて、2026年に帰ってきました。🦪", role: "admin", balance: 10000, creditLimit: 0, isAdmin: true },
  { handle: "maeba", displayName: "まえば", email: "maeba@sikotter.local", bio: "Sikotter を作りました。好き嫌いは隠さずに言いたい派。", balance: 4200, creditLimit: 300 },
  { handle: "hikamer", displayName: "ヒカマー", email: "hikamer@sikotter.local", bio: "ヒカマニと音MADが好き。掛けは使いません（使いました）。", balance: 180, creditLimit: 500 },
  { handle: "tsumugi", displayName: "つむぎ", email: "tsumugi@sikotter.local", bio: "イラスト描きます。依頼はDMへ。🪙で投げ銭してくれたら喜びます。", balance: 2600, creditLimit: 0 },
  { handle: "north_lover", displayName: "北の民", email: "north@sikotter.local", bio: "north.rip のUIが好き。タイムラインとトレンドだけは譲れない。", balance: 900, creditLimit: 100 },
  { handle: "debtking", displayName: "掛け王", email: "debt@sikotter.local", bio: "残高より信用が大事。今は -260 🪙 です。", balance: -260, creditLimit: 400 },
  { handle: "lailala_fan", displayName: "ライララ民", email: "lailala@sikotter.local", bio: "YouTube コメントを X 風に読める lailala もやってます。", balance: 1500, creditLimit: 0 },
];

const POSTS = [
  { handle: "sikotter", body: "Sikotter 復活しました 🦪\n2025年11月に一度リリースして、バグだらけで、ソースも失われて、そこから作り直しました。\n\n・X風タイムライン\n・良くないねボタン\n・🪙経済と掛け払い\n・ハンドルネーム売却市場\n・実績\n\nよろしくお願いします。#Sikotter復活", hoursAgo: 2, likes: 42, replies: 2 },
  { handle: "maeba", body: "前回のSikotterで一番ひどかったバグは、メール確認URLが localhost を指してたこと。今度は環境変数から組み立ててるので大丈夫です。", hoursAgo: 1.5, likes: 18, dislikes: 2 },
  { handle: "hikamer", body: "朝からSikotter見てる。タイムラインの並びが自然でいい感じ。#Sikotter復活", hoursAgo: 1.2, likes: 9 },
  { handle: "north_lover", body: "north.rip みたいにトレンドに「57件のポスト」って出るの良い。あれだけで賑わって見える。", hoursAgo: 1, likes: 12, dislikes: 1 },
  { handle: "tsumugi", body: "プロフィールのヘッダー画像、グラデでも十分きれいに出るのね。あとで描き下ろしにする。", hoursAgo: 0.8, likes: 7 },
  { handle: "debtking", body: "掛け払いの仕組みが面白すぎる。残高 -260 まで行ったけど与信400あるのでまだ生きてます。", hoursAgo: 0.6, likes: 5, dislikes: 3 },
  { handle: "lailala_fan", body: "ハンドル市場で公式アカウントが売られたら面白いのに、公式だから売れないらしい。残念。", hoursAgo: 0.5, likes: 4 },
  { handle: "maeba", body: "「良くないね」は正直に押せるのがコンセプトです。押された側は🪙が1減ります。つまり経済圏。", hoursAgo: 0.3, likes: 11, dislikes: 4 },
  { handle: "hikamer", body: "音MAD用の素材、Sikotterでも探せるようにしたい。#音MAD", hoursAgo: 5, likes: 6 },
  { handle: "tsumugi", body: "投げ銭のテスト。まえばさんに 50🪙 送ってみた。", hoursAgo: 4, likes: 3 },
  { handle: "north_lover", body: "PWA対応してるのでホーム画面に追加できます。地味に嬉しい。", hoursAgo: 3, likes: 8 },
  { handle: "sikotter", body: "不具合報告はこのアカウントへのリプライまで。 #Sikotter復活", hoursAgo: 2.5, likes: 15 },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "sikotter-admin-2026";
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({ where: { key: a.key }, update: a, create: a });
  }

  const created: Record<string, string> = {};
  const firstBoot = (await prisma.user.count()) === 0;
  for (const u of USERS) {
    const existing = await prisma.user.findUnique({ where: { handle: u.handle } });
    const data = {
      handle: u.handle,
      displayName: u.displayName,
      email: u.email,
      emailVerifiedAt: new Date(),
      passwordHash: hashPassword(u.isAdmin ? adminPassword : "sikotter-demo"),
      bio: u.bio,
      role: u.role ?? "user",
      balance: u.balance,
      creditLimit: u.creditLimit,
    };
    if (!firstBoot && !existing) continue;
    const user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data })
      : await prisma.user.create({ data });
    created[u.handle] = user.id;
    await prisma.userAchievement.upsert({
      where: { userId_achievementKey: { userId: user.id, achievementKey: "welcome" } },
      update: {},
      create: { userId: user.id, achievementKey: "welcome" },
    });
  }

  if (firstBoot) {
    for (const p of POSTS) {
      const authorId = created[p.handle];
      if (!authorId) continue;
      await prisma.post.create({
        data: {
          authorId,
          body: p.body,
          likeCount: p.likes,
          dislikeCount: p.dislikes ?? 0,
          replyCount: p.replies ?? 0,
          createdAt: new Date(Date.now() - p.hoursAgo * 3600000),
        },
      });
    }
  }

  const all = Object.values(created);
  if (firstBoot) for (const a of all) {
    for (const b of all) {
      if (a === b) continue;
      await prisma.follow.upsert({
        where: { followerId_followingId: { followerId: a, followingId: b } },
        update: {},
        create: { followerId: a, followingId: b },
      }).catch(() => undefined);
    }
  }

  if (firstBoot) {
  const listings = [ { handle: "debtking", price: 1200 }, { handle: "north_lover", price: 2400 } ];
  for (const l of listings) {
    const sellerId = created[l.handle];
    const exists = await prisma.handleSale.findFirst({ where: { sellerId, status: "open" } });
    if (!exists) await prisma.handleSale.create({ data: { handle: l.handle, sellerId, price: l.price } });
  }

  }
  const maeba = created["maeba"];
  if (maeba) {
    const count = await prisma.walletTransaction.count({ where: { userId: maeba } });
    if (count === 0) {
      await prisma.walletTransaction.create({ data: { userId: maeba, amount: 300, kind: "signup", memo: "参加祝い", balanceAfter: 300 } });
      await prisma.walletTransaction.create({ data: { userId: maeba, amount: 2, kind: "post_reward", memo: "ポスト報酬", balanceAfter: 302 } });
      await prisma.walletTransaction.create({ data: { userId: maeba, amount: 50, kind: "tip_received", memo: "投げ銭 (tsumugi)", balanceAfter: 352 } });
    }
  }

  console.log("seed done:", Object.keys(created).length, "users,", await prisma.post.count(), "posts");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
