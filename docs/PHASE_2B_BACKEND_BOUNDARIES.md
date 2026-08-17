# Phase 2B — Backend Boundary & Dependency Direction Normalization

**Date:** 2026-08-16
**Scope:** Backend only. Resolves findings **P2-BE-07** (database/types → domain inversion), **P2-BE-02** (notifications ↔ properties cycle), **P2-BE-04** (agent-applications repository → conversation services).

---

## Executive Summary

Three backend boundary defects were resolved with minimal, behavior-preserving changes:

1. **Database type inversion removed.** The two row-shape type files under `src/database/types/` that imported domain types were moved into the modules that own them. `src/database/` now has **zero** imports from `src/modules/`.
2. **Notifications ↔ properties cycle broken.** The properties domain now resolves its own status-subscription recipients and passes them to the notification service as an explicit input; price-label formatting (notification copy) moved into notifications. The notifications module now has **zero** imports from any other domain module.
3. **Repository → foreign service dependency removed.** The two post-commit calls into property-conversations services were hoisted from the agent-applications repository into its service, preserving exact ordering and error semantics. No repository in the codebase imports a service anymore.

No new modules, barrels, interfaces, or shared dumping grounds were introduced. API contracts, database schema, Auth, and RBAC are unchanged. All validation matches baseline: TypeScript, build, 0 orphans, 304/306 Vitest (2 pre-existing failures unchanged), 8/8 affected E2E.

---

## Baseline (recorded before any change)

| Check | Result |
|---|---|
| API TypeScript (`tsc --noEmit`) | PASS |
| Targeted suites (notifications, properties, property-status, property-conversations, property-visits, agent-applications) | 176/178 — only the 2 known pre-existing `agent-applications/lifecycle` failures |
| Import-graph confirmation | All three Phase 2 relationships still present (verified by deterministic import scan) |

Pre-existing failures (reproduced at baseline and after every change; **not** caused by this phase):

- `agent applications lifecycle > allows the owner to accept an application` — 500 (`PropertyNotFoundError` from `assertPropertyAcceptsAgents`)
- `agent applications lifecycle > rejects accepting an already accepted application again` — 500 (same root cause)

Both fail in `assertPropertyAcceptsAgents` (properties module), which runs **before** any code changed in this phase.

---

## Database Type Boundary (P2-BE-07)

### Investigation

| Database type file | Imported domain types | Why it existed | Consumers |
|---|---|---|---|
| `src/database/types/property-conversations.ts` | `MessageContentType`, `ParticipantRole`, `PropertyConversationStatus`, `PropertyConversationType` from `modules/property-conversations/types` | Row shapes reuse domain enums/unions for column typing | 7 files — **all inside `modules/property-conversations`** |
| `src/database/types/property-visits.ts` | `VisitActorRole`, `VisitEventType`, `VisitStatus` from `modules/property-visits/types` | Same | 5 files — **all inside `modules/property-visits`** (incl. `post-visit-system-message.service`) |

Every consumer of these row types lives inside the owning domain module. The files were infrastructure-labeled but domain-owned in practice — the inversion existed only because of file placement.

### Resolution

Row types moved into the owning modules (persistence-specific types owned by the domain that maps them):

- `src/database/types/property-conversations.ts` → `src/modules/property-conversations/types/property-conversation-rows.ts`
- `src/database/types/property-visits.ts` → `src/modules/property-visits/types/visit-rows.ts`

All 12 consumers updated to module-relative imports. `src/database/types/` retains only genuinely shared infrastructure types (`auth`, `users`, `roles`) consumed by the central identity repositories — no module imports remain in `src/database/`.

---

## Notifications ↔ Properties Cycle (P2-BE-02)

### Exact cycle

```text
properties/services/{publish-property, update-property-basic, update-property-status}
    → notifications/services/notification-dispatch.service        (notify* calls — legitimate)

notifications/services/notification-dispatch.service
    → properties/repositories/property-status-subscriptions.repository   (find + mark)   ← cycle edge
    → properties/types/property-currency.types                    (price formatting)     ← cycle edge
```

### Ownership decision

- **Kept direction:** `properties → notifications`. A domain triggering its notification is the correct application-level flow (domain → notification request → notification system).
- **Status subscriptions stay in properties.** The subscribe API (`property-subscriptions.controller`, `subscribe-property-status.service`) and the table's lifecycle are property-owned. Instead of notifications querying that table, the property domain now resolves the audience and passes it as an explicit input (per the "domain provides a small application-level input" principle).
- **Price-label formatting moved to notifications.** `formatPropertyPriceLabel` was used **only** to compose notification body copy — it is notification presentation logic, not a property concept. Currency codes cross the boundary as plain `string` primitives.

