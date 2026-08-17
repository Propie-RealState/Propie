# Phase 2A — Auth Colocation & Boundary Normalization

**Date:** 2026-08-16  
**Branch:** `chore/repo-architecture-cleanup-phase1`  
**Scope:** Auth ownership only. No API/behavior/UI/DB changes.

---

## Executive Summary

Auth is now owned by a single canonical module:

```text
src/modules/auth/
├── routes/      # auth.routes.ts, register.route.ts
├── services/    # login, jwt, session, refresh, logout, password-reset, email-verification, cleanup
├── schemas/     # auth, register, roles (already here)
└── utils/       # hash-password (already here)
```

Previously Auth was split across `src/routes/`, `src/services/auth/`, and `src/modules/auth/` (schemas only). That transitional layout is gone: `src/services/` no longer exists; `src/routes/` retains only non-auth `health.route.ts` and `root.route.ts`.

Public endpoints, JWT/session semantics, RBAC, registration, and verification behavior are unchanged.

---

## Before Architecture

```text
HTTP /auth/*
    ↓
src/routes/auth.routes.ts
src/routes/register.route.ts
    ↓
src/services/auth/*          (login, jwt, session, refresh, logout, password-reset, email-verification, cleanup)
    ↓
src/modules/auth/schemas/*   (Zod)
src/modules/auth/utils/hash-password.ts
    ↓
src/database/repositories/{user,session,email-verification,password-reset}
src/modules/profiles/*       (profile payload for /auth/me, register profile row)
src/notifications            (outbound verification email)
```

Consumers of `services/auth`:

- `src/middlewares/auth.middleware.ts` → JWT verify
- `src/modules/media/routes/media.routes.ts` → media capability tokens
- auth/media/visit/conversation tests + fixtures
- `scripts/e2e-property-conversations.ts`

---

## After Architecture

```text
HTTP /auth/*  (unchanged paths)
    ↓
src/modules/auth/routes/{auth.routes,register.route}.ts
    ↓
src/modules/auth/services/*
src/modules/auth/schemas/*
src/modules/auth/utils/hash-password.ts
    ↓
src/database/repositories/*   (identity persistence — kept shared intentionally)
src/modules/profiles/*        (profile payloads — still domain-owned)
src/notifications             (outbound email infra — unchanged)
```

`src/app.ts` registers:

```text
./modules/auth/routes/auth.routes
./modules/auth/routes/register.route
```

Middleware remains in `src/middlewares/` (cross-cutting HTTP concern, not Auth domain logic). It imports JWT helpers from `@/modules/auth/services/jwt`.

---

## Files Moved

| From | To |
|------|----|
| `src/routes/auth.routes.ts` | `src/modules/auth/routes/auth.routes.ts` |
| `src/routes/register.route.ts` | `src/modules/auth/routes/register.route.ts` |
| `src/services/auth/auth.service.ts` | `src/modules/auth/services/auth.service.ts` |
| `src/services/auth/cleanup.ts` | `src/modules/auth/services/cleanup.ts` |
| `src/services/auth/email-verification.service.ts` | `src/modules/auth/services/email-verification.service.ts` |
| `src/services/auth/email-verification.test-utils.ts` | `src/modules/auth/services/email-verification.test-utils.ts` |
| `src/services/auth/jwt.ts` | `src/modules/auth/services/jwt.ts` |
| `src/services/auth/logout.ts` | `src/modules/auth/services/logout.ts` |
| `src/services/auth/password-reset.service.ts` | `src/modules/auth/services/password-reset.service.ts` |
| `src/services/auth/refresh.ts` | `src/modules/auth/services/refresh.ts` |
| `src/services/auth/session.ts` | `src/modules/auth/services/session.ts` |

All moves used `git mv` (rename history preserved).

Schemas (`auth.schema.ts`, `register.schema.ts`, `roles.schema.ts`) and `utils/hash-password.ts` were already under `modules/auth` — not moved.

---

## Files Deleted

| Path | Reason |
|------|--------|
| `src/services/` (empty directory) | No remaining files after Auth move |

No Auth implementation files were deleted; they were relocated.

---

## Files Created

None (no new barrels, no new abstraction layers).

Temporary helpers used during validation (`scripts/__orphan-scan.mjs`, `playwright.phase2a-auth.config.ts`) were removed after use.

