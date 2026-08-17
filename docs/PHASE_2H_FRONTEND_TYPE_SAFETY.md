# Phase 2H — Frontend Type Safety & Toolchain

Date: 2026-08-16
Status: COMPLETE

## Executive Summary

Phase 2H established an enforceable TypeScript boundary for frontend API
responses and drove the web TypeScript error count from 24 to 0.

- `apiFetch` and `uploadMultipart` are now generic (`apiFetch<T>`), making the
  typed API client boundary real instead of aspirational.
- A `typecheck` script now exists in `web/package.json` (plus a root
  `typecheck:web` convenience script), both exiting non-zero on any error, so
  type safety is enforceable locally and in any future CI.
- The deprecated `baseUrl` compiler option was removed, so `tsc` runs clean on
  TypeScript 6 without `--ignoreDeprecations`.
- All 24 pre-existing web TypeScript errors were fixed. 23 fixes are strictly
  type-level / behavior-preserving; 1 is a deliberate latent-crash fix in the
  CLIENT registration success overlay (documented below).
- One real latent bug was found and fixed via the type system: the
  registration success overlay would have crashed at render time for CLIENT
  registrations.

## Baseline

- Web TypeScript (`tsc -p web/tsconfig.json --noEmit --ignoreDeprecations 6.0`):
  **24 errors** across 13 files.
- `apiFetch` call-site census: **5 annotated call sites** (`apiFetch<T>` in
  explore, map, global-search, property-details services) producing TS2558,
  and roughly **70 untyped call sites** across publish, visits, notifications,
  conversations, agent-applications, auth/register pages, favorites, profile,
  agents, my-properties, admin, and media-token.
- No typecheck script existed anywhere; `tsc` was not installable from `web/`
  (no `typescript` devDependency).

## Typed API Client Boundary

`web/src/lib/api.ts`:

- `apiFetch<T = any>(path, options?, _retry?): Promise<T>` — the 401-refresh
  retry recursion forwards `T`.
- `uploadMultipart<T = unknown>(path, formData, _retry?): Promise<T>` —
  previous return type was already `Promise<unknown>`, so the default is
  unchanged for existing callers.

### Why the default is `any`, not `unknown`

Defaulting to `unknown` would immediately break ~70 untyped call sites, and
typing them all in one phase would require inventing response types for every
endpoint without evidence — worse than `any`, because wrong types create false
confidence. The chosen contract:

- Untyped call sites keep exactly the status quo (`any`), no new risk.
- Annotated call sites (`apiFetch<T>`) are now genuinely typed end to end.
- New/updated call sites must pass an explicit response type.
- **Deferred:** flip the default to `unknown` once call sites are typed
  incrementally (tracked as remaining debt below).

### Call sites typed in this phase (evidence-based only)

| Call site | Response type | Evidence |
| --- | --- | --- |
| `explore.service.ts` | `PropertyDTO[]` | existing DTO, already annotated |
| `property-details.service.ts` | existing annotation | already annotated |
| `global-search.service.ts` | existing annotation | already annotated |
| `map.service.ts` (×2) | `PropertiesMapResponse`, `NearbyPropertiesResponse` | existing DTOs, already annotated |
| `upload-property-images.ts` | `{ images: RawMediaSource["images"] }` | backend `property-media.controller.ts` replies `{ images: uploadedImages }` |
| `upload-property-videos.ts` | `{ videos: RawMediaSource["videos"] }` | backend replies `{ videos: uploadedVideos }` |
| `favorites-storage.ts` | `{ data?: unknown }` | structural only; runtime guard (`Array.isArray`) unchanged |

## Toolchain

- `web/package.json`: added `"typecheck": "tsc -p tsconfig.json --noEmit"` and
  `typescript@^6.0.3` devDependency (matches the root version; single TS
  version across the repo).
- Root `package.json`: added `"typecheck:web": "tsc -p web/tsconfig.json --noEmit"`.
- `web/tsconfig.json`: removed `"baseUrl": "."`. The `paths` entries were
  already tsconfig-relative (`./src/*`), so resolution is unchanged; the
  TS 6 `baseUrl` deprecation error is gone and no `--ignoreDeprecations`
  workaround is needed.
- CI: the repo has no `.github`/CI infrastructure at all (backend included).
  Introducing CI is a repo-level decision deferred to a separate phase; the
  typecheck scripts are the ready-made entry points for it.

## Error Fixes (24 → 0)

All fixes preserve runtime behavior unless flagged.

