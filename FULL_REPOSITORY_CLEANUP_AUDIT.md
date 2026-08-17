# Propie — Full Repository Cleanup Audit (Phase 1)

**Branch:** `chore/repo-architecture-cleanup-phase1`  
**Date:** 2026-08-09  
**Scope:** Inventory, dead-code analysis, HIGH-confidence cleanup only. No product/feature changes.

---

## Executive Summary

Propie is a dual-package monorepo (`src/` Fastify API + `web/` Vite React) with clear domain modules (properties, conversations, visits, agents, auth, media). Overall the codebase is **mostly wired**: few true orphans.

**Biggest problems**

1. **Legacy chat shim** — `/chats` still registered as HTTP 410 (intentional compat, not orphan).
2. **Split auth layout** — `src/routes` + `src/services/auth` vs `src/modules/auth` (schemas only).
3. **Duplicate schema history** — PostGIS enable/coords duplicated (011/021, 012/022); must retain for migrate runners.
4. **Dependency drift** — root `package.json` carries unused `uuid`, `@fastify/static`, Mapbox/React types.
5. **Dual lockfiles** — `pnpm-lock.yaml` (canonical) + `package-lock.json`.
6. **No GitHub Actions CI** in-repo; deploy via Render/Vercel docs.

**Biggest cleanup opportunities (safe now)**

- Delete unused `AppShell.tsx`.
- Remove deprecated unused `publishedPropertiesKey`.
- Drop unused root dependencies/types.
- Document (do not drop) chats 410, schema dups, agent_reviews table.

---

## Repository Map

```text
Propie/
├── src/                    # Fastify API
│   ├── app.ts, server.ts
│   ├── modules/            # domain modules (routes→controllers→services→repos)
│   ├── routes/             # auth, register, health, root
│   ├── services/auth/      # auth implementation (outside modules/)
│   ├── notifications/      # email/notification stack (outside modules/)
│   ├── middlewares/, database/, lib/, utils/, config/, constants/
│   └── shared/
├── web/                    # Vite React SPA
│   └── src/
│       ├── app/            # routes, modules/*, components, pages
│       ├── context/, features/, hooks/, lib/, styles/, theme/
│       └── main.tsx, sw.ts
├── tests/                  # Vitest (API)
├── e2e/                    # Playwright
├── scripts/                # db setup, audits, migrate helpers
├── docs/                   # audits & deploy notes
├── docker/, Dockerfile, docker-compose.yml, render.yaml, vercel.json
└── graphify-out/           # generated (gitignored)
```

### Backend routes (`src/app.ts`)

| Prefix | Module |
|--------|--------|
| `/`, health | root/health |
| `/auth`, register | routes + services/auth |
| `/properties` | properties |
| `/profile` | profiles |
| `/agent-applications` | agent-applications |
| `/geocoding` | geocoding |
| `/search` | search |
| `/favorites` | favorites |
| `/chats` | chats (**410 DEPRECATED**) |
| `/property-conversations` | property-conversations |
| `/property-visits` | property-visits |
| `/notifications` | notifications |
| `/agents` | agents |
| `/admin` | admin |
| `/media` | media |

### Frontend route surface (`web/src/app/routes.tsx`)

Explore, map, auth/register wizard, property details/share, profiles, favorites, mensajes, visitas, notificaciones, solicitudes-agentes, admin, mis-propiedades, publicar wizard.

---

## Dead Code Candidates

