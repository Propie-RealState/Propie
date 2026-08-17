# Phase 2C.5 — Architecture Debt Review

**Date:** 2026-08-16
**Type:** Review / triage only. **No architectural changes were made.** No temporary code was required to measure any finding, so nothing had to be reverted.
**Scope:** The four debt items surfaced by Phase 2C, plus directly connected implications.

Every finding below was re-verified against the current repository rather than inherited from earlier documents. Where a prior document was imprecise, the correction is called out.

---

## Executive Summary

| # | Finding | Verified severity | Actually harmful today? | Fix when | Owning phase |
|---|---|---|---|---|---|
| 1 | Frontend Property cache cycle | **LOW** (was reported higher) | No — the inbound half is type-only and erased at compile time | Later, bundled with #5 | Frontend shared/lib direction phase (2C-follow-up / 2G) |
| 2 | Web TypeScript debt | **HIGH** | **Yes** — `apiFetch` is not generic and returns `any`, so every API response is untyped; no CI or `typecheck` script exists | **Next** | New dedicated phase (proposed **2H — Frontend type safety & toolchain**) |
| 3 | DB Property enum hardening | **LOW–MEDIUM** | Not today — both write paths are zod-validated and local data is clean | Later | Dedicated DB hardening phase |
| 4 | `listingType` ↔ `operation_type` split | **MEDIUM** (comprehension), **do not rename** | No functional defect — the split is already reconciled explicitly in code | Document now, rename only under API versioning | API contract phase, or never |
| 5 | *(cross-check)* `lib`/shared components → feature modules | **MEDIUM–HIGH** | Yes — these are **runtime value imports**, strictly worse than #1 | With #1 | Same phase as #1 |

**Headline conclusion:** the two items that felt most alarming after Phase 2C (the cache cycle, the enum constraints) are the *least* harmful, while the item easiest to overlook — web TypeScript being unenforced and `apiFetch` erasing all response types — is the one actively degrading safety across the entire frontend. The roadmap below is ordered accordingly.

---

## Finding 1 — Frontend Property Cache Dependency Cycle

### What is the problem?

`web/src/app/modules/properties/cache/property-query-cache.ts` imports view models from three feature modules, while those features import the cache back, producing a module-level strongly-connected component.

**Outbound (properties → features), all four are `import type`:**

```ts
import type { GlobalSearchResponse } from "../../explore/types/global-search.types";
import type { Property } from "../../explore/types/property.types";
import type { OwnedProperty } from "../../my-properties/types/my-properties.types";
import type { PropertiesMapResponse } from "../../map/types/map.types";
```

**Inbound (features → properties), value imports:**

| File | Imports |
|---|---|
| `explore/hooks/usePublishedProperties.ts` | `propertyQueryKeys` (and re-exports it) |
| `my-properties/hooks/useMyProperties.ts` | `propertyQueryKeys` |
| `my-properties/pages/MyProperties.tsx` | `syncCachesAfterPropertySoftDelete` |

### Why does it exist?

`syncCachesAfterPropertySoftDelete` is a genuinely cross-feature operation: one soft delete must update the Explore listing, My Properties, global search, and map caches at once. It was centralized in `properties` (correct — no single feature owns it), but it was typed using each feature's own view model, which dragged four feature types back into the domain module.

### Is it actually harmful?

**No, not operationally — and this corrects the Phase 2C report's framing.** Every properties → feature edge is `import type`, which TypeScript erases at compile time. The runtime and bundler graph therefore contains only features → properties, which is acyclic. `vite build` passes with no circular-dependency warnings.

The harm is limited to comprehension and static analysis: dependency scanners report an 8-module SCC, which masks genuine cycles that might appear later.

### Boundary violated

Domain-owns-representation inversion: a domain module is typed in terms of how four features each represent a property. It is the same class of defect as Phase 2C's publish-owned primitives, one level up (view models instead of primitives).

### Smallest correct fix

