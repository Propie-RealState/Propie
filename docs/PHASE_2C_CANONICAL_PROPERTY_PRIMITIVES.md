# Phase 2C — Canonical Property Primitives

**Date:** 2026-08-16
**Scope:** Frontend only. Resolves finding **P2-FE-03** (publish owns shared property currency/types).
**Design:** [`docs/superpowers/specs/2026-08-16-phase-2c-property-primitives-design.md`](./superpowers/specs/2026-08-16-phase-2c-property-primitives-design.md)

---

## Executive Summary

Canonical Property vocabulary was owned by the publish **workflow** module, so explore and map imported `PropertyCurrency` from publish, and map re-declared the property/operation unions inline. Phase 2C moved only the canonical primitives into the Property domain module and repointed every consumer.

- Created `web/src/app/modules/properties/types/property-primitives.ts` owning `PROPERTY_CURRENCIES` / `PropertyCurrency`, `PROPERTY_TYPES` / `PropertyType`, `PROPERTY_OPERATION_TYPES` / `PropertyOperationType`, each union derived from a readonly `as const` array.
- Publish no longer defines or re-exports any canonical primitive; no compatibility alias or shim was left behind.
- 12 files now import canonical primitives directly from properties (publish 5, explore 4, map 3).
- Two duplicated canonical definitions were removed (map's inline unions, publish's inline `["USD", "ARS"]` currency array).
- Feature-specific models (`PropertyPublishData`, explore `Property`, `PropertyPin`, my-properties DTOs) remain owned by their features.

Validation matches baseline exactly: web tsc error set is byte-identical to the pre-change baseline (24 pre-existing errors, zero new), web build passes, 18/18 web unit tests plus 3/3 publish finalization tests pass, 17/17 affected E2E pass, and the frontend module cycle membership is unchanged.

---

## Baseline

Recorded before any change:

| Check | Result |
|---|---|
| Web TypeScript | **24 pre-existing errors** (not a clean baseline — see below) |
| Web unit tests (`tests/web`) | 18/18 PASS |
| Publish finalization unit test | 3/3 PASS |
| Web production build | PASS |
| Graphify | Refreshed |
| Web orphan/import scan | 1 orphan (a test file — legitimate, see Orphan Scan) |

**Pre-existing web TypeScript failures.** `npx tsc -p web/tsconfig.json --noEmit` first fails with `TS5101: Option 'baseUrl' is deprecated`; using `--ignoreDeprecations 6.0` to get past the config gate reveals 24 pre-existing code errors, none in files touched by this phase. They fall into three groups: recharts tooltip/label typings in `AdminDashboard.tsx`, lowercase `fetchpriority` attributes in `PropertyImageGallery.tsx`, and `apiFetch<T>` reporting "Expected 0 type arguments" across explore/map services. The web package has no `typescript` dependency or `typecheck` script of its own, so these surface only when the root TypeScript is pointed at the web project; the real build gate (`vite build`) passes. Baseline error lines were captured and diffed after the change — see TypeScript below. Fixing them is out of scope for Phase 2C.

---

## Architectural Decision

> Centralize canonical Property primitives only. Feature-specific Property models remain owned by their features.

`web/src/app/modules/` was verified as an established boundary before creating anything: it already contains 122 files across publish, properties, explore, map, my-properties, visits, agents, admin, profile, and other modules, and `web/src/app/routes.tsx` resolves pages from it. The existing `modules/properties/` module (previously holding only `cache/property-query-cache.ts`) is the canonical Property boundary, so no new architectural convention was introduced.

## Property Primitive Ownership

`web/src/app/modules/properties/types/property-primitives.ts`:

```ts
export const PROPERTY_CURRENCIES = ["USD", "ARS"] as const;
export type PropertyCurrency = (typeof PROPERTY_CURRENCIES)[number];

export const PROPERTY_TYPES = [
  "HOUSE", "APARTMENT", "LAND", "COMMERCIAL", "OFFICE",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_OPERATION_TYPES = ["SALE", "RENT", "TEMPORARY"] as const;
export type PropertyOperationType = (typeof PROPERTY_OPERATION_TYPES)[number];
```

Intentionally left feature-owned:

| Model | Owner | Reason |
|---|---|---|
| `PropertyPublishData`, `PublishMode` | publish | Wizard workflow state, not Property vocabulary |
| `Property`, explore DTOs, detail models | explore | Explore's representation of a property |
| `PropertyPin`, `MapFilters`, map responses, clustering | map | Map's representation |
| `MyProperty`, `PropertyStatus`, `PublisherType`, access types | my-properties | My-properties representation |
| `OperationType` (Spanish UI values in `PublishStep1`) | publish | Different semantics: UI labels `venta`/`alquiler`/`temporario`, not the API vocabulary |
| `PROPERTY_TYPES` label list in `Explore.tsx` | explore | Name collision only: a `{ label, value }` UI option list whose `value` is already type-anchored to the canonical union via `MapFilters["propertyType"]` |

