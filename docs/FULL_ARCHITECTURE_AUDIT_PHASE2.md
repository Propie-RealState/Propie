# Propie — Phase 2 Architecture Discovery & Normalization Audit

**Date:** 2026-08-16  
**Branch baseline:** `chore/repo-architecture-cleanup-phase1` (after Phase 1 + 1.5 hygiene)  
**Scope:** Discovery and planning only. **No code was modified in this phase.**

**Evidence sources:** Graphify rebuild; deterministic import-graph scan (file + module edges, Tarjan SCCs, fan-in/out); targeted repository inspection of `src/` and `web/src/`.

---

## 1. Executive Summary

Propie is a dual-package product (`src/` Fastify API + `web/` Vite React SPA) with **clear product domains** (properties, conversations, visits, agents, auth, media) that are **mostly modular**, but with **inconsistent placement and dependency direction**.

**Biggest architectural problems (by impact):**

1. **Auth is split three ways** — transport in `src/routes/`, orchestration in `src/services/auth/`, schemas/hash in `src/modules/auth/`. Accidental/transitional, not intentional.
2. **Two unrelated “notifications” systems** — outbound email (`src/notifications`) vs in-app/push inbox (`src/modules/notifications`), sharing a name and no shared boundary.
3. **Frontend property domain has no single owner** — `publish` types (`PropertyCurrency`, publish data) are imported by explore/map; `properties/cache` aggregates four feature models; shared cards import feature modules.
4. **Registration is fragmented across five layers** — `app/pages`, `features/register`, `app/components/register`, `context/RegisterContext`, `lib/*` helpers, plus backend `src/shared/registration`.
5. **Backend SQL leaks into services** — conversations, visits, agent-applications, notification-dispatch, auth cleanup run `db.query` outside repositories.
6. **Shared UI/infrastructure points inward** — `app/components` and `web/src/lib` import feature modules (direction violation).

**What is already healthy:**

- Most backend domains follow `routes → controllers → services → repositories` with module-local Zod schemas.
- Domain modules are registered centrally in `src/app.ts`.
- Frontend feature folders under `web/src/app/modules/*` are the primary product surface.
- Phase 1.5 left **zero deterministic orphan files** and intentional compat paths (`/chats` 410, explore offset pagination).

**Phase 2 goal:** normalize ownership and dependency direction with the **smallest** sequence of moves/renames/extractions that remove ambiguity — not introduce enterprise layers.

---

## 2. Current Architecture

```text
Propie/
├── src/                          # Fastify API
│   ├── app.ts, server.ts         # bootstrap + route registration
│   ├── routes/                   # auth, register, health, root (OUTSIDE modules/)
│   ├── services/auth/            # auth orchestration (OUTSIDE modules/)
│   ├── modules/                  # domain modules (majority of product)
│   │   ├── auth/                 # schemas + hash-password ONLY
│   │   ├── properties/           # largest module (~62 TS files)
│   │   ├── property-conversations/
│   │   ├── property-visits/
│   │   ├── agents/, agent-applications/
│   │   ├── profiles/, favorites/, geocoding/, search/
│   │   ├── media/, notifications/, admin/, chats/ (410 stub)
│   ├── notifications/            # outbound email infrastructure (NOT modules/)
│   ├── database/                 # pool, central auth repos, schemas, shared types
│   ├── middlewares/, lib/, utils/, config/, constants/, shared/
├── web/src/                      # Vite React SPA
│   ├── main.tsx, sw.ts
│   ├── app/
│   │   ├── App.tsx, Root.tsx, routes.tsx
│   │   ├── modules/<feature>/    # primary feature ownership
│   │   ├── pages/                # Login + registration wizard + Share/Splash
│   │   └── components/           # intended shared UI (partially feature-aware)
│   ├── components/auth/          # route guards (separate from app/components)
│   ├── features/register/        # registration feature parallel to app/pages
│   ├── context/, hooks/, lib/, theme/, styles/
└── tests/, e2e/, scripts/, docs/
```

**Actual runtime dependency direction (simplified):**

```text
Backend:  app.ts → routes/modules → controllers → services → repositories → database
          (with leaks: services→db, routes→repos, repos→foreign services)

Frontend: routes → pages/modules → (hooks|context|services) → lib/api
          (with leaks: pages→apiFetch, lib→modules, components→modules, modules↔modules)
```

---

## 3. Backend Architecture Map

| Domain | Entry | Layers | Schemas | Notes |
|--------|-------|--------|---------|-------|
| properties | `/properties` | R→C→S→Repo | module schemas | Controllers: discovery/lifecycle/media/subscriptions. Media controller also imports repo. |
| property-conversations | `/property-conversations` | R→C→S→Repo | module schema | Permission repo; several services run SQL. |
| property-visits | `/property-visits` | R→C→S→Repo | visit.schema | Heavy cross-deps to conversations + notifications; service SQL. |
| agents | `/agents` | R→C→S→Repo | agent-review | No outbound domain module imports. |
| agent-applications | `/agent-applications` | R→C→S→Repo | application schema | **Repo imports conversation services** (direction reverse). |
| profiles | `/profile` | Mixed | update-profile | Avatar uses controller; profile update is inline route→repo. |
| favorites | `/favorites` | R→C→S→Repo | favorites schema | Depends on properties utils. |
| geocoding | `/geocoding` | R→C→S→client | geocoding schema | No DB. Consumed by properties. |
| search | `/search` | R→C→S→Repo | global-search | Uses properties discovery-audience util. |
| media | `/media` | Route→service | none | No controller/schema; uses JWT media tokens from `services/auth/jwt`. |
| notifications (module) | `/notifications` | R→C→S→Repo | notification + pagination | Inbox/preferences/push + large dispatch service. |
| admin | `/admin` | R→C→S/repo (analytics); health is C-only | none | |
| chats | `/chats` | Route only | none | HTTP 410 compat stub — keep. |
| auth / register | `/auth/*` | routes + services/auth + modules/auth schemas | modules/auth | Split ownership (see §11). |
| outbound email | (no HTTP) | `src/notifications` DDD tree | templates | Used by email-verification.service only. |

Central DB repos (`src/database/repositories`): user, session, email-verification, password-reset — consumed mainly by auth/register.

---

## 4. Frontend Architecture Map

| Layer | Location | Actual contents |
|-------|----------|-----------------|
| Bootstrap | `main.tsx`, `App.tsx`, `Root.tsx` | QueryClient, AuthProvider, managers, toast, splash |
| Routing | `app/routes.tsx` | Lazy routes (Explore eager); guards from `web/src/components/auth` |
| Feature modules | `app/modules/*` | explore, map, publish, my-properties, properties(cache-only), favorites, agents, agent-applications, notifications, property-conversations, visits, profile, admin |
| Route pages outside modules | `app/pages/*` | Login, Share, Splash, ClosedBeta (unrouted), full Register* wizard |
| Parallel feature | `features/register` | validation, progress, verification, submit helpers |
| Shared UI (intended) | `app/components` | layout, navigation, property cards, register chrome, skeletons |
| Route guards | `web/src/components/auth` | Protected/Publisher/Admin/Registration gates |
| Global state | `context/` | AuthContext, RegisterContext |
| Global hooks | `hooks/` | viewport, install, location sync, notification count, push, unread conversations |
| Infrastructure | `lib/` | apiFetch, analytics, media helpers, favorites storage, roles, flags — **also feature imports** |
| Theme/styles | `theme/`, `styles/` | theme tokens + CSS |