### Changes

- `notifyPropertyActiveAgain(propertyId)` → `notifyPropertyActiveAgain({ propertyId, userIds })`; no longer queries or marks subscriptions.
- `update-property-status.service` (properties) now orchestrates the workflow inside the existing `runInBackground` callback: fetch pending subscriber IDs → dispatch → mark notified. Same ordering as before (mark ran after `createNotifications`).
- `notifyPropertyPriceChanged` types currencies as `string` and uses a private `formatPriceLabel` (identical `Intl.NumberFormat` logic) with the same `input ?? property.currency ?? "USD"` fallback chain.
- `properties/types/property-currency.types.ts` trimmed to `DEFAULT_PROPERTY_CURRENCY` (its remaining consumer is `update-property-basic.service`); the now-dead `formatPropertyPriceLabel` export and unused `PropertyCurrency` re-export were removed.

**Result:** `src/modules/notifications` imports **nothing** from any other domain module — no god module: it receives explicit inputs from callers and owns its own audience repositories (`findFavoriteUserIdsByPropertyRepository`, `findUsersNearPropertyRepository`, unchanged).

Behavior note: one unreachable edge case changed — if the property row vanished between the status update and the background dispatch, subscriptions are now marked notified after an empty dispatch (previously skipped). The property was fetched and updated by the same service moments earlier, so this path cannot occur in practice.

---

## Agent Applications → Conversations Boundary (P2-BE-04)

### Investigation

`agent-applications.repository.ts` invoked two property-conversations **services**:

- `updateOwnerAgentApplicationStatusRepository` — called `syncParticipantsOnAgentEnabled` **after COMMIT** when status = ACCEPTED.
- `revokeOwnerAgentApplicationRepository` — called `deactivatePropertyAgentAssignment` **after COMMIT** when a row was updated.

These are cross-domain workflow steps (accepting/revoking an agent affects conversation participation), not persistence. The workflow is owned by agent-applications at the **service** level; conversations owns the participant operations. A repository must not orchestrate another domain's business logic.

### Resolution

Both calls hoisted into `agent-applications.service.ts`:

- `updateOwnerAgentApplicationStatus`: after the repo returns, runs `syncParticipantsOnAgentEnabled` (when ACCEPTED) **before** the notification block — same order as before (sync previously ran inside the repo call, ahead of notify), and **outside** the notify try/catch so failures propagate identically.
- `revokeOwnerAgentApplication`: awaits the repo, then runs `deactivatePropertyAgentAssignment` when a row was updated.

The repository is now SQL + transaction only. Since both calls already ran **after COMMIT**, transactional semantics are byte-identical.

### Repository boundary sweep

A repo-wide scan for `repositories/*.ts` importing any `services/` path found **only** this one case. No other repository orchestrates foreign domain logic.

---

## Additional Findings

- **Pre-existing module-level cycle (deferred):** `modules/agents → middlewares → modules/auth → modules/profiles → modules/agents`, via:
  - `agents/routes/agents.routes.ts` → `middlewares/auth.middleware`
  - `middlewares/auth.middleware` → `modules/auth/services/jwt`
  - `modules/auth` (auth.service, auth.routes, register.route) → `modules/profiles` (repository, service, mapper)
  - `modules/profiles/repositories/profiles.repository` → `modules/agents/repositories/agent-property-stats.repository`

  All four edges predate Phase 2B (auth → profiles existed before 2A inside `src/services/auth`). Two of the edges are ordinary route→middleware wiring; the load-bearing smells are `auth → profiles` (login response embeds profile payload) and the `profiles repo → agents repo` cross-domain repository import. Ownership of "auth user payload composition" and "agent stats in profile" is an open architectural question — documented, not guessed. Candidate for a later phase.
- **No lint infrastructure:** the repo has no ESLint config or `lint` script (pre-existing); the lint step of this phase is N/A.

## Changes Made