## Before Dependency Direction

```text
explore ──┐
map ──────┼──→ publish/types/property-publish.types  (PropertyCurrency)
          │
map ──────┴──→ inline duplicated "HOUSE"|... and "SALE"|... unions
publish ───────  owned PropertyCurrency / PropertyType / ListingType
```

## After Dependency Direction

```text
publish ────────┐
explore ────────┼──→ properties/types/property-primitives
map ────────────┘
```

`my-properties → properties` for canonical primitives **does not exist and was not created** — see API/Backend Contract Verification.

Measured importers of the canonical file:

| Module | Files |
|---|---|
| publish | `pages/PublishStep1.tsx`, `pages/PublishStep3.tsx`, `pages/PublishSuccess.tsx`, `services/updatePropertyBasic.ts`, `types/property-publish.types.ts` |
| explore | `types/property.types.ts`, `mappers/property.mapper.ts`, `mappers/property-details.mapper.ts`, `utils/formatPrice.ts` |
| map | `types/map.types.ts`, `mappers/property-pin.mapper.ts`, `utils/map-format.ts` |

The only remaining cross-module imports from publish types are two explore mappers importing `PropertyPublishData` (`fetch-edit-publish-wizard-data.ts`, `map-property-to-publish-data.ts`). These consume a publish-owned **workflow** model to hydrate the edit wizard, not canonical vocabulary, so they are correct and were left unchanged.

## API/Backend Contract Verification

Verification only — no backend, API, schema, or migration file was modified.

| Primitive | Frontend value | Backend/API source | Match |
|---|---|---|---|
| Currency | `USD`, `ARS` | `PropertyCurrencySchema = z.enum(["USD","ARS"])`; DB `CHECK (currency IN ('USD','ARS'))` in `030-add-property-currency.sql` | Yes |
| Property type | `HOUSE`, `APARTMENT`, `LAND`, `COMMERCIAL`, `OFFICE` | `CreatePropertySchema.propertyType` enum; same five values in search labels | Yes |
| Operation type | `SALE`, `RENT`, `TEMPORARY` | `CreatePropertySchema.listingType` enum; same three in search labels | Yes |

**No discrepancy found.** Two observations recorded as deferred, not changed:

1. The API uses `listingType` in the create payload while the DB column and read responses use `operation_type` / `operationType`. `PropertyPublishData.listingType` therefore keeps its field name (it mirrors the create payload) while its **type** is now `PropertyOperationType`.
2. `properties.property_type` and `properties.operation_type` are `TEXT` with no DB `CHECK` constraint; the enum is enforced only by the zod schemas. Noted as an observation about the existing schema — out of scope here.

## Files Created

- `web/src/app/modules/properties/types/property-primitives.ts`

## Files Modified

| File | Change |
|---|---|
| `publish/types/property-publish.types.ts` | Removed `PropertyType`, `ListingType`, `PropertyCurrency`, `PROPERTY_CURRENCIES`; imports canonical primitives; `listingType` retyped to `PropertyOperationType` (field name unchanged) |
| `publish/pages/PublishStep1.tsx` | Canonical import; `Record<ListingType, OperationType>` → `Record<PropertyOperationType, OperationType>` |
| `publish/pages/PublishStep3.tsx` | Canonical import; inline `["USD","ARS"] as PropertyCurrency[]` → `PROPERTY_CURRENCIES` |
| `publish/pages/PublishSuccess.tsx` | Canonical import |
| `publish/services/updatePropertyBasic.ts` | Canonical import |
| `explore/types/property.types.ts` | Canonical import |
| `explore/mappers/property.mapper.ts` | Canonical import |
| `explore/mappers/property-details.mapper.ts` | Canonical import |
| `explore/utils/formatPrice.ts` | Canonical import |
| `map/types/map.types.ts` | Canonical import; `MapFilters` inline unions replaced with `PropertyOperationType` / `PropertyType` |
| `map/mappers/property-pin.mapper.ts` | Canonical import |
| `map/utils/map-format.ts` | Canonical import |

## Files Deleted

None.

## Imports Changed

11 import statements retargeted from `publish/types/property-publish.types` to `properties/types/property-primitives`, plus one new canonical import inside `property-publish.types.ts` itself. `ListingType` was renamed to `PropertyOperationType` at its two use sites; no other identifier changed.

