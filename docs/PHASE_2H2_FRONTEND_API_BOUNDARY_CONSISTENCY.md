# Phase 2H.2 — Frontend API Boundary Consistency

## Status

**Complete (2026-08-17).** P2-FE-08 **RESOLVED** — every internal backend request now goes through the canonical `apiFetch<T>` / `uploadMultipart<T>` boundary, with one documented, intentional exception (logout).

## Objective

Determine whether the frontend has parallel production API-client boundaries (`apiFetch<T>` vs raw `fetch()`), classify every production `fetch()` by target, and migrate only the calls whose semantics `apiFetch` can represent without behavior change.

## Baseline

| Check | Result |
| --- | --- |
| `pnpm run typecheck:web` | 0 errors |
| `pnpm --dir web run build` | PASS |
| Raw `fetch(` in `web/src` | **12** occurrences in 6 files |
| `apiFetch(` call sites | **71** across 35 files |
| P2-FE-08 locations | `agents.service.ts` (5), `upload-avatar.service.ts` (1), `update-property-image-cover.ts` (1), `AuthContext.tsx` logout (1) |

No `axios`, `XMLHttpRequest`, `sendBeacon`, or custom request wrappers exist in `web/src`. `web/src/sw.ts` (service worker) contains no direct `fetch()` calls (Workbox precache only).

## Raw Fetch Census (before)

| # | File | Function | Target | Method | Response consumed? | Auth | Abstraction | Classification |
| - | --- | --- | --- | --- | --- | --- | --- | --- |
| 1–2 | `web/src/lib/api.ts` | `apiFetch` + its refresh call | backend | any / POST `/auth/refresh` | yes | yes | **is** the boundary | A — boundary implementation |
| 3–4 | `web/src/lib/api.ts` | `uploadMultipart` + its refresh call | backend | POST / POST `/auth/refresh` | yes | yes | **is** the boundary | A — boundary implementation |
| 5 | `agents.service.ts:68` | `getAgentCommercializedProperties` | `/agents/:id/commercialized-properties` | GET | yes | none | raw fetch | A — MIGRATABLE |
| 6 | `agents.service.ts:83` | `getOwnerPublishedProperties` | `/agents/users/:id/published-properties` | GET | yes | none | raw fetch | A — MIGRATABLE |
| 7 | `agents.service.ts:100` | `getAgentPublicProfile` | `/agents/:id/profile` | GET | yes | none | raw fetch | A — MIGRATABLE |
| 8 | `agents.service.ts:115` | `getUserPublicProfile` | `/agents/users/:id/public` | GET | yes | none | raw fetch | A — MIGRATABLE |
| 9 | `agents.service.ts:132` | `getUserReviews` | `/agents/users/:id/reviews?limit&offset` | GET | yes | none | raw fetch | A — MIGRATABLE |
| 10 | `upload-avatar.service.ts:14` | `uploadAvatar` | `/profile/me/avatar` | POST multipart | yes (`avatarUrl`) | manual Bearer | raw fetch | A — MIGRATABLE (duplicated auth) |
| 11 | `update-property-image-cover.ts:10` | `updatePropertyImageCover` | `/properties/:id/images/:imageId/cover` | PATCH | no (204) | manual Bearer | raw fetch | A — MIGRATABLE (duplicated auth) |
| 12 | `AuthContext.tsx:263` | `logout` | `/auth/logout` | POST | no (best-effort) | none (body carries refreshToken) | raw fetch | A — LEGITIMATE EXCEPTION |

Categories B (external API), C (browser/platform), D (static resource), E (test/dev), F (dead) — **0 occurrences** in production frontend code. Geocoding (`address-geocoding.service.ts`) already proxies through the backend via `apiFetch`.

## agents.service.ts Audit (P2-FE-08)

All five raw fetches call the Propie backend (`${API_URL}/agents/...`). Backend evidence (`src/modules/agents/routes/agents.routes.ts`, `controllers/*`):

- **No auth middleware** on any of the five routes — unauthenticated public reads; no refresh behavior needed; 401 cannot occur.
- Every controller replies `{ success: true, data }` — matching the envelope shape already used by the typed `checkCanReview`/`createUserReview` calls in the same file.
- Every controller calls `applyPublicReadCache(reply)` → `Cache-Control: public, max-age=300, stale-while-revalidate=60`. The raw fetches used the browser's default HTTP cache mode, so responses were browser-cacheable. `apiFetch` defaults to `cache: "no-store"` **but accepts an override** (`options?.cache ?? "no-store"`).
- Existing frontend DTOs: `PropertyDTO`, `AgentPublicProfile`, `UserPublicProfile`, `AgentReview` (all already defined in/near the service).
- Error behavior: raw versions returned fallbacks (`[]`/`null`) on `!response.ok` or exceptions; `apiFetch` throws on `!ok`, which the existing `try/catch` converts to the same fallback.

**Verdict: MIGRATABLE**, provided `cache: "default"` is passed to preserve public-read HTTP caching.

## Migrations

1. **`agents.service.ts` — 5 calls → `apiFetch<{ success: boolean; data?: T }>`** with a shared `PUBLIC_READ_OPTIONS: RequestInit = { cache: "default" }` (commented) preserving browser caching. Fallback semantics unchanged (existing `try/catch` + `?? fallback`). `API_URL` import removed (no longer used).
2. **`upload-avatar.service.ts` → `uploadMultipart<{ success: boolean; avatarUrl: string }>`** (backend evidence: `upload-avatar.controller.ts` replies `{ success: true, avatarUrl }`). Removes hand-rolled Bearer header, JSON parse, and `throw data` — all identical behaviors already centralized in `uploadMultipart`.
3. **`update-property-image-cover.ts` → `apiFetch<null>(..., { method: "PATCH" })`** (backend replies 204 No Content; `apiFetch` resolves `null`). Removes hand-rolled Bearer header.

