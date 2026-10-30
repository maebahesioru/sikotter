# Sikotter 🦪

2025年11月に一度リリースされ、バグとともに消えた国産SNS「Sikotter」の復活実装です。

- X(Twitter) 風の 3 カラム UI・3 テーマ(dim / dark / light)
- 良くないねボタン（押された側は 🪙 が減る）
- 🪙 経済システム（投稿報酬・投げ銭・掛け払い＝残高マイナスまで使える与信）
- ハンドルネーム売却市場
- 実績
- アカウント切替（1ブラウザで最大5アカウント）
- PWA（ホーム画面に追加可）

## スタック

Next.js 16 (App Router) / React 19 / TypeScript / Tailwind CSS v4 / Prisma 6 / PostgreSQL

## ローカル開発

```bash
docker run -d --name sikotter-devdb -p 5433:5432 -e POSTGRES_USER=sikotter -e POSTGRES_PASSWORD=sikotter -e POSTGRES_DB=sikotter postgres:16-alpine
cp .env.example .env
pnpm install
pnpm prisma migrate deploy
pnpm db:seed
pnpm dev
```

## 本番

```bash
docker build -t sikotter .
docker run -p 3000:3000 -e DATABASE_URL=... -e NEXT_PUBLIC_SITE_URL=https://sikotter.hikamers.app sikotter
```

起動時に `prisma migrate deploy`（最大10回リトライ）を実行し、`SEED_ON_START=1` のときだけ初期データを投入します（ユーザーが既にいる場合はスキップ）。

## 環境変数

| 変数 | 説明 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 接続文字列 |
| `NEXT_PUBLIC_SITE_URL` | 公開URL（メール確認リンク等の生成に使用） |
| `SEED_ON_START` | 1 で初回起動時にシード |
| `SEED_ADMIN_PASSWORD` | 初回シード時の管理者パスワード |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | 任意。設定すると Discord ログインが出る |
| `X_CLIENT_ID` / `X_CLIENT_SECRET` | 任意。設定すると X ログイン（OAuth2 + PKCE）が出る |

外部ログインのリダイレクトURIは `${NEXT_PUBLIC_SITE_URL}/api/auth/<provider>/callback`（provider は `discord` / `x`）。資格情報が未設定のプロバイダはログイン画面にボタンを出しません。

運用: `GET /api/health` が DB 疎通込みで `{"ok":true}` を返します（監視用）。

## 免責

個人が趣味で作った SNS です。投稿内容の責任は投稿者に帰属します。
