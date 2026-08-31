FROM node:22-alpine
RUN corepack enable && corepack prepare pnpm@11.1.3 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/registration/package.json packages/registration/

RUN pnpm install --frozen-lockfile --prod=false

COPY apps/api/ apps/api/
COPY packages/registration/ packages/registration/

RUN pnpm --filter @propie/api build

EXPOSE 3000
CMD ["pnpm", "--filter", "@propie/api", "start"]