---

## Dependency Changes

| Consumer | Old import | New import |
|----------|------------|------------|
| `src/app.ts` | `./routes/auth.routes`, `./routes/register.route` | `./modules/auth/routes/...` |
| `src/middlewares/auth.middleware.ts` | `../services/auth/jwt` | `@/modules/auth/services/jwt` |
| `src/modules/media/routes/media.routes.ts` | `@/services/auth/jwt` | `@/modules/auth/services/jwt` |
| Auth routes (internal) | relative `../services/auth/*`, `../modules/auth/schemas` | `../services/*`, `../schemas/*` |
| Register route (internal) | relative old trees | module-local schemas/utils/services |
| `auth.service.ts` | relative `../../database`, `../../modules/...` | `@/` aliases + `../schemas` |
| Tests under `tests/auth`, `tests/media`, visits, conversations, fixtures | `@/services/auth/*` | `@/modules/auth/services/*` |
| `scripts/e2e-property-conversations.ts` | `@/services/auth/jwt` | `@/modules/auth/services/jwt` |

Repo-wide search after migration: **no** remaining `@/services/auth` or `routes/auth.routes` / `routes/register.route` source imports.

---

## Route Registration Changes

| Item | Status |
|------|--------|
| `POST /auth/register` | Unchanged path; handler now in `modules/auth/routes/register.route.ts` |
| `POST /auth/login`, refresh, logout, forgot/reset password, verify/resend | Unchanged; handler file moved |
| `GET /auth/health` | Unchanged (still defined inside auth routes) |
| `/auth/me` and related profile-bearing endpoints | Unchanged; still call profiles module |
| Prefix registration in `app.ts` | Still `app.register(authRoutes)` / `registerRoute` — only import path changed |

---

## Compatibility Verification

| Concern | Result |
|---------|--------|
| Endpoint paths / methods | Unchanged |
| Request/response Zod schemas | Same files, same exports |
| JWT access/refresh/media tokens | Same `jwt.ts` implementation |
| Password hashing | Same `hash-password.ts` |
| Session hash / refresh rotation | Same services |
| Email verification + E2E capture utils | Same services |
| RBAC middleware | Untouched (`role.middleware`, `require-roles`, `utils/authorization.ts`) |
| Registration feature flag | Still `isPublicRegistrationEnabled` |

---

## Tests

### Baseline (before migration)

`tests/auth` → **43/43 passed**

### After migration

| Suite | Result |
|-------|--------|
| `tests/auth` | **PASS** (included in focused re-run) |
| Focused: auth + media + property-visits/routes + property-conversations/routes | **9 files, 60/60 PASS** |
| Full `vitest run` | **304 passed**; **2 failed** in `tests/agent-applications/lifecycle.test.ts` |

### Pre-existing failures (not Auth)

`agent-applications/lifecycle` accept-flow returns 500 `PropertyNotFoundError` from `assertPropertyNotDeleted` → `assertPropertyAcceptsAgents`. Confirmed **identical failure on pre-migration HEAD** (detached worktree at `e0ab6a1`). Unrelated to Auth colocation. Documented; **not fixed** (out of Phase 2A scope).

---

## TypeScript

| Check | Result |
|-------|--------|
| `tsc --noEmit -p tsconfig.json` | **PASS** (exit 0) |

---

## Lint

No root ESLint script is configured in `package.json` (unchanged from Phase 1 audit). Not applicable.

---

## Build

| Check | Result |
|-------|--------|
| `pnpm run build` (`tsc` + `tsc-alias`) | **PASS** (exit 0) |

---

## E2E

Playwright Chromium binary was missing from the Cursor sandbox browser cache; system Edge was used via a **temporary** config (`playwright.phase2a-auth.config.ts`, deleted after). Video/screenshot/trace disabled only for that runner (ffmpeg also missing from sandbox cache).

| Spec | Result |
|------|--------|
| `e2e/auth-explore.spec.ts` | **PASS** |
| `e2e/auth-registration.spec.ts` | **PASS** |
| `e2e/register-route-guards.spec.ts` (6 tests) | **PASS** |
| `e2e/register-validation.spec.ts` (9 tests) | **PASS** |
| **Total** | **17/17 PASS** (~2.1m) |