## Legitimate Exceptions

| File | Endpoint | Reason it remains raw | Migrate later? |
| --- | --- | --- | --- |
| `web/src/context/AuthContext.tsx` (logout) | POST `/auth/logout` | Best-effort revocation. `apiFetch` would attach the (possibly expired) access token; a 401 would trigger refresh + retry and the refresh-failure redirect (`/explorar`) mid-logout — undesirable side effects. Errors are deliberately swallowed. Marked with an in-code comment. | No, unless `/auth/logout` is added to `apiFetch`'s refresh-exclusion list (out of scope per "do not redesign apiFetch"). |
| `web/src/lib/api.ts` (4 calls) | all / `/auth/refresh` | These **are** the canonical boundary implementation. | N/A |

## Authentication / Retry Analysis

- Duplicated auth logic found and removed: manual `Authorization: Bearer` headers in `upload-avatar.service.ts` and `update-property-image-cover.ts`. Both now inherit the canonical header + 401-refresh-retry. No double-refresh risk: neither file retained any auth/retry code.
- The agents public endpoints carried no auth. Post-migration, `apiFetch` attaches the access token when a session exists; the routes have no auth middleware, so the header is ignored server-side, and 401/refresh paths remain unreachable for these endpoints.

## Response Contract Evidence

| Endpoint | Backend evidence | Frontend type |
| --- | --- | --- |
| `/agents/:id/commercialized-properties`, `/agents/users/:id/published-properties` | `agent-properties.controller.ts` → `{ success: true, data: properties }` | `{ success: boolean; data?: PropertyDTO[] }` |
| `/agents/:id/profile`, `/agents/users/:id/public` | `agent-profiles.controller.ts` → `{ success: true, data: profile }` | `{ success: boolean; data?: AgentPublicProfile \| null }` / `UserPublicProfile` |
| `/agents/users/:id/reviews` | `agent-reviews.controller.ts` → `{ success: true, data: reviews }` | `{ success: boolean; data?: AgentReview[] }` |
| `/profile/me/avatar` | `upload-avatar.controller.ts` → `{ success: true, avatarUrl }` | `{ success: boolean; avatarUrl: string }` |
| `/properties/:id/images/:imageId/cover` | 204 No Content | `null` |

No new DTOs invented; all types reuse existing definitions plus the observed envelope.

## Dependency Impact

`upload-avatar.service.ts` and `update-property-image-cover.ts` swap their `lib/api-base` import for `lib/api`; `agents.service.ts` already imported `lib/api`. `lib/api` imports nothing from feature modules, so no cycle is possible. `lib/api-base` retains many legitimate consumers (media, mappers, `AuthContext`, `lib/api` itself) — no orphans. `graphify update` was blocked by the environment's command review (same as Phase 2H.1); the impact above was verified analytically from imports.

## Validation

| Check | Result |
| --- | --- |
| `pnpm run typecheck:web` | 0 errors |
| `pnpm --dir web run build` | PASS (PWA build included) |
| Lints on edited files | clean |
| E2E: `profile-search` (3), `publish-property` (1), `auth-explore` (1), `smoke.public` (5) | **9/10 pass** |
| Orphan / stale import scan | 0 unexpected orphans, 0 stale imports |

The single E2E failure (`smoke.public` › "login shows SVG wordmark") was reproduced **identically with all Phase 2H.2 changes stashed** — it is a pre-existing failure unrelated to the API boundary (missing `svg[aria-label="Propie"]` on `/ingresar`). Classified separately; not fixed here per scope rules.

## Behavioral Verification

- URLs, methods, query params, request bodies: unchanged (same paths via `API_URL` prefix inside `apiFetch`).
- Agents public reads: browser HTTP caching preserved via `cache: "default"`; fallback-on-error semantics preserved by existing `try/catch`.
- Avatar upload: same URL/method/body/auth-header/`throw parsed-body` semantics; gains the standard 401-refresh-retry (the canonical boundary behavior these endpoints were incorrectly skipping — this is the defect P2-FE-08 describes).
- Image cover: same URL/method/auth; error thrown on failure as before. Error payload is now the parsed backend body instead of `new Error("Update cover failed")`; the only consumer (`PublishStep2`) routes errors through `getApiErrorMessage(error, fallback)`, which handles both shapes.
- Logout, React Query usage, UI behavior: untouched.

## Final Census

| | Before | After |
| --- | --- | --- |
| Production raw `fetch(` occurrences | 12 | **5** |
| — boundary implementation (`lib/api.ts`) | 4 | 4 |
| — internal backend, raw | 7 | **1** (logout, documented exception) |
| — external / browser / static / test / dead | 0 | 0 |
| Migrated to `apiFetch`/`uploadMultipart` | — | **7** |

## Remaining Debt

- `AuthContext` logout raw fetch (documented exception; optional future work: an `apiFetch` refresh-exclusion for `/auth/logout`).
- Pre-existing `smoke.public` wordmark E2E failure (unrelated; needs its own investigation).
- CI adoption of `typecheck:web` (unchanged from 2H/2H.1).

## Recommendation

The frontend now has a single production API-client boundary. P2-FE-08 is resolved. The repository is ready to proceed to **Phase 2D — Register Consolidation**.
