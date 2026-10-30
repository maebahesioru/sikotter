#!/bin/sh
set -e
echo "[sikotter] running migrations..."
for i in 1 2 3 4 5 6 7 8 9 10; do
  if pnpm prisma migrate deploy; then
    echo "[sikotter] migrations ok"
    break
  fi
  echo "[sikotter] migrate failed (attempt $i), retrying in 3s..."
  sleep 3
  if [ "$i" = "10" ]; then echo "[sikotter] giving up on migrations"; fi
done
if [ "${SEED_ON_START:-0}" = "1" ]; then
  echo "[sikotter] seeding..."
  pnpm db:seed || echo "[sikotter] seed skipped/failed"
fi
exec pnpm start
