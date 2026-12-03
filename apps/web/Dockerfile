FROM oven/bun:1 AS base
WORKDIR /app

COPY package.json bun.lock ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/web/package.json apps/web/package.json
RUN bun install --frozen-lockfile

COPY packages/shared packages/shared
COPY apps/web apps/web

WORKDIR /app/apps/web
ENV NODE_ENV=production
# adapter-bun mewajibkan build dengan runtime bun
RUN bun run build

EXPOSE 3000
CMD ["bun", "run", "build/index.js"]