| Item | Location | Evidence | Confidence | Action |
|------|----------|----------|------------|--------|
| `AppShell` | `web/src/app/components/layout/AppShell.tsx` | Zero importers; pages use `pageShellStyle` directly | HIGH | DELETE |
| `publishedPropertiesKey` | `property-query-cache.ts` + re-export | `@deprecated`; no external consumers | HIGH | DELETE |
| `uuid` package | root `package.json` | No imports; code uses `crypto.randomUUID()` | HIGH | DELETE (dep) |
| `@fastify/static` | root `package.json` | Not registered in `app.ts` | HIGH | DELETE (dep) |
| `@types/mapbox-gl` | root `package.json` | Web uses `maplibre-gl` | HIGH | DELETE (dep) |
| `@types/react`, `@types/react-dom` | root `package.json` | Belong in `web/` only | HIGH | DELETE (dep) |
| `@types/sharp` | root `package.json` | Stub; sharp ships own types | HIGH | DELETE (dep) |
| `/chats` 410 stub | `src/modules/chats` | Intentional deprecation; tests assert 410 | HIGH | KEEP |
| Schema 011≡021 PostGIS | `src/database/schemas` | Exact duplicate enable; migrate history | HIGH | KEEP |
| Schema 012≈022 coords | same | Near-dup; history | HIGH | KEEP |
| `agent_reviews` table | schema 023 | Superseded by 024; no TS refs | MEDIUM | KEEP (DB history) |
| `EMAIL_TEMPLATE_IDS` / `CATALOG` aliases | `email-template.registry.ts` | Only re-exported; live code uses `EMAIL_TEMPLATE` | MEDIUM | INVESTIGATE |
| `canAccessConversation` alias | property-conversations | Thin `@deprecated` alias still exported | MEDIUM | KEEP |
| `Messages.tsx` name | agent-applications | Live route `solicitudes-agentes` (misnamed) | LOW | KEEP / rename later |
| `PropertyCard` vs Compact | explore | Both used (Favorites vs Explore) | LOW | KEEP |
| Explore offset pagination | explore-pagination | Legacy path still default | MEDIUM | INVESTIGATE |
| Unwired scripts | `scripts/audit-vercel-*`, migrate-supabase | Manual/docs; not proven obsolete | LOW | KEEP |
| `package-lock.json` | root | pnpm is packageManager | MEDIUM | INVESTIGATE |
| `docker/postgres/init` | docker/ | Compose mounts schemas, not this init | MEDIUM | INVESTIGATE |
| Login `console.log` | web Login/Register | Debug noise | MEDIUM | DELETE (later batch) |
| E2E publish-wizard screenshots | `e2e/screenshots/...` | Deleted in WIP tree; audit artifacts | MEDIUM | INVESTIGATE |

---

## Duplicate Implementations

| Concept | Implementations | Canonical | Recommendation |
|---------|-----------------|-----------|----------------|
| Chat API | `/chats` 410 vs `/property-conversations` | property-conversations | Keep 410 shim until clients gone |
| Property list cards | `PropertyCard`, `PropertyCompactCard`, map card media | Compact for explore; Card for favorites | Document; consolidate later |
| Splash | `pages/SplashScreen` wraps `components/SplashScreen` | Keep thin wrapper | Optional merge later |
| Register route helpers | copies in registrationProgress / registerSubmit | Pick one export | CONSOLIDATE later |
| PostGIS schema | 011/021, 012/022 | Latest numbers | KEEP both in history |
| Reviews tables | `agent_reviews` (023) vs user reviews (024) | 024 | KEEP migrations |
| Migrate scripts | `.sh` + `.mjs` | Either | Document; don't delete |
| Lockfiles | pnpm-lock + package-lock | pnpm-lock | Remove package-lock after confirm CI |

---

## Architecture Findings

| Finding | Location | Severity | Recommendation |
|---------|----------|----------|----------------|
| Auth split across `routes/`, `services/auth/`, `modules/auth` | backend | Medium | Phase 2: colocate under modules/auth |
| Notifications stack outside `modules/` | `src/notifications` | Low | Optional move |
| Business logic in large pages | PropertyDetails, Publish steps | Medium | Extract incrementally |
| Agent-applications page named Messages | web modules | Low | Rename for clarity |
| Publisher footer omits Visitas | AppFooterNav | Product | Keep (by design) |
| Graphify present | graphify-out/ | Positive | Keep using for audits |
| No in-repo GitHub Actions | `.github` missing | Medium | Document external CI |

---

## Dependency Findings

| Package | Usage | Recommendation |
|---------|-------|----------------|
| `uuid` | Unused | REMOVE |
| `@fastify/static` | Unused | REMOVE |
| `@types/mapbox-gl` | Unused (maplibre) | REMOVE |
| `@types/react` / `@types/react-dom` (root) | Wrong package | REMOVE from root |
| `@types/sharp` | Stub types | REMOVE (done) |
| `tsconfig-paths` | Build uses tsc-alias | INVESTIGATE |
| Web deps (RQ, maplibre, etc.) | Live | KEEP |

---

## Configuration Findings

| File | Finding | Recommendation |
|------|---------|----------------|
| `package.json` | Unused deps listed above | Clean HIGH set |
| `package-lock.json` | Dual lock with pnpm | INVESTIGATE then delete |
| `.env.example` | Mostly wired; missing some media/E2E vars | Document gaps; don't invent |
| `docker-compose.yml` | Single compose; app profile uses `npm` | Align to pnpm later |
| Playwright configs ×4 | Specialized variants | KEEP |
| No `.github/workflows` | No GA | Document |
| `graphify-out/`, `dist/`, `test-results/` | Generated | Already gitignored |