**State pattern mix (historical drift, not domain-justified):** React Query (explore/map/my-properties/notifications), Context (auth/register/publish-global), Zustand (map), manual `useEffect` fetch (PropertyDetails, profiles, visits, conversations), localStorage/sessionStorage/events (favorites, userType, drafts).

---

## 5. Domain Ownership Matrix

| Concept | Owner (should) | Consumers | Current location | Correct location |
|---------|----------------|-----------|------------------|------------------|
| Property (read/discovery) | properties / explore FE | many | BE `modules/properties`; FE types split explore + publish | BE: properties; FE: shared property contracts under properties or explore — **not publish** |
| Property publish/edit wizard | publish | explore EditProperty, my-properties | `web/.../publish` | keep publish; stop exporting currency/types as global property model |
| Property query cache | properties FE | explore, my-properties | `web/.../properties/cache` | keep; treat as shared FE property cache, not a “feature page” module |
| Auth (login/session/JWT) | auth | middleware, media, FE AuthContext | routes + services/auth + modules/auth | `src/modules/auth` (colocate) |
| Registration | auth/register | FE register pages/features | register.route + shared/registration + FE 5-way split | BE: modules/auth; FE: single `modules/register` or `features/register` owning pages |
| Profile | profiles | auth routes, FE profile | `modules/profiles` | keep; stop auth routes importing profile repos directly long-term |
| Conversation | property-conversations | visits, agent-applications, FE | module + FE module | keep; expose public application API for other domains |
| Visit | property-visits | FE visits, conversations (ScheduleVisitSheet) | module | keep |
| Agent application | agent-applications | PropertyDetails, Profile, Notifications page | module; FE misnamed Messages.tsx | keep; rename FE page |
| Agent public profile | agents | visits, conversations, explore | module | keep |
| In-app notifications | modules/notifications | properties, visits, conversations, applications, FE | module + FE page under agent-applications | FE: move Notifications page into notifications module |
| Outbound email | infrastructure | auth email-verification | `src/notifications` | keep as infrastructure; rename conceptually (email/outbound) to avoid clash |
| Media access tokens | media + auth/jwt | FE media lib | media routes + jwt.ts | keep capability tokens in auth/jwt or media; document ownership |
| Favorites | favorites | FE favorites page | BE module; FE uses explore + lib/favorites-storage | FE: own service under favorites |
| Geocoding | geocoding | properties | module | keep |
| Search | search | FE explore | module | keep |
| Admin analytics | admin | FE admin | module | keep |
| Legacy chats | chats (compat) | clients expecting /chats | 410 stub | **KEEP until clients clear** |

---

## 6. Dependency Graph Findings

### High fan-in (shared hubs)

| File | Fan-in | Role |
|------|--------|------|
| `src/database/client/index.ts` | 57 | DB pool — expected |
| `web/src/lib/api.ts` | 36 | HTTP client — expected |
| `web/src/context/AuthContext.tsx` | 29 | session — expected |
| `web/src/theme/useAppTheme.ts` | 27 | theme — expected |
| `web/src/context/RegisterContext.tsx` | 24 | registration draft |
| `src/modules/properties/repositories/property-read.repository.ts` | 18 | property read hub |
| `src/utils/authorization.ts` | 14 | RBAC helpers |
| `src/modules/notifications/services/notification-dispatch.service.ts` | 10 | cross-domain event fan-out |

### High fan-out (orchestration hotspots)

| File | Fan-out | Role |
|------|---------|------|
| `web/src/app/routes.tsx` | 43 | route composition — expected |
| `PropertyDetails.tsx` | 19 | multi-domain UI orchestrator |
| `PublishStep2.tsx` | 19 | large wizard step |
| `src/app.ts` | 18 | API composition — expected |
| `Profile.tsx` | 17 | multi-section dashboard |
| `create-visit.service.ts` | 15 | cross-domain visit creation |

### Module edge highlights

- **Backend strongest cross-domain:** property-visits → property-conversations (7), property-visits → notifications (5), properties ↔ notifications (cycle), agent-applications → conversations services (from repository).
- **Frontend strongest cross-feature:** explore → publish (9), publish → lib (33), pages → features/register (21), pages → lib (22).
- **Web → API package imports:** registration validation via `@propie/registration-validation` → `src/shared/registration` (intentional shared contract; 7 files).

---

## 7. Circular Dependencies

### File-level cycles (Tarjan SCC)

| Cycle | Root cause | Severity | Recommended resolution |
|-------|------------|----------|------------------------|
| `web/src/lib/api.ts` ↔ `web/src/lib/media/media-token.ts` | media token helper needs api; api/media path imports token | MEDIUM | Extract token storage/parse to a leaf module with no api import; api imports leaf only |
| `registerSubmit.ts` ↔ `registerRedirectStore.ts` | submit flow and redirect-error store import each other | LOW | Make store a leaf; submit imports store only |

### Module-level mutual deps (architectural cycles)

| Cycle | Evidence | Severity | Recommended resolution |
|-------|----------|----------|------------------------|
| `api:modules/properties` ↔ `api:modules/notifications` | properties services import `notification-dispatch`; dispatch imports property subscription repos + currency types | HIGH | Introduce a thin application event/notifier facade owned by notifications that takes DTOs (no property repo imports), OR move subscription persistence into notifications |
| `api:database` ↔ `api:modules/property-conversations` / `property-visits` | `src/database/types/*.ts` re-export module domain types | MEDIUM | Move row types into modules, or make `database/types` the sole owner and have modules import from database (one direction only) |
| `web:modules/explore` ↔ `web:modules/publish` | explore imports publish types/context/services; publish imports explore `formatPrice` | HIGH | Extract shared property presentation types/formatters to a neutral `property-shared` (or explore owns read models; publish owns wizard DTOs only) |
| `web:app/components` ↔ `web:modules/{explore,publish,my-properties}` | shared cards/nav import feature types; features import shared chrome | HIGH | Shared components accept props/primitives only; feature wrappers live in modules |
| `web:lib` ↔ `web:modules/{publish,notifications}` | lib media/location helpers import feature services | HIGH | Move helpers into the owning feature, or invert with callbacks injected from app bootstrap |
| `web:context` ↔ `web:features` | RegisterContext ↔ registration progress/helpers | MEDIUM | Context owns state; features import context types, not the reverse for progress ownership |

No confirmed **file-level** cycles in the backend import graph. The properties↔notifications package cycle is still a real architectural risk.

---

## 8. Backend Architecture Findings

