# Architecture Baseline

**Date:** 2026-08-25  
**Layout:** pnpm workspace monorepo

## Structure

```
/
├── apps/
│   ├── api/           @propie/api          Fastify
│   │   ├── src/       modules, database, routes, middlewares, lib, utils, config
│   │   ├── tests/     unit/integration (vitest)
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/           @propie/web          Vite React SPA
│       ├── src/       app/modules/*, components, hooks, lib, theme
│       ├── tests/     frontend unit tests
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   └── registration/  @propie/registration-validation
├── e2e/               Playwright (crosses API + web)
├── scripts/           dev.sh, setup-db.sh, migrate-supabase.mjs, performance-baseline.mjs
├── docs/
└── (root)             orchestrator package.json, vitest.config.ts, playwright configs, docker-compose
```

## Dependency direction

- `apps/api` → `packages/registration`
- `apps/web` → `packages/registration`
- No cross-app imports (web never imports from api or vice versa)

## Architecture rules

- Feature modules own UI + HTTP (web)
- `app/components` and `lib` do NOT import from `modules/`
- Pages do not call `apiFetch` directly
- Backend: routes → controllers → services → repositories → database
- No SQL in services (opportunistic migration to repos)

## Deploy

- API: Render (render.yaml)
- Web: Vercel (vercel.json, Root Directory = /)