---

## Proposed Repository Structure

Keep current shape; normalize over time (Phase 2+):

```text
src/
  modules/<domain>/{routes,controllers,services,repositories,schemas,types}
  # migrate: services/auth → modules/auth
  # migrate: notifications → modules/notifications (optional)
web/src/
  app/modules/<feature>/...
  app/components/   # shared UI only
  lib/, hooks/, context/
```

Do **not** introduce new frameworks or a second architecture style.

---

## Cleanup Performed

Applied in this phase (HIGH confidence only):

```text
DELETED
  web/src/app/components/layout/AppShell.tsx

REMOVED (exports / deps)
  publishedPropertiesKey (cache + usePublishedProperties re-export)
  package.json deps: uuid, @fastify/static
  package.json devDeps: @types/mapbox-gl, @types/react, @types/react-dom, @types/sharp

MOVED / RENAMED / CONSOLIDATED
  (none in Phase 1)
```

Also updated: `pnpm-lock.yaml` via `pnpm install` after dep removals.

---

## Remaining Technical Debt

- `/chats` 410 shim (keep until mobile/web clients proven clear)
- Schema duplicate history (011/021, 012/022)
- Auth/notifications folder layout
- Property card variant consolidation
- `Messages.tsx` misnomer for agent applications
- Dual lockfile (`package-lock.json` vs pnpm)
- Unwired scripts (vercel audits, migrate-supabase)
- Explore legacy offset pagination
- Debug `console.log` in register/login
- No GitHub Actions in repo
- Web `tsconfig` `baseUrl` deprecation under TS 6/7 (pre-existing)

---

## Validation

| Check | Result |
|-------|--------|
| TypeScript (API) | PASS (`tsc --noEmit`) |
| TypeScript (web) | Pre-existing `baseUrl` deprecation (TS5101); no new errors from cleanup |
| ESLint | No root lint script configured |
| Unit/integration (vitest sample) | PASS (`smoke` + `routes` including `/chats` 410) |
| E2E | Not re-run (no intentional product behavior change) |
| Build | PASS (`pnpm run build`) |

---

## Notes

- Graphify used for dependency mapping (`chats` → 410; property-conversations live).
- Uncertain items marked INVESTIGATE/KEEP — never deleted on assumption.
- Phase 2 may tackle auth colocation, card consolidation, lockfile cleanup, and chats shim removal after client telemetry.

---

## Phase 1.5 — Deep Cleanup Verification

**Date:** 2026-08-16 · **Branch:** `chore/repo-architecture-cleanup-phase1`

### Verified clean

| Item | Verdict | Evidence |
|------|---------|----------|
| Package manager | **pnpm canonical** | `packageManager: pnpm@11.1.3`; Render builds with `npx pnpm install/build/start`; no `npm ci` anywhere; Dockerfile app profile uses `npm install` (works without a lock; compose app profile is opt-in dev-only) |
| `tsconfig-paths` | **Not required** | `start` = `node dist/server.js`; build = `tsc && tsc-alias`; no `-r tsconfig-paths/register` anywhere (docs reference is historical); built `dist/` verified free of unrewritten `@/` aliases |
| `scripts/` | **All KEEP** | `setup-db.sh` + `performance-baseline.mjs` wired in package.json; `dev.sh` in README; `migrate-supabase.{sh,mjs}` referenced by `docs/deploy-chat-access-migration-045.md` (production migration tooling); `audit-vercel-*` + `verify-vercel-compression`/`verify-cache-headers` documented in `docs/frontend-deployment-audit.md` / perf docs; `verify-{etag,keep-alive,response-logging,console-errors}.mjs`, `create-admin-user.sql`, `e2e-property-conversations.ts` are manual dev/ops tools (KEEP, self-documented) |
| Docker init | **Legacy, removed** | compose mounts `./src/database/schemas:/docker-entrypoint-initdb.d`; `docker/postgres/init/01-init.sql` (uuid-ossp + `healthcheck` table) had zero references — no code queries a `healthcheck` table |
| Explore pagination | **Legacy compat, documented** | Offset branch in `property-discovery.controller.ts` triggers only when a client explicitly sends `offset`; no frontend caller or test sends it to `/properties`; removal = API contract change → deferred to Phase 2 |
| `Messages.tsx` | **KEEP, rename in Phase 2** | Single consumer: lazy import in `routes.tsx` as `AgentApplications`; rename is mechanical but deferred per phase rules |
| Barrel exports | **Audited** | Only `export *` barrel is `web/src/features/register/validation/index.ts` (live consumers); `src/notifications/{index,templates/index}.ts` re-export only live symbols after alias removal |
| Commented-out code | **None found** | Regex scan for commented imports/functions/JSX across `src/` and `web/src`: zero matches |
| Dead-code markers | **1 valid TODO** | `src/config/email-verification-required.ts` (pending ResendEmailProvider deploy — valid); `LEGACY_PATH_PATTERN` in storage-reference is live runtime compat; PublishStep2 stale TODO removed |
| Dev artifacts | **Clean** | `localhost` only in legitimate dev fallbacks (`src/app.ts` CORS dev origins, `web/src/lib/api-base.ts` dev API base); no fake tokens/IDs in production code |
| Production logging | **Kept** | `server.ts` startup log, `pool.ts` "database connected" + error logs classified PRODUCTION/EXPECTED ERROR LOGGING |