### P2-BE-01 — Auth three-way split
```text
ID: P2-BE-01
Area: Auth
Severity: HIGH
Current location: src/routes/{auth,register}*, src/services/auth/*, src/modules/auth/*
Evidence: app.ts registers routes from src/routes; schemas live in modules/auth; jwt/session/login in services/auth; media.routes imports services/auth/jwt; middleware imports verifyAccessToken
Problem: Same domain scattered; newcomers cannot answer “where does auth live?”
Why it matters: Every auth change touches three trees; registration bypasses the auth service layer (inline route → user/profile repos)
Recommendation: Colocate under src/modules/auth/{routes,controllers,services,repositories,schemas,utils}; keep public surface stable
Affected modules: auth, media, middlewares, profiles
Risk: MEDIUM (import path churn; behavior must stay identical)
Effort: M
```

### P2-BE-02 — Properties ↔ notifications package cycle
```text
ID: P2-BE-02
Area: Cross-domain
Severity: HIGH
Current location: properties/services/* ↔ notifications/services/notification-dispatch.service.ts
Evidence: publish/update-status/update-basic import notify*; dispatch imports property-status-subscriptions.repository + property-currency.types
Problem: Domains depend on each other’s internals; future imports can create runtime cycles
Why it matters: Hard to test/evolve either side independently
Recommendation: Notifications owns dispatch; accept already-resolved recipient DTOs from callers OR own subscription tables; properties must not import notification internals beyond a narrow public API
Affected modules: properties, notifications
Risk: MEDIUM
Effort: M
```

### P2-BE-03 — SQL outside repositories
```text
ID: P2-BE-03
Area: Data access
Severity: HIGH
Current location: property-conversations services (send/start/sync/deactivate), property-visits services (create/list/reschedule/analytics), agent-applications.service, notification-dispatch.service, services/auth/cleanup.ts
Evidence: Direct db.query in those service files; controllers do not query DB
Problem: Inconsistent persistence boundary; transactions and queries harder to reuse/test
Why it matters: Same pattern elsewhere uses repositories; cognitive load + duplication risk
Recommendation: Gradually move SQL into repositories when touching those services; do not big-bang rewrite
Affected modules: conversations, visits, applications, notifications, auth
Risk: MEDIUM per migration
Effort: L (incremental)
```

### P2-BE-04 — Repository → foreign service (agent-applications)
```text
ID: P2-BE-04
Area: Dependency direction
Severity: HIGH
Current location: agent-applications.repository.ts
Evidence: imports deactivatePropertyAgentAssignment + syncParticipantsOnAgentEnabled from property-conversations/services
Problem: Persistence layer orchestrates another domain’s application logic
Why it matters: Repositories become untestable and create hidden workflows
Recommendation: Move orchestration to agent-applications.service; repository stays SQL-only
Affected modules: agent-applications, property-conversations
Risk: LOW–MEDIUM
Effort: S
```

### P2-BE-05 — Authorization duplication
```text
ID: P2-BE-05
Area: Authorization
Severity: MEDIUM
Current location: middlewares + utils/authorization.ts + per-domain assert*/can-* repos + service branches
Evidence: requireRoles on routes; assertCanManageProperty in services and also property-media.controller; visit/conversation services re-check roles/admin
Problem: Correctness depends on remembering multiple layers; patterns differ by module
Why it matters: Security regressions from inconsistent placement
Recommendation: Document convention: route = authentication + coarse RBAC; service = resource authorization. Do not invent a new framework. Align outliers only when touching them
Affected modules: properties, conversations, visits, media, admin
Risk: LOW if convention-only; HIGH if rewriting all checks at once
Effort: S (docs) / L (full alignment)
```

### P2-BE-06 — Layer inconsistencies (profiles/media/admin/chats)
```text
ID: P2-BE-06
Area: Module structure
Severity: LOW–MEDIUM
Current location: profiles (inline update), media (no controller/schema), admin health (controller-only), chats (410 route-only)
Evidence: profile.routes imports updateProfile repository directly; media.routes inline handlers
Problem: Same problems solved differently
Why it matters: Predictability for contributors
Recommendation: Normalize profiles update to controller/service when next edited; keep chats stub; media can stay thin if documented as gateway
Affected modules: profiles, media, admin, chats
Risk: LOW
Effort: S–M
```

### P2-BE-07 — database/types → module types inversion
```text
ID: P2-BE-07
Area: Database boundary
Severity: MEDIUM
Current location: src/database/types/property-conversations.ts, property-visits.ts
Evidence: import domain types from modules/*/types
Problem: Infrastructure/database package depends on domain modules
Why it matters: Feeds module-level cycles; unclear type ownership
Recommendation: Pick one owner (prefer module owns domain+row types, or database owns row types only) and make imports one-way
Affected modules: database, conversations, visits
Risk: LOW
Effort: S
```

---

## 9. Frontend Architecture Findings

### P2-FE-01 — Shared components import features
```text
ID: P2-FE-01
Area: Dependency direction
Severity: HIGH
Current location: web/src/app/components/**
Evidence: AppFooterNav → publish context; NotificationsBell → notifications services/utils; PropertyCompactCard → explore types/formatPrice + map format; PropertyManagementRow → my-properties + explore
Problem: “Shared” layer is not reusable without feature graph
Why it matters: Circular module deps; cannot extract UI kit cleanly
Recommendation: Presentational components take props; feature-specific wrappers stay in modules
Affected modules: explore, publish, my-properties, notifications, navigation
Risk: MEDIUM
Effort: M
```

### P2-FE-02 — lib imports feature modules
```text
ID: P2-FE-02
Area: Infrastructure
Severity: HIGH
Current location: web/src/lib/location-preferences.ts, lib/media/use-property-media-assets.ts, lib/buildRegisterPayload.ts
Evidence: location-preferences imports notifications.service; use-property-media-assets imports publish find-property-by-id; buildRegisterPayload imports RegisterContext
Problem: Infrastructure depends on features
Why it matters: lib becomes dumping ground; cycles with modules
Recommendation: Relocate feature helpers into owning modules; keep lib for api/analytics/toast/flags only
Affected modules: notifications, publish, register
Risk: LOW–MEDIUM
Effort: S–M
```

### P2-FE-03 — Publish owns shared property currency/types
```text
ID: P2-FE-03
Area: Domain ownership
Severity: HIGH
Current location: web/.../publish/types/property-publish.types.ts
Evidence: explore types/mappers/formatPrice, map types/mappers/format import PropertyCurrency from publish
Problem: Read/discovery features depend on publish wizard types
Why it matters: Wrong owner; explore↔publish cycle
Recommendation: Move PropertyCurrency (+ pure formatPrice) to properties or explore shared types; publish imports them
Affected modules: publish, explore, map
Risk: LOW
Effort: S
```

### P2-FE-04 — Registration five-way fragmentation
```text
ID: P2-FE-04
Area: Registration
Severity: HIGH
Current location: app/pages/Register*, features/register, app/components/register, context/RegisterContext, lib helpers, src/shared/registration
Evidence: pages call apiFetch directly; Profile reuses register validators; RegisterContext ↔ features progress cycle
Problem: No single feature boundary for registration
Why it matters: Hardest FE area to change safely; duplicates validation paths
Recommendation: Consolidate under one module (prefer app/modules/register absorbing pages + features/register + register components); keep shared BE/FE limits in src/shared/registration
Affected modules: register, profile, auth
Risk: MEDIUM
Effort: L
```