Replace the four imported generics with the minimal structural shapes the function actually uses. The code only ever reads `.id` (and `.type` for map pins), so:

```ts
queryClient.setQueryData<{ id: string }[]>(propertyQueryKeys.published, ...)
```

This deletes all four feature imports with no file moves, no new abstraction, and no runtime change. Rejected alternatives: fragmenting the sync into each feature (breaks the atomic guarantee that motivated it) and inverting so features own the keys (relocates the same coupling).

### Risk of fixing

**LOW.** Pure type-level change; the emitted JavaScript is byte-identical. Trade-off: `setQueryData` call sites lose full view-model typing, so a future payload-shape change would not be caught there. Acceptable, since the function only filters by id.

### Verdict

**Fix later, bundled with Finding 5** — both are the same "who owns the shared frontend surface" question, and Finding 5 is strictly more harmful. Fixing #1 alone would be optimizing the least damaging instance.

---

## Finding 2 — Web TypeScript Debt

### What is the problem?

Three compounding gaps:

1. **Nothing enforces web type checking.** The repository has **no `.github` directory and no CI at all**; `web/package.json` has no `typescript` dependency and no `typecheck` script. The only build gate, `vite build`, uses esbuild and does not type-check.
2. **The config itself blocks checking.** `tsc -p web/tsconfig.json` fails immediately with `TS5101: Option 'baseUrl' is deprecated`; type checking is only possible via `--ignoreDeprecations 6.0`.
3. **24 real errors across 13 files** sit behind that gate.

### Verified error breakdown

| Group | Count | Files |
|---|---|---|
| `apiFetch<T>` arity (`TS2558`) + consequential implicit-any (`TS7006`) | **8** | `explore.service.ts`, `global-search.service.ts`, `property-details.service.ts`, `map.service.ts` |
| `fetchpriority` lowercase JSX attribute (`TS2322`) | 3 | `PropertyImageGallery.tsx` |
| recharts tooltip/label typings (`TS2339`, `TS2322`) | 2 | `AdminDashboard.tsx` |
| Spread overwrites earlier property (`TS2783`) | 2 | `features/register/components/AccountCreationForm.tsx` |
| Property-does-not-exist (`TS2339`) | 3 | `use-media-upload-queue.ts` ×2, `main.tsx` |
| Assorted (`TS2322`, `TS2345`, `TS2352`, `TS7006`) | 6 | `PublishStep2.tsx`, `RegisterVerification.tsx`, `RegisterPersonalData.tsx`, `Share.tsx`, `MyVisits.tsx`, `favorites-storage.ts` |

### Root cause of the largest group

`apiFetch` is **not generic**:

```ts
export async function apiFetch(path: string, options?: RequestInit, _retry = false) { ... return data; }
```

`data` comes from `response.json()`, so it is `any`. Five call sites write `apiFetch<PropertyDTO[]>(...)`, which is both an error and a false promise: **every HTTP response in the web app is untyped at the boundary.** The DTO types and mappers downstream look rigorous but are anchored to `any`, so a backend field rename or type change would produce no compile error anywhere.

### Is it actually harmful?

**Yes — this is the most harmful item reviewed.** Three concrete harms:

- Zero type safety at the API boundary across the whole frontend, while appearing type-safe.
- `TS2783` (a spread silently overwriting an explicitly set property) in the registration form is a latent behavior-bug pattern, not stylistic noise.
- With no CI and no `typecheck` script, the error count can only grow, and every future frontend phase validates against a moving baseline. Phase 2C already had to work around this by diffing captured error lists.

### Boundary violated

The application/API type boundary, plus a toolchain enforcement gap.

### Smallest correct fix

Sequential, each independently verifiable:

1. Add a `typecheck` script to `web/package.json` and resolve the `baseUrl` deprecation (drop `baseUrl`, keep `paths`).
2. Make `apiFetch` generic: `apiFetch<T = unknown>(...): Promise<T>`. **Expect this to surface new errors** currently hidden by `any` — that is the point, and it must be baselined before proceeding.
3. Triage the remaining ~16 errors by group; fix `TS2783` first (potential real bug).
4. Align `@types/react` (`^19.2.15`) with the installed `react` (`18.3.1`), which likely explains the `fetchpriority` group.

