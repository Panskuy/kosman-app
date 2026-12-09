# syntax=docker/dockerfile:1
#
# Image produksi KOSMAN.
#   Build aplikasi : docker build -t kosman .
#   Build migrator : docker build -t kosman-migrate --target migrator .
#   Migrasi DB     : docker run --rm --env-file .env kosman-migrate
#   Seed (sekali)  : docker run --rm --env-file .env kosman-migrate npx prisma db seed
#   Jalankan       : docker run -d --env-file .env -p 127.0.0.1:3000:3000 -v kosman-storage:/data/storage kosman
#
# Port di-bind ke 127.0.0.1 saja: yang membuka ke internet adalah reverse proxy (ATURAN-KODE §9).

ARG NODE_VERSION=22-alpine

# --- dependensi -------------------------------------------------------------
FROM node:${NODE_VERSION} AS deps
# openssl dibutuhkan engine Prisma di Alpine
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# postinstall menjalankan prisma generate
RUN npm ci

# --- build -------------------------------------------------------------------
FROM node:${NODE_VERSION} AS build
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Nilai palsu HANYA agar validasi env lolos saat build. Tidak ikut ke image akhir;
# nilai asli diberikan saat container dijalankan (--env-file).
ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=1 \
    DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" \
    BETTER_AUTH_SECRET="nilai-palsu-hanya-untuk-tahap-build-000000" \
    BETTER_AUTH_URL="http://localhost:3000"
RUN npm run build

# --- migrator: prisma migrate deploy / seed ----------------------------------
FROM build AS migrator
ENV BUILD_STANDALONE= DATABASE_URL= BETTER_AUTH_SECRET= BETTER_AUTH_URL=
CMD ["npx", "prisma", "migrate", "deploy"]

# --- runtime -------------------------------------------------------------------
FROM node:${NODE_VERSION} AS runner
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/data/storage

# Jalan sebagai user biasa, bukan root.
RUN addgroup -S -g 1001 kosman && adduser -S -u 1001 -G kosman kosman \
    && mkdir -p /data/storage && chown kosman:kosman /data/storage

COPY --from=build --chown=kosman:kosman /app/public ./public
COPY --from=build --chown=kosman:kosman /app/.next/standalone ./
COPY --from=build --chown=kosman:kosman /app/.next/static ./.next/static

USER kosman
VOLUME ["/data/storage"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
