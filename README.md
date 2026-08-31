# Propie

Real estate marketplace connecting owners, agents and clients.

## Monorepo structure

```
apps/api/       Fastify API (TypeScript, PostgreSQL + PostGIS, Supabase Storage)
apps/web/       Vite React SPA (TailwindCSS, React Query, MapLibre)
packages/registration/  Shared validation limits (API + web)
e2e/            Playwright E2E tests
scripts/        Dev tooling (setup-db, migrate, perf baseline)
docs/           Architecture + ops docs
```

## Setup

```bash
# Prerequisites: Node 22+, pnpm 11+, Docker

pnpm install

# Start Postgres
pnpm db:up

# Apply schemas
pnpm db:setup

# Start API (port 3000) + Web (port 5173)
scripts/dev.sh

# Or individually:
pnpm dev:api
pnpm dev:web
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` / `pnpm dev:api` | Start API in watch mode |
| `pnpm dev:web` | Start web dev server |
| `pnpm build` | Build API |
| `pnpm build:web` | Build web for production |
| `pnpm typecheck` | TypeScript check (API + web) |
| `pnpm test` | Unit/integration tests |
| `pnpm test:e2e` | Playwright E2E |
| `pnpm db:setup` | Apply DB schemas |
| `pnpm db:reset` | Destroy + recreate DB |

## Deploy

- **API:** Render (`render.yaml`)
- **Web:** Vercel (`vercel.json`)
