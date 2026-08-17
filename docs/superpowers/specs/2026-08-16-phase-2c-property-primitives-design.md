# Phase 2C — Canonical Property Primitives Design

**Date:** 2026-08-16  
**Status:** Implemented (see [`docs/PHASE_2C_CANONICAL_PROPERTY_PRIMITIVES.md`](../../PHASE_2C_CANONICAL_PROPERTY_PRIMITIVES.md))

## Context

`web/src/app/modules/` is an established frontend architectural boundary, not a new convention: it already contains the publish, properties, explore, map, my-properties, and other feature modules (122 files at design time), and application routes resolve pages from those modules.

The current dependency direction is wrong because canonical Property primitives are owned by publish:

```text
explore / map / publish helpers
              ↓
publish/types/property-publish.types.ts
```

`PropertyCurrency` is imported from publish by explore and map, while property and operation unions are repeated in map. Publish is a workflow and does not own Property vocabulary.

## Architectural Decision

Centralize **canonical primitives only** under the existing Property domain boundary:

```text
web/src/app/modules/properties/types/property-primitives.ts
```

Feature-specific models remain feature-owned:

- `PropertyPublishData` and `PublishMode` remain in publish.
- Explore's `Property`, DTOs, and detail models remain in explore.
- `PropertyPin`, map filters, map responses, and clustering models remain in map.
- My-properties response/view models remain in my-properties.

No generic shared types directory, compatibility barrel, or cross-feature model consolidation will be introduced.

## Canonical Primitives

The Property module will own three readonly runtime collections and their derived unions:

```ts
export const PROPERTY_CURRENCIES = ["USD", "ARS"] as const;
export type PropertyCurrency = (typeof PROPERTY_CURRENCIES)[number];

export const PROPERTY_TYPES = [
  "HOUSE",
  "APARTMENT",
  "LAND",
  "COMMERCIAL",
  "OFFICE",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_OPERATION_TYPES = [
  "SALE",
  "RENT",
  "TEMPORARY",
] as const;
export type PropertyOperationType =
  (typeof PROPERTY_OPERATION_TYPES)[number];
```

The values match existing frontend and API contracts exactly. The arrays become the single source of truth for runtime iteration and TypeScript unions.

## Dependency Direction

After normalization:

```text
properties/types/property-primitives
       ↑          ↑          ↑
    publish    explore      map
                              ↑
                        my-properties
                        (only if it uses a primitive)
```

All consumers import canonical primitives directly from properties. Publish no longer re-exports them; this prevents a compatibility shim from preserving the old dependency.

`PropertyPublishData.listingType` retains its existing field name for compatibility but uses `PropertyOperationType`. Renaming fields, API payload keys, or UI terminology is out of scope.

## Implementation Scope

1. Add `properties/types/property-primitives.ts`.
2. Remove `PropertyCurrency`, `PropertyType`, `ListingType`, and `PROPERTY_CURRENCIES` ownership from `property-publish.types.ts`; import the canonical types it needs.
3. Update publish pages/services that consume these primitives.
4. Update explore types, mappers, and price formatting to import from properties.
5. Update map types, mappers, and formatting to use canonical primitives instead of publish imports or duplicated unions.
6. Update my-properties only where an existing canonical primitive is represented; do not change its feature models.
7. Remove stale publish-type imports and duplicated primitive unions.
8. Refresh Graphify after code changes.

## Non-goals

- No feature-specific model centralization.
- No API, payload, endpoint, or backend changes.
- No UI or copy changes.
- No mapper behavior changes.
- No broad frontend shared/lib cleanup beyond imports directly affected by these primitives.
- No registration, page extraction, or later Phase 2 work.

## Compatibility and Error Handling

This is a compile-time ownership normalization. Runtime values remain identical, so formatting fallbacks and mapper behavior remain unchanged. Existing defensive parsing of API currency/type values remains at feature boundaries; this phase does not change error handling or make API responses stricter.

## Validation

- Web TypeScript check.
- Web production build.
- Focused unit tests for touched explore/map/publish utilities.
- Focused publish, explore/map, and my-properties E2E smoke tests where available.
- Search for stale imports from `publish/types/property-publish.types` of canonical primitives.
- Search for duplicate canonical unions.
- Graphify update and dependency verification.
- Deterministic orphan/importer scan; expected result: zero unexpected orphans.

## Acceptance Criteria

- Canonical primitives are owned by `modules/properties`.
- All three unions are derived from readonly runtime arrays.
- Publish, explore, map, and applicable my-properties consumers import directly from properties.
- Feature-specific models remain feature-owned.
- No compatibility re-export, duplicate primitive implementation, or stale import remains.
- API and UI behavior are unchanged.
- TypeScript, build, focused tests, and affected E2E pass.