### Risk of fixing

**MEDIUM,** concentrated in step 2: typing `apiFetch` may expose a significant number of previously masked errors, so it needs its own phase with a recorded baseline rather than being folded into a boundary phase. Steps 1, 3, and 4 are low risk.

### Verdict

**Fix next.** Propose a dedicated **Phase 2H — Frontend type safety & toolchain**, scheduled *before* Phase 2F (large-page extraction), since extracting large pages without type checking is materially more dangerous.

---

## Finding 3 — Database Property Enum / Check-Constraint Hardening

### What is the problem?

`properties.property_type` and `properties.operation_type` are unconstrained `TEXT` (`005-properties.sql`), while comparable columns elsewhere carry `CHECK` constraints.

### Convention precedent (verified)

`CHECK (... IN (...))` is an established convention in this schema: `currency` (030), `users.role` (003, 039), conversation `status` / `sender_role` / `content_type` / `participant_role` (032), `conversation_type` (033), visit `status` / `actor_role` / `event_type` (034), `commercialization_mode` (038), review roles (024). The two property columns are the outliers.

### Is it actually harmful?

**Not today.** Both write paths are validated with the same zod source of truth:

- Create: `CreatePropertySchema` enums.
- Update: `updatePropertyBasicSchema` reuses `CreatePropertySchema.shape.propertyType` / `.shape.listingType`.
- `property-write.repository.ts` writes these columns only via those two validated paths.

Live data in the local dev database is fully canonical:

```text
property_type : HOUSE 57, LAND 3
operation_type: SALE 55, RENT 3, TEMPORARY 2
currency      : USD 58, ARS 2
```

(Caveat: local dev data only — production has not been audited.)

The exposure is future-facing: any new write path (admin tooling, bulk import, migration script, direct SQL) would bypass the only enforcement that exists.

### Boundary violated

Database integrity convention — application-level validation as the sole guarantee for a closed vocabulary.

### Smallest correct fix

One additive migration mirroring `030-add-property-currency.sql`, adding `chk_properties_property_type` and `chk_properties_operation_type`. Prerequisite: audit **production** distinct values first; the migration fails if any legacy row violates.

### Risk of fixing

**MEDIUM in production, LOW locally.** No API or behavior change, but a failed constraint addition blocks deploy. Requires a pre-flight data audit and a documented remediation path for nonconforming rows.

### Verdict

**Fix later, in a dedicated DB hardening phase.** Explicitly not suitable for 2D–2G, all of which are code-structure phases that forbid schema changes.

---

## Finding 4 — `listingType` ↔ `operation_type` Naming Split

### What is the problem?

One concept carries three names across layers:

| Layer | Name |
|---|---|
| Create request body | `listingType` |
| Update request body | `operationType` |
| DB column | `operation_type` |
| Read responses / map DTOs | `operationType` / `operation_type` |
| Frontend publish wizard state | `listingType` |
| Canonical FE type (Phase 2C) | `PropertyOperationType` |

The notable part is that **the inconsistency exists inside the API surface itself**: create and update name the same field differently.

### Why does it exist?

Almost certainly incremental growth — the create endpoint predates the update endpoint, which adopted the DB's `operation_type` naming. The codebase already reconciles it deliberately and in one place:

```ts
operationType: CreatePropertySchema.shape.listingType,
```

That line in `update-property-basic.schema.ts` is proof both names denote one vocabulary, and that the split is understood rather than accidental drift.

### Is it actually harmful?

**No functional defect.** Every path is wired correctly and validated against a single enum source. The harm is comprehension cost: a reader must learn that three names mean one thing, and the mapping is easy to get backwards. That risk is amplified by Finding 2 — because `apiFetch` returns `any`, a wrong key at a call site produces **no compile error**, only a silently ignored field.