### P2-FE-05 — Giant orchestrator pages
```text
ID: P2-FE-05
Area: Large components
Severity: MEDIUM
Current location: Profile (1672), PropertyDetails (1277), AgentPublicProfile (986), UserPublicProfile (853), RegisterAgentInfo (850), PublishStep3/2, Login (603)
Evidence: PropertyDetails imports publish context, agent-applications, conversations, my-properties status; Profile imports agent-applications + agents + register validation
Problem: Pages own multi-domain workflows + large UI trees
Why it matters: High regression risk; slow reviews
Recommendation: Extract section components and hooks per domain action; do not redesign UX. Prioritize PropertyDetails and Profile
Affected modules: explore, profile, agents, publish, register
Risk: MEDIUM per extraction
Effort: L (incremental)
```

### P2-FE-06 — Misplaced / misnamed pages
```text
ID: P2-FE-06
Area: Ownership / naming
Severity: MEDIUM
Current location: agent-applications/pages/Messages.tsx (route solicitudes-agentes); agent-applications/pages/Notifications.tsx (route /notificaciones); Share.tsx outside modules; EditProperty under explore; ClosedBeta unrouted
Evidence: routes.tsx lazy imports and aliases
Problem: File names/locations disagree with product concepts
Why it matters: Discovery cost; wrong module owns notifications UI
Recommendation: Rename Messages→AgentApplications; move Notifications page into notifications module; move Share into explore; document or remove ClosedBeta
Affected modules: agent-applications, notifications, explore
Risk: LOW (mechanical)
Effort: S
```

### P2-FE-07 — Inconsistent data-fetch patterns
```text
ID: P2-FE-07
Area: State management
Severity: MEDIUM
Current location: React Query vs manual effects vs Context vs Zustand vs storage events
Evidence: explore/map use RQ; PropertyDetails/visits/conversations/profiles use manual fetch; favorites use event bus; map uses Zustand persistence
Problem: Historical drift, not domain necessity
Why it matters: Caching/invalidation bugs; duplicated loading/error UX
Recommendation: Prefer React Query for server reads when touching a page; do not mandate a global rewrite; avoid new state libraries
Affected modules: many FE modules
Risk: LOW if opportunistic
Effort: L cumulative
```

### P2-FE-08 — Direct apiFetch / raw fetch bypass — RESOLVED (Phase 2H.2)
```text
ID: P2-FE-08
Area: API boundary
Severity: MEDIUM
Status: RESOLVED (Phase 2H.2, 2026-08-17)
Resolution: agents.service.ts (5 calls), upload-avatar.service.ts, and
update-property-image-cover.ts migrated to apiFetch<T>/uploadMultipart<T>
with backend-verified response types; public-read HTTP caching preserved
via cache: "default". One documented exception remains: AuthContext logout
stays raw fetch intentionally (best-effort revocation; apiFetch would add
401-refresh/redirect side effects mid-logout).
See: docs/PHASE_2H2_FRONTEND_API_BOUNDARY_CONSISTENCY.md
```

---

## 10. Shared Code Findings

| Item | Classification | Notes |
|------|----------------|-------|
| `src/lib/storage/*`, `supabase.ts`, `http/cache-headers`, `async/run-in-background` | INFRASTRUCTURE / SHARED | Appropriate |
| `src/utils/authorization.ts` | SHARED (authz) | Better as `modules/auth` or `lib/authz` long-term; functional today |
| `src/constants/roles.ts` | SHARED | Keep single source of truth |
| `src/shared/registration` | DOMAIN-SPECIFIC shared contract | Valid BE↔FE shared limits; name is OK if documented |
| `src/config/*` | CONFIGURATION | Appropriate |
| `web/src/lib/api*.ts`, toast, analytics, query-client, feature-flags, roles | INFRASTRUCTURE | Keep |
| `web/src/lib/favorites-storage.ts` | FEATURE-SPECIFIC | Belongs under favorites module |
| `web/src/lib/location-preferences.ts` | FEATURE-SPECIFIC | Belongs under notifications/profile |
| `web/src/lib/media/*` (esp. hooks importing publish) | MIXED / MISPLACED | Pure URL/token helpers can stay; feature hooks move |
| `web/src/lib/buildRegisterPayload.ts` | FEATURE-SPECIFIC | Move to register feature |
| `web/src/app/components/register/*` | FEATURE-SPECIFIC | Move with register consolidation |
| `web/src/app/components/properties/*` | DOMAIN-SPECIFIC | Acceptable if prop-driven; currently imports feature modules |
| `web/src/hooks/useNotificationCount`, `useUnreadConversationCount`, `usePushNotifications` | FEATURE-SPECIFIC in global hooks | Prefer module hooks re-exported from app shell |
| `web/src/components/auth/*` | SHARED app shell | Keep; optionally move under `app/components/auth` for one components root |

---

## 11. Auth Architecture

**Current split:** transitional / accidental.

| Concern | Location |
|---------|----------|
| HTTP routes | `src/routes/auth.routes.ts`, `register.route.ts` |
| Login/session/JWT/refresh/logout | `src/services/auth/*` |
| Password hash | `src/modules/auth/utils/hash-password.ts` |
| Zod schemas | `src/modules/auth/schemas/*` |
| User/session/verification persistence | `src/database/repositories/*` |
| Email send for verification | `src/notifications` via email-verification.service |
| FE session | `AuthContext` + `lib/api.ts` refresh |
| FE registration | pages + features/register + RegisterContext |

**Target (proposal only):**

```text
src/modules/auth/
  routes/          # auth + register
  controllers/
  services/        # current services/auth contents
  repositories/    # optional wrappers over database repos OR keep database repos as shared identity persistence
  schemas/
  utils/
```

Do **not** change JWT contracts, cookie/header behavior, or RBAC semantics during the move.

---

## 12. Notifications Architecture

| System | Path | Role | Consumers |
|--------|------|------|-----------|
| Outbound email infra | `src/notifications` | Email channel + templates | auth email-verification only |
| Product notifications | `src/modules/notifications` | Persisted inbox, preferences, web-push, domain dispatch | properties, visits, conversations, agent-applications, FE |

They do **not** import each other. Naming collision is the main confusion.

**Proposal:** Keep both. Treat `src/notifications` as **infrastructure** (optional rename later to `src/infrastructure/email` or `src/notifications-outbound` — only if rename cost is justified). Treat `modules/notifications` as the **domain module**. Do not merge into one DDD megamodule. Remove speculative ports already deleted in Phase 1.5 (push/sms stubs); keep `email-provider.port.ts` as the live port.

FE: move `/notificaciones` page from agent-applications into `modules/notifications`.

---

## 13. API Boundary

**Healthy:** Most FE modules wrap HTTP in `services/*` using `apiFetch`.

**Problems:**