### Removed

```text
FILES
  package-lock.json                                   (pnpm canonical; no npm ci consumer)
  docker/postgres/init/01-init.sql  (+ empty docker/) (never mounted; compose uses src/database/schemas)
  src/notifications/application/ports/push-provider.port.ts   (empty "future" interface, 0 consumers)
  src/notifications/application/ports/sms-provider.port.ts    (empty "future" interface, 0 consumers)

EXPORTS (all @deprecated aliases with zero callers)
  EMAIL_TEMPLATE_IDS       (email-template.registry.ts + templates/index.ts)
  EMAIL_TEMPLATE_CATALOG   (email-template.registry.ts + templates/index.ts)
  canAccessConversation    (can-access-conversation.repository.ts)
  upsertParticipantStates  (participant-states.repository.ts)
  isActiveParticipant      (participants.repository.ts)

DEPENDENCIES
  tsconfig-paths           (runtime never registers it; tsc-alias rewrites build paths)

DEBUG LOGGING (temporary; no behavior change)
  web/src/app/pages/Login.tsx            — "LOGIN RESPONSE" + response dump
  web/src/app/pages/RegisterDueño.tsx    — `Login con ${provider}` log
  web/src/app/pages/RegisterAgente.tsx   — `Login con ${provider}` log
  web/src/app/modules/publish/pages/PublishStep2.tsx — mediaItems dump + stale TODO
```

### Retained intentionally

- `/chats` 410 shim (compat; tests assert it)
- Legacy offset pagination branch (external-client API compat; Phase 2 decision)
- Schema history duplicates (011/021, 012/022) and `agent_reviews` migration
- `Login.tsx` "Recuperar contraseña" stub `onClick` console.log (placeholder for unimplemented forgot-password UI; documenting rather than leaving an empty handler)
- All `scripts/` files (see table above)
- Dockerfile/compose `npm run dev` app profile (dev-only; aligning to pnpm is a Phase 2 config change)
- `email-provider.port.ts` (live: implemented by development-email provider, consumed by notification service)

### Remaining ambiguous items (Phase 2)

- Auth split (`routes/` + `services/auth/` vs `modules/auth`)
- `Messages.tsx` → rename to `AgentApplications.tsx`
- PropertyCard variant consolidation
- Explore offset pagination removal (needs client telemetry)
- Dockerfile package-manager alignment (npm → pnpm)
- Web `tsconfig` `baseUrl` deprecation (TS5101, pre-existing)
- Forgot-password stub in Login

### New orphan scan

Graphify rebuilt after edits (1228 nodes / 3417 edges) plus a deterministic repo-wide importer scan of every `.ts/.tsx/.mjs` under `src/`, `web/src/`, `tests/`, `e2e/` (excluding entry points, tests, `.d.ts`). Result: only 2 orphans found — the push/sms provider ports — both removed. **Zero orphans remain.**

### Validation

| Check | Result |
|-------|--------|
| TypeScript API | **PASS** (`tsc --noEmit`, exit 0) |
| TypeScript web | Pre-existing `baseUrl` TS5101 only; **no new errors** |
| ESLint | No root lint script configured (unchanged) |
| Tests | **PASS 23/23** — `tests/notifications/*` + property-conversations `smoke`/`routes`/`permissions` (areas touched by alias removals), against local Postgres |
| Build (API) | **PASS** (`pnpm run build`); `dist/` verified free of unrewritten `@/` aliases (proves tsconfig-paths removal safe) |
| Build (web) | **PASS** (`pnpm --dir web run build`, Vite + PWA) |
| E2E | Not run — no route, auth, navigation, or runtime-behavior changes |
