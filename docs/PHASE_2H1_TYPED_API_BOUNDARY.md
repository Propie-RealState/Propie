# Phase 2H.1 — Typed API Boundary Migration

Date: 2026-08-17
Status: COMPLETE

## Executive Summary

Phase 2H.1 flipped `apiFetch` from `T = any` to `T = unknown` and migrated
every production call site that consumed the response onto an explicit,
backend-verified response type. Web TypeScript remains at 0 errors. Call
sites that discard the body (204s, fire-and-forget mutations) correctly keep
the default `unknown`.

## Method

1. Flip the default first. Every previously-silent `any` consumer surfaced as
   a compile error (38 errors across 13 files).
2. Type each cluster against the actual Fastify `reply.send(...)` shape.
   Envelope `{ success, data, meta? }` vs raw payload vs 204/`null` was
   verified per endpoint, not assumed.
3. Convert remaining `as ApiResponse<T>` casts in visits and
   property-conversations to `apiFetch<ApiResponse<T>>(...)` so the type
   lives at the client boundary, not after the fact.
4. Leave unused-result call sites on the default `unknown`.

## Default Change

```ts
export async function apiFetch<T = unknown>(
  path: string,
  options?: RequestInit,
  _retry = false,
): Promise<T>
```

`uploadMultipart<T = unknown>` was already `unknown` from Phase 2H.

## Clusters Typed

| Cluster | Sites | Envelope | Evidence |
| --- | --- | --- | --- |
| notifications | 9 | `{ success, data, meta? }` | `notifications.controller.ts` |
| visits | 8 | `{ success, data }` | existing `ApiResponse<T>` + visit controllers |
| property-conversations | 8 | `{ success, data }` | existing `ApiResponse<T>` + conversation controllers |
| agent-applications | 5 | `{ success, data }` | `agent-applications.controller.ts` |
| auth login / me | 3 | `{ success, data: { accessToken, refreshToken, user } }` / `{ success, data: User }` | `auth.routes.ts`, `auth.service.ts` |
| register | 3 | `{ success, data: { email, requiresVerification } }` | `register.route.ts` |
| publish create | 1 | `{ propertyId }` (no envelope) | `property-write.repository.ts` |
| publish GET by id | 1 | raw property + media arrays | `findPropertyByIdController` `reply.send(property)` |
| publish mutations | 8 | `{ ok: true }` / `{ success }` / 204 `null` / raw location | `property-lifecycle.controller.ts`, `property-media.controller.ts` |
| geocoding | 1 | `AddressSuggestionsResponse` | existing frontend type, return type already declared |
| my-properties | 3 | `OwnedProperty[]` / `{ success }` | GET `/properties/mine`; status controllers |
| admin BI | 1 | `{ success, data: AdminBIData }` | `admin-analytics.controller.ts` |
| agents can-review / create review | 2 | `{ success, data }` | existing `CanReviewResult` / `AgentReview` |
| profile PUT | 1 | `{ success, data }` | `profile.routes.ts` |
| media token | 1 | `{ token }` | existing runtime guard |
| favorites GET | 1 | `{ data?: unknown }` | Phase 2H; runtime `Array.isArray` unchanged |

## Unused-result sites (intentionally `unknown`)

These compile because the body is discarded; typing them would invent a
shape nobody reads:

- `RegisterVerification.tsx` — POST `/auth/verify-email`, `/auth/verification/resend`
- `favorites-storage.ts` — POST `/favorites/sync`, POST/DELETE `/favorites/:id`
- `delete-property.service.ts` — DELETE `/properties/:id` (204)
- `update-property-location.ts` — PATCH location (raw row, callers ignore it)

## Compatibility

- No API, payload, status-code, or runtime-behavior change.
- Defensive `??` / `?.` fallbacks in notifications, agent-applications, and
  favorites were preserved.
- `as` casts that existed only because `apiFetch` returned `any` were
  replaced by the generic. Remaining `as` are on optional `data` fields
  (`response?.data as NotificationItem`) matching pre-existing nullability.

## Validation

- `pnpm --dir web run typecheck` / `pnpm run typecheck:web`: **0 errors**
- `pnpm --dir web run build`: PASS
- E2E **18/18 PASS**: admin-dashboard ×4, auth-explore, contact-property,
  publish-property, schedule-visit, auth-registration, register-validation ×9

## Deferred

1. `agents.service.ts` still uses raw `fetch` for public profile/property
   list endpoints (P2-FE-08). Out of scope: those are not `apiFetch` sites.
2. `update-property-location` unused raw-row reply could be typed if a
   caller ever consumes it.
3. CI adoption remains a repo-level decision; `typecheck:web` is the gate.