- Registration/Login pages call `apiFetch` with ad-hoc payloads (no auth service module on FE).
- Some services use raw `fetch` (agents, avatar, cover image) bypassing refresh/error standardization.
- Multiple overlapping property DTO shapes (PropertyDTO, Property, OwnedProperty, PropertyPin, PropertyPublishData, details DTOs) without a documented mapping layer.
- Backend/frontend registration limits shared via `@propie/registration-validation` — good; rare pattern elsewhere (most contracts are duplicated informally).

**Do not redesign the HTTP API in Phase 2.** Document contracts as modules evolve.

---

## 14. Database Boundary

| Pattern | Status |
|---------|--------|
| Module repositories for feature SQL | Dominant / preferred |
| Central repos for identity (user/session/verification/reset) | Appropriate for auth |
| Service-layer SQL | Violations listed in P2-BE-03 |
| Cross-domain table access via foreign repositories | Common (visits→properties/conversations; notifications→subscriptions) |
| Schema history duplicates (011/021 etc.) | Keep — migrate runners |

Business rules sometimes live in SQL services (conversations/visits). Prefer extracting rules to services and SQL to repos when editing those files.

---

## 15. Infrastructure Boundary

| Concern | Location | Classification |
|---------|----------|----------------|
| App bootstrap | `src/app.ts`, `src/server.ts` | Application |
| Env/config | `src/config` | Configuration |
| DB pool | `src/database/client` | Infrastructure |
| Object storage | `src/lib/supabase` + storage helpers | Infrastructure |
| Outbound email | `src/notifications` | Infrastructure |
| Web push VAPID | `src/config/vapid` + modules/notifications push service | Config + domain infra |
| Cron secret | middleware + visit reminders | Infrastructure |
| FE API client / analytics / PWA SW | `web/src/lib`, `sw.ts` | Infrastructure |
| Docker/Render/Vercel | root deploy files | Configuration |

**Misplaced:** feature helpers in `web/src/lib`; authorization helpers in generic `src/utils` (acceptable short-term).

---

## 16. Architectural Inconsistencies

| Topic | Variants | Verdict |
|-------|----------|---------|
| Backend layering | Full R→C→S→Repo vs route→repo (profiles) vs route→service (media) vs route-only (chats) | Drift; normalize opportunistically |
| FE data fetching | RQ / effects / Context / Zustand / storage events | Drift; prefer RQ for server state when touching code |
| Auth placement | three trees | Accidental; normalize (P2-BE-01) |
| Notifications naming | two systems | Justified split; rename/document |
| Property types FE | many shapes; currency owned by publish | Accidental; fix ownership |
| Registration | five FE layers | Accidental; consolidate |
| Authorization checks | middleware + service + controller + repos | Partially justified; document convention |

---

## 17. Recommended Target Architecture

```text
CURRENT
  Dual package; modules mostly good; auth/notifications/FE shared layers leak

PROBLEMS
  Ownership ambiguity (auth, registration, property types, notifications UI)
  Dependency direction (shared→feature, lib→feature, repo→service, properties↔notifications)
  Oversized orchestrator pages
  SQL/authz pattern drift

TARGET (minimal)
  Backend:
    modules/<domain>/{routes,controllers,services,repositories,schemas,types,utils}
    modules/auth fully colocated
    src/notifications remains outbound email infrastructure
    database/ only pool + migrations + identity repos (or clear type ownership)
    Explicit public exports for cross-domain calls (no repo→service)

  Frontend:
    app/modules/<feature> owns pages+components+hooks+services for that feature
    app/components only prop-driven shared UI
    lib only infrastructure
    One register module
    Property read types/formatters not owned by publish
    React Query preferred for server reads (opportunistic)

MIGRATION
  Small mechanical moves first → boundary fixes → large page extractions last
```

Preserve stack: Fastify, Zod, pg, Vite, React, React Query, Playwright/Vitest. No new frameworks, DI containers, event buses, or microservices.

---

## 18. Migration Plan

### Phase 2A — Auth colocation (backend)
| Field | Detail |
|-------|--------|
| Change | Move `src/routes/auth*`, `register.route`, `src/services/auth/*` under `src/modules/auth`; update `app.ts` imports |
| Files | auth routes/services/schemas/utils, middlewares, media jwt imports, tests |
| Risk | MEDIUM |
| Benefit | Single ownership answer for auth |
| Validation | auth vitest suite + login/register E2E smoke |
| Rollback | revert move commit |

### Phase 2B — Cross-domain boundary fixes (backend)
| Field | Detail |
|-------|--------|
| Change | agent-applications: repo→service orchestration; properties↔notifications: public notify API / DTO-only; database/types direction |
| Risk | MEDIUM |
| Benefit | Removes highest-severity backend cycles/direction bugs |
| Validation | property/conversations/visits/applications/notifications tests |
| Rollback | per-PR revert |

### Phase 2C — FE shared/lib direction
| Field | Detail |
|-------|--------|
| Change | Break component→feature and lib→feature imports; extract PropertyCurrency/formatPrice from publish; fix api↔media-token cycle |
| Risk | MEDIUM |
| Benefit | Restores dependency direction; unblocks module isolation |
| Validation | web tsc + unit + explore/publish smoke |
| Rollback | revert |

### Phase 2D — Registration consolidation (FE)
| Field | Detail |
|-------|--------|
| Change | Merge pages + features/register + register components into one module; keep `src/shared/registration` |
| Risk | MEDIUM–HIGH |
| Benefit | Clear register ownership |
| Validation | register E2E paths |
| Rollback | revert |

### Phase 2E — Naming / page ownership (mechanical)
| Field | Detail |
|-------|--------|
| Change | Rename Messages.tsx; move Notifications page; move Share into explore; optional ClosedBeta cleanup |
| Risk | LOW |
| Benefit | Clarity |
| Validation | route smoke / tsc |
| Rollback | revert |

### Phase 2F — Large page decomposition (incremental)
| Field | Detail |
|-------|--------|
| Change | Extract sections/hooks from PropertyDetails, Profile, public profiles, heavy publish steps — **no UX redesign** |
| Risk | MEDIUM |
| Benefit | Maintainability |
| Validation | focused E2E for edited flows |
| Rollback | revert per extraction |

### Phase 2G — Opportunistic SQL/authz/RQ alignment
| Field | Detail |
|-------|--------|
| Change | When editing services with SQL, move queries to repos; when editing pages with manual fetch, consider RQ; document authz convention |
| Risk | LOW per change |
| Benefit | Consistency without big-bang |
| Validation | tests for touched domain |
| Rollback | revert |

### Phase 2H — Final validation
Full `tsc` (API+web), vitest, targeted E2E, build API+web, Graphify re-scan for cycles.

**Suggested order rationale:** Auth colocation is localized and high clarity; backend cycles unblock safe FE/property work; FE direction fixes before consolidating register; large extractions last (highest churn).

---

## 19. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Auth move breaks import paths / deploy start | M | H | Mechanical move + auth tests + smoke login |
| Notification dispatch refactor changes delivery | M | H | Keep function signatures; golden tests for notify* |
| FE type moves break publish/explore | M | M | Move types first with re-exports, then delete aliases |
| Register consolidation regresses wizard | M | H | E2E register matrix; incremental folder move |
| Large page extractions change behavior | M | M | Extract presentational sections without logic changes first |
| Over-scoping Phase 2 into rewrite | H | H | Hard stop: no new libs; compatibility constraints below |