Playwright webServer still probes `http://127.0.0.1:3000/auth/health` — confirms moved auth routes boot correctly.

---

## Graphify Results

- Graph rebuilt after migration (`graphify update .`).
- Auth nodes resolve under `src/modules/auth/routes/*` and `src/modules/auth/services/*`.
- Middleware and media correctly depend on `modules/auth/services/jwt`.
- No new `profiles → auth` reverse edge introduced (profiles still has zero imports of `modules/auth`).
- Auth continues to depend on profiles (payload/profile creation) and database identity repos — same as before; documented as intentional shared identity persistence (see Deferred).

---

## Orphan Scan Results

Deterministic importer scan (same approach as Phase 1.5) over `src/`, `web/src/`, `tests/`, `e2e/`:

```text
NO ORPHANS FOUND
```

No unexpected orphans from this migration.

---

## Remaining Auth Technical Debt

1. **Register route still inline** — business logic (user+profile create + verification issue) lives in the route handler, not a dedicated register service. Ownership is correct; extraction deferred (optional later hardening, not required for colocation).
2. **Auth routes import profiles** — `/auth/me` and register create profile rows via profiles module. Acceptable cross-domain application dependency; do not move profile ownership into Auth.
3. **Identity repositories remain in `src/database/repositories`** — user/session/verification/reset repos are shared infrastructure. Moving them under `modules/auth/repositories` is an open question from Phase 2 (not required for this colocation).
4. **`src/utils/authorization.ts` + role middleware** — stay outside Auth (authorization ≠ authentication). See Deferred / Phase 2B notes.
5. **`src/shared/registration`** — shared BE↔FE field limits; not Auth-only. Left in place (Phase 2D).

---

## Deferred Work

| Item | Phase |
|------|-------|
| properties ↔ notifications cycle; agent-applications repo→service direction | **2B** |
| FE `lib` / shared component dependency direction; PropertyCurrency ownership | **2C** |
| FE registration consolidation (`pages` + `features/register` + components) | **2D** |
| Rename Messages.tsx; move Notifications page; Share → explore | **2E** |
| Large page decomposition (PropertyDetails, Profile, …) | **2F** |
| Opportunistic SQL-in-services / React Query alignment | **2G** |
| Move identity DB repos under `modules/auth` (open question) | later / decide |
| Extract register service from inline route | optional, not blocking |
| Fix pre-existing `agent-applications/lifecycle` PropertyNotFound failures | outside 2A (product/test bug) |
| Root ESLint introduction | not in scope |
| Notifications architecture rename/split docs implementation | **2B+** |

---

## Decisions

| Decision | Why |
|----------|-----|
| Canonical root = `src/modules/auth` | Already held schemas/utils; matches other domain modules; Phase 2 target |
| Keep route files as Fastify plugins (no new controllers) | Handlers were already route-level; adding empty controller layer would be aesthetic-only |
| Keep middleware outside the module | Cross-cutting HTTP authn; consumes Auth JWT primitives |
| Keep `database/repositories` for identity | Shared persistence used by auth; moving would enlarge scope without clarifying ownership today |
| Keep `src/shared/registration` outside Auth | Shared with FE validation; Phase 2D owns consolidation |
| Do not touch `utils/authorization.ts` | Authorization is domain/RBAC, not Auth colocation |
| No barrel `index.ts` | Avoid hiding dependency edges |

---

## Answer to the ownership question

> **Where does Auth live, and who owns each piece of it?**

| Piece | Owner |
|-------|-------|
| HTTP Auth + register routes | `src/modules/auth/routes` |
| Login / JWT / session / refresh / logout / password reset / email verification | `src/modules/auth/services` |
| Zod schemas for auth/register/roles | `src/modules/auth/schemas` |
| Password hashing | `src/modules/auth/utils` |
| Access-token verification middleware | `src/middlewares` (uses Auth JWT) |
| Role/RBAC helpers | `src/utils/authorization.ts` + role middlewares (**not** Auth domain) |
| User/session/token tables | `src/database/repositories` (shared identity persistence) |
| Profile rows / auth user payload mapping | `src/modules/profiles` |
| Outbound verification email delivery | `src/notifications` |
| Shared registration field limits | `src/shared/registration` |

**One clear Auth boundary:** `src/modules/auth`.