| File | Error | Fix |
| --- | --- | --- |
| explore/map/global-search/property-details services (5× TS2558, 2× TS7006) | `apiFetch` not generic | generic `apiFetch<T>`; existing annotations now apply |
| `PublishStep2.tsx` (2× TS2322), `use-media-upload-queue.ts` (2× TS2339) | untyped upload services; union property access | typed upload services from backend evidence; split ternary into `if/else` so TS narrows (identical logic) |
| `PropertyImageGallery.tsx` (3× TS2322) | lowercase `fetchpriority` unknown to @types/react 19 | type-only module augmentation `web/src/types/react-dom-attributes.d.ts`; DOM attribute output unchanged (camelCase `fetchPriority` would misbehave on the React 18 runtime) |
| `AccountCreationForm.tsx` (2× TS2783) | literal `data-testid` overwritten by spread | removed the literals; `fieldAriaProps` spread already supplies the identical values (verified in `validation/components.tsx`) |
| `RegisterVerification.tsx` (TS2322) | `"CLIENT"` not a `RegisterCompletionVariant` | **behavior fix**: CLIENT now maps to the OWNER overlay variant. Previously `REGISTER_COMPLETION["CLIENT"]` was `undefined` and the overlay would crash on `theme.gradient` when a CLIENT registration completed. The copy branch already used the OWNER theme for CLIENT, so this matches intent. |
| `RegisterPersonalData.tsx` (TS2352) | non-overlapping cast | `as unknown as Record<string, string>` (same runtime) |
| `Share.tsx` (TS2345) | narrowing not applied inside nested async closure | captured `const propertyId = id` after the guard |
| `MyVisits.tsx` (TS2345) | `Map` value type excluded `null` despite `set(..., null)` | widened Map value type with `| null` |
| `favorites-storage.ts` (TS7006) | untyped response | typed `apiFetch<{ data?: unknown }>`; runtime guards unchanged |
| `main.tsx` (TS2339) | `in`-narrowing collapses `window` to `never` in else branch | bare global `setTimeout` (identical runtime) |
| `AdminDashboard.tsx` (TS2322, TS2339) | recharts 3 formatter/label prop types | wrapped `labelFormatter` (`String(label)` on an already-string label); cast Pie label props to the datum shape recharts spreads at runtime |

## Validation

- **TypeScript:** `pnpm --dir web run typecheck` and root `pnpm run typecheck:web`
  both exit 0 with **0 errors** (no `--ignoreDeprecations` needed).
- **Build:** `pnpm run build` in `web/` passes (Vite + PWA output generated).
- **Backend:** untouched (only a root `package.json` script added); backend
  suite not re-run.
- **E2E (14/14 pass):**
  - `publish-property.spec.ts` — covers the typed multipart upload chain. PASS
  - `auth-explore.spec.ts` — covers `apiFetch`-heavy explore + gallery. PASS
  - `share-preview.spec.ts` (desktop + mobile) — covers `Share.tsx`. PASS
  - `auth-registration.spec.ts` — covers verification + success overlay. PASS
  - `register-validation.spec.ts` (9 tests) — covers `AccountCreationForm`
    testids and register pages. PASS
  - Note: registration specs initially failed because the manually started dev
    servers (`scripts/dev.sh`) lack `VITE_PUBLIC_REGISTRATION_ENABLED` /
    `E2E_CAPTURE_VERIFICATION`; with Playwright-managed servers (which inject
    those flags) all pass. Environmental, not a code issue.

## Compatibility Verification

- API payloads/requests: unchanged (all edits are types, narrowing splits, or
  identical-value cleanups).
- `data-testid` attributes: unchanged in rendered DOM (spread supplied
  identical values).
- `fetchpriority` DOM attribute: unchanged (augmentation is type-only).
- One intentional behavior change: CLIENT registration success overlay renders
  with the OWNER theme instead of crashing (latent bug fix, flagged above).

## Remaining Debt / Deferred

1. **~70 untyped `apiFetch` call sites** — type incrementally with real DTOs,
   then flip the generic default from `any` to `unknown`. Largest clusters:
   notifications (9), visits (8), property-conversations (8), publish (~13),
   agent-applications (5), favorites (4 remaining), auth/register pages.
2. **@types/react 19 vs react 18.3.1 runtime mismatch** — types permit
   React-19-only features the runtime lacks. Align when React is upgraded to
   19; then delete `web/src/types/react-dom-attributes.d.ts`.
3. **No CI** — wire `typecheck:web` (and the backend build/tests) into CI when
   the repo adopts one.