---

## 20. Files/Modules Proposed to Move

| From | To | Phase |
|------|----|-------|
| `src/routes/auth.routes.ts`, `register.route.ts` | `src/modules/auth/routes/` | 2A |
| `src/services/auth/*` | `src/modules/auth/services/` | 2A |
| `src/modules/auth/schemas`, `utils` | stay (already correct tree) | 2A |
| Orchestration currently in `agent-applications.repository` (service calls) | `agent-applications.service` | 2B |
| `web/src/lib/favorites-storage.ts` | `app/modules/favorites/` | 2C |
| `web/src/lib/location-preferences.ts` | notifications or profile module | 2C |
| `web/src/lib/buildRegisterPayload.ts` | register module | 2C/2D |
| `web/src/app/components/register/*` | register module | 2D |
| `web/src/features/register/**` | `app/modules/register/**` (or reverse absorb pages into features — pick one) | 2D |
| `app/pages/Register*` | register module pages | 2D |
| `agent-applications/pages/Notifications.tsx` | `notifications/pages/` | 2E |
| `app/pages/Share.tsx` | `explore/pages/` | 2E |
| Publish-owned `PropertyCurrency` / pure `formatPrice` | properties or explore shared types | 2C |

---

## 21. Files/Modules Proposed to Rename

| Current | Proposed | Reason |
|---------|----------|--------|
| `agent-applications/pages/Messages.tsx` | `AgentApplications.tsx` (or `AgentApplicationsPage.tsx`) | Matches route `/solicitudes-agentes` and lazy alias |
| Conceptual: `src/notifications` | Optional later: `src/infrastructure/email` or `outbound-notifications` | Disambiguate from modules/notifications — **only if rename ROI clear** |
| `web/src/components/auth` | Optional: `web/src/app/components/auth` | Single components root |

---

## 22. Files/Modules Proposed to Consolidate

| Concept | Implementations | Canonical | Action |
|---------|-----------------|-----------|--------|
| Auth backend | routes + services/auth + modules/auth | `modules/auth` | Consolidate (2A) |
| Registration FE | pages + features + components + context + lib | one register module + RegisterContext | Consolidate (2D) |
| Property currency/format | publish types + explore formatPrice + map format | shared property presentation | Consolidate types (2C) |
| Notification UI ownership | agent-applications page + notifications module + global hooks + NotificationsBell | notifications module owns page/hooks; bell becomes thin | Consolidate ownership (2E/2C) |
| Property cards | PropertyCard (explore), PropertyCompactCard (shared), map pins | Keep both UI variants; share types/formatters only | Do **not** force one card component yet |
| Outbound vs inbox notifications | `src/notifications` vs `modules/notifications` | Keep both; document | Do **not** merge implementations |

---

## 23. Things That Should NOT Be Changed

- `/chats` HTTP 410 compatibility endpoint
- Explore offset-pagination API branch (external contract)
- Existing auth token/session semantics and RBAC role codes
- Property lifecycle / conversations / visits / agent-applications / media / admin product behavior
- Database migration history (including duplicate PostGIS history files)
- Stack upgrades / library replacements
- UI redesign, new design system, new state library, DI framework, event bus, microservices
- Speculative clean-architecture layers “everywhere”
- Removing intentional dual notification systems (email infra vs inbox)

---

## 24. Open Questions

1. **Identity persistence ownership:** Keep `src/database/repositories/{user,session,...}` as shared infrastructure after auth colocation, or move under `modules/auth/repositories`?
2. **Property FE canonical package:** Should read models live under `modules/explore` or a thin `modules/properties` (today cache-only)?
3. **Register consolidation direction:** Absorb `features/register` into `app/modules/register`, or move pages into `features/register`? (Recommendation: `app/modules/register` to match other product features.)
4. **Notifications↔properties:** Prefer caller-passes-DTOs, or move status-subscription tables into notifications module?
5. **`ClosedBeta.tsx`:** Delete, wire to a route, or keep as dormant marketing page?
6. **Publish context global mount:** Keep app-wide for edit flows, or scope providers to `/publicar` + edit routes?
7. **Rename `src/notifications`:** Worth the churn vs documentation-only disambiguation?
8. **Authz convention enforcement:** Docs-only vs lightweight lint/rule later?

---

## Appendix A — Compatibility Constraints (explicit)

Must remain available and behavior-compatible through Phase 2 implementation:

- `/chats` → 410 + pointer to `/property-conversations`
- Explore list offset mode when `offset` query present
- Authentication + refresh + logout + verification flows
- RBAC roles and publisher/agent/admin guards
- Property lifecycle and media access
- Conversations + visits + agent applications
- In-app notifications + push subscriptions
- Admin analytics endpoints
- Existing SQL migration chain

---

## Appendix B — Finding Index

| ID | Severity | Area |
|----|----------|------|
| P2-BE-01 | HIGH → **RESOLVED (2A)** | Auth split |
| P2-BE-02 | HIGH → **RESOLVED (2B)** | properties↔notifications cycle |
| P2-BE-03 | HIGH | SQL in services |
| P2-BE-04 | HIGH → **RESOLVED (2B)** | repository→foreign service |
| P2-BE-05 | MEDIUM | authz duplication |
| P2-BE-06 | LOW–MEDIUM | layer inconsistencies |
| P2-BE-07 | MEDIUM → **RESOLVED (2B)** | database/types inversion |
| P2-FE-01 | HIGH | shared→feature imports |
| P2-FE-02 | HIGH | lib→feature imports |
| P2-FE-03 | HIGH → **RESOLVED (2C)** | publish owns property currency |
| P2-FE-04 | HIGH | registration fragmentation |
| P2-FE-05 | MEDIUM | giant pages |
| P2-FE-06 | MEDIUM | misnamed/misplaced pages |
| P2-FE-07 | MEDIUM | state-fetch drift |
| P2-FE-08 | MEDIUM | apiFetch bypass — RESOLVED (Phase 2H.2) |

---

## Appendix C — Phase gate

Phase 2 **discovery** is complete when this document is accepted.  
**No implementation** starts until an explicit Phase 2A+ execution request.

Working tree expectation for this phase: **only this audit document added** (Phase 1/1.5 hygiene commits remain a separate checkpoint).

---

## Phase 2A — Auth Colocation

**Status:** Complete (2026-08-16). Detail report: [`docs/PHASE_2A_AUTH_MIGRATION.md`](./PHASE_2A_AUTH_MIGRATION.md).

### Before

```text
src/routes/auth.routes.ts + register.route.ts
src/services/auth/*          (orchestration)
src/modules/auth/{schemas,utils}  (schemas only — unfinished migration)
```

### After

```text
src/modules/auth/
├── routes/      # auth.routes.ts, register.route.ts
├── services/    # former src/services/auth/*
├── schemas/     # unchanged location
└── utils/       # hash-password unchanged
```

`src/services/` removed (empty). `src/routes/` retains only `health.route.ts` and `root.route.ts`.

### Changes

