FROM oven/bun:1 AS base
WORKDIR /app

# install dependencies di root monorepo (frozen lockfile untuk reproduktibilitas)
COPY package.json bun.lock ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
RUN bun install --frozen-lockfile

COPY packages/shared packages/shared
COPY apps/api apps/api

WORKDIR /app/apps/api
ENV NODE_ENV=production
EXPOSE 8787
CMD ["bun", "run", "src/index.ts"]