| File | Change |
|---|---|
| `src/database/types/property-conversations.ts` | **moved** → `src/modules/property-conversations/types/property-conversation-rows.ts` (import made module-relative) |
| `src/database/types/property-visits.ts` | **moved** → `src/modules/property-visits/types/visit-rows.ts` (import made module-relative) |
| 7 files in `modules/property-conversations` (repositories ×4, utils ×2, services ×1) | import path → `../types/property-conversation-rows` |
| 5 files in `modules/property-visits` (repositories ×3, utils ×1, services ×1) | import path → `../types/visit-rows` |
| `src/modules/notifications/services/notification-dispatch.service.ts` | removed both properties imports; `notifyPropertyActiveAgain` takes `{ propertyId, userIds }`; private `formatPriceLabel` + `FALLBACK_PRICE_CURRENCY`; currency params typed `string` |
| `src/modules/properties/services/update-property-status.service.ts` | background callback now: fetch pending subscriber IDs → dispatch → mark notified (uses own `property-status-subscriptions.repository`) |
| `src/modules/properties/types/property-currency.types.ts` | removed dead `formatPropertyPriceLabel` export and unused `PropertyCurrency` re-export |
| `src/modules/agent-applications/repositories/agent-applications.repository.ts` | removed both conversation-service imports and post-commit calls; SQL/transactions only |
| `src/modules/agent-applications/services/agent-applications.service.ts` | orchestrates `syncParticipantsOnAgentEnabled` (accept) and `deactivatePropertyAgentAssignment` (revoke) after the repo calls |
| `tests/property-conversations/agent-lifecycle.test.ts` | invokes `syncParticipantsOnAgentEnabled` explicitly after the repo call (sync moved to service layer; preserves the test's original coverage intent) |

No files deleted (2 moved). No endpoints, schemas, migrations, or SQL statements changed.

---

## Dependency Graph — Before

```text
src/database/types  →  modules/property-conversations, modules/property-visits   (inversion)
modules/notifications  ⇄  modules/properties                                     (cycle)
agent-applications repository  →  property-conversations services                (repo → foreign service)
```

## Dependency Graph — After

```text
src/database  →  (no module imports)                     0 edges
modules/notifications  →  (no other domain module)       0 edges
modules/properties  →  modules/notifications             one direction only
agent-applications service  →  property-conversations services   (service level)
agent-applications repository  →  database only
```

Verified by a deterministic import scan (static/dynamic/side-effect imports, `@/` alias + relative resolution) over `src/`, `tests/`, `scripts/`:

- `database → modules` edges: **0**
- `notifications → other module` edges: **0**
- `repository → service` imports: **0**
- New cycles introduced: **none** (Tarjan SCC; the only module-level cycle is the pre-existing agents/profiles/middlewares/auth loop documented above)

Graphify graph regenerated (`graphify update .`).

## Orphan Scan

Deterministic importer analysis (same approach as Phase 1.5): **0 orphans** (entrypoints `src/server.ts`, `src/app.ts` excluded).

## TypeScript

`tsc --noEmit`: **PASS** (after each of the three changes and at the end).

## Tests

| Suite | Result |
|---|---|
| property-conversations + property-visits (after fix 1) | 114/114 PASS |
| notifications + properties + property-status (after fix 2) | 56/56 PASS |
| agent-applications + property-conversations (after fix 3) | pass except the 2 pre-existing failures |
| **Full Vitest suite** | **304 passed / 2 failed (306)** — identical to Phase 2A baseline; both failures are the documented pre-existing `PropertyNotFoundError` cases, which fail in `assertPropertyAcceptsAgents` before any Phase 2B code executes |

## Build

`pnpm run build` (`tsc` + `tsc-alias`): **PASS**.

## E2E

Affected flows run with system Edge (sandbox lacks Playwright Chromium/ffmpeg; temporary config deleted after the run):

```text
publish-property, edit-property-finalization, contact-property,
schedule-visit, property-soft-delete   →   8/8 PASS
```

## Compatibility Verification

- **API:** no endpoint, method, request/response schema, status code, or error behavior changed. `notifyPropertyActiveAgain`'s signature is internal (single caller updated in the same change).
- **Database:** no migrations, tables, columns, indexes, constraints, or SQL statements changed.
- **Auth / RBAC:** untouched.
- **Pagination / `/chats` shim:** untouched.

## Remaining Technical Debt

- P2-BE-03 — SQL outside repositories (e.g. `getPropertySummary` inline SQL in notification-dispatch, context queries in agent-applications service). Deferred to 2G.
- P2-BE-05 — authorization duplication.
- P2-BE-06 — layer inconsistencies (profiles/media/admin/chats).
- Pre-existing agents/profiles/middlewares/auth module cycle (documented above).

## Deferred Work

- Phase 2C–2G (frontend boundaries, register consolidation, renames, large pages, SQL/RQ alignment) — explicitly out of scope.
- The 2 pre-existing `agent-applications/lifecycle` failures (`PropertyNotFoundError`) — unchanged from baseline; root cause lives in `assertPropertyAcceptsAgents` / test fixture, untouched by this phase.