- 11 files `git mv`'d into `modules/auth`
- `src/app.ts` registers Auth from `./modules/auth/routes/...`
- All `@/services/auth` consumers (middleware, media, tests, scripts) updated to `@/modules/auth/services`
- No barrels, no new layers, no API contract changes

### Decisions

- Canonical Auth = `src/modules/auth` (matches other domains)
- No empty controller layer — route plugins already were the handlers
- Middleware stays in `src/middlewares` (cross-cutting; imports Auth JWT)
- Identity DB repos stay in `src/database/repositories` (shared persistence)
- `src/shared/registration` and `utils/authorization.ts` left untouched (2D / authz ≠ authn)

### Deferred

- 2B: properties↔notifications cycle, agent-applications repo→service
- 2C–2G: FE boundaries, register consolidation, renames, large pages, SQL/RQ
- Optional: extract register service; move identity repos under Auth
- Pre-existing `agent-applications/lifecycle` PropertyNotFound test failures (not Auth)

Finding **P2-BE-01** is resolved.

---

## Phase 2B — Backend Boundary Normalization

**Status:** Complete (2026-08-16). Detail report: [`docs/PHASE_2B_BACKEND_BOUNDARIES.md`](./PHASE_2B_BACKEND_BOUNDARIES.md).

### Before

```text
src/database/types → modules/property-conversations + modules/property-visits   (infra → domain)
modules/notifications ⇄ modules/properties                                      (cycle)
agent-applications repository → property-conversations services                 (repo → foreign service)
```

### After

```text
src/database → 0 module imports
modules/notifications → 0 other-module imports
modules/properties → modules/notifications        (one direction)
agent-applications service → property-conversations services (service layer)
agent-applications repository → database only
```

### Changes

- Row-type files moved into owning modules: `database/types/property-conversations.ts` → `modules/property-conversations/types/property-conversation-rows.ts`; `database/types/property-visits.ts` → `modules/property-visits/types/visit-rows.ts` (12 consumers updated, all module-internal).
- `notifyPropertyActiveAgain` now receives `{ propertyId, userIds }`; `update-property-status.service` (properties) resolves pending status-subscription recipients and marks them notified — the property domain provides an explicit application-level input instead of notifications reaching into properties' repository.
- Notification price-label formatting internalized in `notification-dispatch.service` (it is notification copy); currencies cross the boundary as `string` primitives; dead `formatPropertyPriceLabel` export removed from properties.
- Post-commit conversation-sync/deactivation calls hoisted from `agent-applications.repository` into `agent-applications.service` with identical ordering and error semantics (both already ran after COMMIT).

### Architectural rationale

- Persistence row types are owned by the domain that maps them; `database/types` keeps only shared identity infrastructure types.
- Domains trigger notifications (`domain → notification request → notification system`); notifications never imports another domain module and owns only its own audience repositories.
- Repositories handle persistence only; cross-domain workflow steps belong to the service layer.

### Compatibility

API, database schema, Auth, RBAC, pagination, and `/chats` shim all unchanged.

### Validation

TypeScript PASS · build PASS · orphan scan 0 · full Vitest 304/306 (2 pre-existing `agent-applications/lifecycle` failures identical to baseline) · affected E2E 8/8 PASS · deterministic scan: 0 infra→domain edges, 0 notifications→module edges, 0 repo→service imports, no new cycles.

### Deferred findings

- Pre-existing module cycle `agents → middlewares → auth → profiles → agents` (edges: agents.routes→auth.middleware; auth.middleware→auth/jwt; auth services/routes→profiles; profiles.repository→agents/agent-property-stats.repository). Predates 2B; ownership of auth-payload composition and agent stats is an open question.
- P2-BE-03 (SQL in services), P2-BE-05 (authz duplication), P2-BE-06 (layer inconsistencies).

Findings **P2-BE-02**, **P2-BE-04**, **P2-BE-07** are resolved.

---

## Phase 2C — Canonical Property Primitives

**Status:** Complete (2026-08-16). Detail report: [`docs/PHASE_2C_CANONICAL_PROPERTY_PRIMITIVES.md`](./PHASE_2C_CANONICAL_PROPERTY_PRIMITIVES.md). Design: [`docs/superpowers/specs/2026-08-16-phase-2c-property-primitives-design.md`](./superpowers/specs/2026-08-16-phase-2c-property-primitives-design.md).

### Before

```text
explore / map
      ↓
publish/types/property-publish.types   (PropertyCurrency, PropertyType, ListingType)
map also re-declared the property/operation unions inline
```

### After

```text
publish ────────┐
explore ────────┼──→ properties/types/property-primitives
map ────────────┘
```

`my-properties → properties` for canonical primitives does **not** exist and was not created: its DTO types `currency` / `property_type` / `operation_type` as loose `string` for raw API responses, and narrowing them would make response handling stricter.

### Canonical primitives

`web/src/app/modules/properties/types/property-primitives.ts` owns `PROPERTY_CURRENCIES`/`PropertyCurrency`, `PROPERTY_TYPES`/`PropertyType`, `PROPERTY_OPERATION_TYPES`/`PropertyOperationType`, each union derived from a readonly `as const` array so runtime values and types share one source of truth.

### Ownership decision

Canonical Property **vocabulary** belongs to the Property domain; publish is a workflow and owns only wizard state. `web/src/app/modules/` was verified as an established boundary (122 files, routes resolve from it) before anything was created — no new convention, no `shared/types`, no barrel, no compatibility re-export.

### Feature-specific types intentionally left local

`PropertyPublishData` / `PublishMode` (publish), `Property` and explore DTOs (explore), `PropertyPin` / `MapFilters` / map responses (map), `MyProperty` and access types (my-properties), plus publish's Spanish-valued `OperationType` and explore's `{label, value}` `PROPERTY_TYPES` option list (name collisions with different semantics).

### API contract verification

Values verified against `PropertyCurrencySchema`, `CreatePropertySchema`, and the `chk_properties_currency` DB constraint — all match; no backend, API, or migration file was touched. Deferred observations: `listingType` (create payload) vs `operation_type` (DB/read) naming, and the absence of DB `CHECK` constraints on `property_type` / `operation_type`.

### Files changed

1 file created; 12 modified (publish 5, explore 4, map 3); none deleted. 4 duplicate canonical definitions removed.

### Validation

Web tsc error set byte-identical to baseline (24 pre-existing, 0 new) · web build PASS · web unit tests 18/18 · publish finalization tests 3/3 · affected E2E 17/17 PASS · 0 unexpected orphans · no new cycle (SCC membership identical before/after).

### Deferred findings

- Pre-existing frontend module cycle (`properties/cache/property-query-cache.ts` imports explore/map/my-properties types while those modules import the cache back) — widens into an 8-module SCC; ownership of cache-payload typing is an open question.
- 24 pre-existing web TypeScript errors and the deprecated `baseUrl` config gate; the web package has no `typecheck` script.

Finding **P2-FE-03** is resolved.

---

## Phase 2C.5 — Architecture Debt Review (triage only)