### Boundary violated

API contract consistency / ubiquitous language.

### Smallest correct fix

**Not a rename.** Renaming any of these is a public API contract change, which standing constraints forbid, and would require lockstep frontend/backend deploys.

Ranked options:

1. **Document the canonical vocabulary** (`PropertyOperationType`) and the per-layer name map in the architecture audit. Zero risk, captures most of the value.
2. If convergence is genuinely wanted later: additively accept `operationType` on create, keep `listingType` working, migrate clients, then deprecate — an API versioning exercise, not a refactor.

### Risk of fixing

Option 1: **negligible.** Option 2: **HIGH** — contract change, client lockstep, deprecation window.

### Verdict

**Document now; defer any rename indefinitely.** Owner is a future API contract/versioning phase, or never. This is a legitimate "leave it and write it down" item.

---

## Finding 5 — Cross-Check: `lib` and Shared Components Import Feature Modules

Directly connected to Finding 1 (same ownership question), and re-verified as still live — these correspond to existing findings **P2-FE-01** and **P2-FE-02**.

**`web/src/lib` → feature modules (runtime value imports):**

| File | Imports |
|---|---|
| `lib/media/use-property-media-assets.ts` | `findPropertyById` from `app/modules/publish/services` |
| `lib/location-preferences.ts` | `updateNotificationPreferences` from `app/modules/notifications/services` |

**Shared components → feature modules (runtime value imports):** `app/components/properties/PropertyCompactCard.tsx` and `PropertyManagementRow.tsx` import from explore, map, and my-properties; `app/components/navigation/NotificationsBell.tsx` imports notifications services.

**Why this matters for prioritization:** unlike Finding 1, these are **value** imports, so they are real runtime edges in the bundle — genuine cycles rather than erased type references. Any phase that tackles frontend dependency direction should treat these as the primary target and fold Finding 1 in as the smaller, related case.

---

## Prioritized Roadmap

| Priority | Work | Contains | Rationale | Risk |
|---|---|---|---|---|
| **1** | **Phase 2H — Frontend type safety & toolchain** (new, proposed) | Finding 2 | Nothing enforces web types and every API response is `any`; this gates the trustworthiness of all later frontend phases | MEDIUM — isolate the `apiFetch` generic step with its own baseline |
| **2** | Frontend shared/lib direction phase | Findings 5 (P2-FE-01/02) + 1 | Real runtime coupling; Finding 1 is the same defect class and is cheap once here | LOW–MEDIUM |
| **3** | DB hardening phase (new, proposed) | Finding 3 | Independent of code phases; needs a production data audit first | MEDIUM in prod |
| **4** | Documentation-only | Finding 4 | Capture the vocabulary map; costs nothing, removes the main real risk (misunderstanding) | None |
| **Never / API versioning only** | Renaming `listingType` → `operationType` | Finding 4 | Breaking contract change with no functional payoff | HIGH |

### Sequencing note

Phase **2H should precede 2F** (large-page extraction). Extracting large components while the type checker is unenforced and API responses are `any` means refactors cannot be validated by the compiler.

### Explicitly unchanged

Phases 2D (register consolidation), 2E (renames/page ownership), 2F (large-page extraction), and 2G (SQL / React Query alignment) are untouched by this review and remain as previously scoped. Phase 2C remains closed.

---

## Corrections to Prior Documents

- **`docs/PHASE_2C_CANONICAL_PROPERTY_PRIMITIVES.md`** described the frontend cache cycle as a deferred cycle without distinguishing import kinds. Verified here: the properties → feature half is entirely `import type` and is erased at compile time, so there is **no runtime cycle**. The finding stands but is lower severity than implied.
- The same report listed the web TypeScript errors as background context. Verified here: the largest group has a single root cause (`apiFetch` is not generic and returns `any`), which makes this the highest-priority item rather than incidental noise.