## Duplicate Definitions Removed

| Duplicate | Location | Resolution |
|---|---|---|
| `operationType?: "SALE" \| "RENT" \| "TEMPORARY"` | `map/types/map.types.ts` | Replaced with `PropertyOperationType` (literally identical union) |
| `propertyType?: "HOUSE" \| ... \| "OFFICE"` | `map/types/map.types.ts` | Replaced with `PropertyType` (literally identical union) |
| `["USD", "ARS"] as PropertyCurrency[]` | `publish/pages/PublishStep3.tsx` | Replaced with `PROPERTY_CURRENCIES` (same values, same order) |
| `ListingType` | `publish/types/property-publish.types.ts` | Removed; `PropertyOperationType` is canonical |

Post-change sweep confirms a single definition of each canonical primitive, and zero remaining inline `"USD" | "ARS"`, `"HOUSE" | "APARTMENT"`, or `"SALE" | "RENT"` unions anywhere in `web/src`.

## Graphify Results

`graphify update .` run after implementation.

Deterministic import scan over `web/src` (static, dynamic, and side-effect imports; `@/` alias plus relative resolution):

- Cross-module imports of canonical primitives from publish: **0**
- Canonical file importers: publish 5, explore 4, map 3
- **No new cycle introduced.** A frontend module cycle exists — `visits ↔ property-conversations ↔ publish ↔ my-properties ↔ properties ↔ map ↔ explore ↔ agents` — but it is **pre-existing**. Proven by reconstructing the pre-2C graph (retargeting every canonical edge back to the publish types file, which is exactly what Phase 2C changed) and re-running Tarjan SCC: the strongly-connected component contains the identical set of 8 modules before and after. The cycle is driven by `properties/cache/property-query-cache.ts` importing explore, map, and my-properties feature types while those modules import the cache back — a separate ownership issue, deferred below.

## Orphan Scan Results

Deterministic importer analysis over `web/src`: **1 orphan**, `publish/finalization/resolve-wizard-finalization.test.ts`. This is a vitest-discovered test file, not dead code — the known false-positive class. Nothing was deleted. **0 unexpected orphans**, unchanged from baseline.

## TypeScript

Baseline and post-change error lines were captured and compared: **24 errors before, 24 after, with an empty diff** — the error set is identical, so Phase 2C introduced zero new type errors. All 24 are the pre-existing failures described in Baseline.

## Tests

| Suite | Result |
|---|---|
| `tests/web` | 18/18 PASS (identical to baseline) |
| `publish/finalization/resolve-wizard-finalization.test.ts` | 3/3 PASS |

No test was modified.

## E2E

Run with system Edge (sandbox lacks Playwright Chromium/ffmpeg; temporary config deleted after the run) — **17/17 PASS**:

```text
publish-property, publish-commercialization, edit-property-finalization,
auth-explore, property-soft-delete, property-soft-delete-cache
```

Covers publish, explore, and my-properties surfaces. No E2E test was modified.

## Build

`pnpm -C web run build` (vite + PWA): **PASS**.

## Compatibility Verification

| Item | Status |
|---|---|
| API payloads | Unchanged — no request construction touched |
| API response handling | Unchanged — `PropertyPin`, explore `Property`, and my-properties DTOs keep loose `string` fields; defensive `normalizeCurrency` parsing untouched |
| Field names | Unchanged |
| `listingType` | Unchanged field name; type is now the canonical equivalent |
| UI terminology / copy / structure | Unchanged |
| Runtime primitive values | Unchanged — `PROPERTY_CURRENCIES` preserves `["USD","ARS"]` order used by the currency toggle |
| Mapper behavior | Unchanged |
| Formatting behavior | Unchanged |
| Backend / DB / migrations | Untouched |

## Deferred Issues

- **Pre-existing frontend module cycle** (`properties ↔ explore/map/my-properties`, widening into an 8-module SCC). Root cause: `properties/cache/property-query-cache.ts` imports feature-owned types from explore, map, and my-properties for its cache payload generics, while those modules import the cache keys back. Resolving it means deciding who owns cache-payload typing — a genuine ownership question, deliberately not guessed here.
- **Web TypeScript debt:** 24 pre-existing errors and the deprecated `baseUrl` config gate; the web package has no `typecheck` script, so these are invisible in normal builds.
- **`property_type` / `operation_type` lack DB `CHECK` constraints**, unlike `currency`. Observation only; schema changes are out of scope.
- Later phases (2D register consolidation, 2E renames, 2F page extraction, 2G SQL/React Query alignment) remain untouched.