**Status:** Complete (2026-08-16). Full review: [`docs/PHASE_2C5_ARCHITECTURE_DEBT_REVIEW.md`](./PHASE_2C5_ARCHITECTURE_DEBT_REVIEW.md). No code was changed.

Re-verified the four debt items carried out of Phase 2C. Two headline corrections:

- The frontend Property cache cycle is **type-only** in the properties → feature direction (all four imports are `import type`, erased at compile time), so there is **no runtime cycle**. Severity is lower than Phase 2C implied.
- The web TypeScript debt is the **highest-priority** item, not background noise: `apiFetch` is not generic and returns `any`, so every API response in the web app is untyped at the boundary, and no CI or `typecheck` script exists to catch regressions.

Also confirmed still live: P2-FE-01 / P2-FE-02 (`lib` and shared components importing feature modules) are **runtime value imports**, making them strictly more harmful than the cache cycle and the right primary target for a frontend direction phase.

**Property vocabulary name map** (documented rather than renamed — a rename would be a breaking API contract change):

| Layer | Name |
|---|---|
| Create request body | `listingType` |
| Update request body | `operationType` |
| DB column / read responses | `operation_type` / `operationType` |
| Canonical frontend type | `PropertyOperationType` |

Reconciled in code at `update-property-basic.schema.ts` via `operationType: CreatePropertySchema.shape.listingType`.

**Proposed priority:** (1) new Phase 2H — frontend type safety & toolchain, scheduled before 2F; (2) frontend shared/lib direction, absorbing the cache cycle; (3) a dedicated DB hardening phase for the missing `property_type` / `operation_type` `CHECK` constraints (production data audit required first); (4) documentation only for the naming split. Phases 2D–2G remain as previously scoped.

---

## Phase 2H — Frontend Type Safety & Toolchain

**Status:** Complete (2026-08-16). Full report: [`docs/PHASE_2H_FRONTEND_TYPE_SAFETY.md`](./PHASE_2H_FRONTEND_TYPE_SAFETY.md).

**Before:** `apiFetch` non-generic, returning `response.json()` as `any`; 24 web TypeScript errors; no typecheck script anywhere; `baseUrl` deprecation blocked plain `tsc` runs.

**After:**

- `apiFetch<T = any>` and `uploadMultipart<T = unknown>` form a real typed API client boundary; annotated call sites (explore, map, global-search, property-details, media uploads, favorites) are typed end to end with evidence-based response types.
- Web TypeScript: **0 errors**, enforced by `pnpm --dir web run typecheck` / root `pnpm run typecheck:web` (both added this phase; `typescript@^6.0.3` added to `web` devDependencies).
- `baseUrl` removed from `web/tsconfig.json` (paths were already tsconfig-relative) — no `--ignoreDeprecations` workaround remains.
- All 24 errors fixed behavior-preservingly, except one deliberate latent-bug fix: the CLIENT registration success overlay previously indexed `REGISTER_COMPLETION["CLIENT"]` (undefined) and would have crashed at render; CLIENT now uses the OWNER variant, matching the existing copy branch intent.
- Type-only React augmentation (`web/src/types/react-dom-attributes.d.ts`) legitimizes the lowercase `fetchpriority` DOM attribute under @types/react 19 on the React 18 runtime.

**Validation:** web tsc 0 errors; Vite production build passes; 14/14 affected E2E pass (publish-property, auth-explore, share-preview ×2, auth-registration, register-validation ×9).

**Deferred (Phase 2H, now resolved by 2H.1):** ~70 untyped `apiFetch` call sites — typed in Phase 2H.1; generic default flipped `any` → `unknown`. Remaining: @types/react 19 vs react 18.3.1 runtime mismatch (resolve with the React 19 upgrade, then delete the augmentation); CI adoption (typecheck scripts are the ready entry points).

---

## Phase 2H.1 — Typed API Boundary Migration

**Status:** Complete (2026-08-17). Full report: [`docs/PHASE_2H1_TYPED_API_BOUNDARY.md`](./PHASE_2H1_TYPED_API_BOUNDARY.md).

**Before:** `apiFetch<T = any>` — ~70 production call sites still consumed the default `any`. Five annotated sites from Phase 2H were already typed.

**After:**

- `apiFetch<T = unknown>` is now the enforceable default. Any new call site that reads the body must pass an explicit response type or it fails `typecheck`.
- Every consuming call site was typed against the actual Fastify reply shape (envelope vs raw payload vs 204/`null`), cluster by cluster: notifications, visits, property-conversations, agent-applications, auth/register, publish, my-properties, admin, agents (can-review), profile, media-token, favorites GET.
- Unused-result sites (verify-email, favorites mutations, property DELETE, location PATCH) correctly remain `unknown`.
- Visits and property-conversations replaced post-hoc `as ApiResponse<T>` with `apiFetch<ApiResponse<T>>(...)`.

**Validation:** web tsc 0 errors; Vite production build passes; 18/18 affected E2E pass.

**Deferred:** raw `fetch` in `agents.service.ts` public endpoints (P2-FE-08 — resolved in Phase 2H.2); CI adoption.

---

## Phase 2H.2 — Frontend API Boundary Consistency

**Status:** Complete (2026-08-17). Full report: [`docs/PHASE_2H2_FRONTEND_API_BOUNDARY_CONSISTENCY.md`](./PHASE_2H2_FRONTEND_API_BOUNDARY_CONSISTENCY.md).

**Before:** 12 raw `fetch(` occurrences in `web/src` — 4 inside `lib/api.ts` (the boundary itself), 7 internal-backend raw fetches (`agents.service.ts` ×5, `upload-avatar.service.ts`, `update-property-image-cover.ts`), and 1 logout call. No axios/XHR/wrapper clients exist; no external-API, browser, static, or dead fetches were found.

**After:**

- All 7 migratable internal-backend raw fetches migrated to the canonical boundary with backend-verified types: agents public reads use `apiFetch<{ success: boolean; data?: T }>` with `cache: "default"` (preserving the routes' `applyPublicReadCache` browser caching); avatar upload uses `uploadMultipart<{ success: boolean; avatarUrl: string }>`; image cover uses `apiFetch<null>` (204).
- Duplicated manual `Authorization: Bearer` headers removed from avatar/cover services — they now inherit the canonical header + 401-refresh-retry with no double-refresh risk.
- **Legitimate exception (1):** `AuthContext` logout stays raw fetch — `apiFetch` would attach the possibly-expired access token and trigger refresh/retry/redirect side effects mid-logout. Marked with an in-code comment.
- Final census: 5 raw `fetch(` remain — 4 in `lib/api.ts` (boundary implementation) + 1 documented logout exception.

**Validation:** web tsc 0 errors; Vite production build passes; affected E2E 9/10 pass — the single failure (`smoke.public` wordmark on `/ingresar`) reproduces identically with all 2H.2 changes stashed and is pre-existing/unrelated. Orphan scan: 0 unexpected orphans (`lib/api-base` retains legitimate consumers). No new dependency cycles (`lib/api` imports no feature modules).

**P2-FE-08: RESOLVED.** Recommendation: proceed to Phase 2D — Register Consolidation. The pre-existing wordmark E2E failure needs a separate investigation.