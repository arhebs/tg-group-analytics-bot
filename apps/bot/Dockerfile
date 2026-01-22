# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/bot/package.json apps/bot/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /repo
COPY --from=deps /repo/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./
COPY apps/bot ./apps/bot
COPY packages/shared ./packages/shared
RUN npm -w packages/shared run build
RUN npm -w apps/bot run build

FROM node:22-alpine AS runtime
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=build /repo/apps/bot/dist ./apps/bot/dist
COPY --from=build /repo/packages/shared/dist ./packages/shared/dist
COPY --from=build /repo/packages/shared/migrations ./packages/shared/migrations
COPY --from=build /repo/apps/bot/package.json ./apps/bot/package.json
COPY --from=build /repo/packages/shared/package.json ./packages/shared/package.json
CMD ["node", "apps/bot/dist/index.js"]
