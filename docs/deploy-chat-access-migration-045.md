# Production prerequisite — Migration 045 (Chat Access Model)

## Requirement

New Client ↔ Owner / Client ↔ Agent authorization **must not** go live against an un-migrated database.

File:

```text
src/database/schemas/045-conversation-assigned-agent-backfill.sql
```

## What it does

1. For `PROPERTY_CLIENT` conversations on properties with `publisher_type = 'AGENT'`, set  
   `assigned_agent_id = properties.publisher_id` (frozen counterparty).
2. For `OWNER` (or null) publishers, set `assigned_agent_id = NULL`.
3. Revoke active `property_conversation_participant_states` rows for users who are not write participants under the new model:
   - Client ↔ Owner → keep Client + Owner
   - Client ↔ Agent → keep Client + Agent (owner is observer, no write `ps` row)

Does **not** modify `PROPERTY_INTERNAL`.

## Idempotency

Safe to re-run:

- Uses `IS DISTINCT FROM` / targeted `WHERE` so already-correct rows are skipped.
- Revoke uses `COALESCE(ps.revoked_at, now())` and `revoked_at IS NULL` so already-revoked rows are left alone.

Project schema runner (`scripts/setup-db.sh`) applies all `src/database/schemas/*.sql` in sorted order on setup. On environments that re-apply every file, re-running `045` is safe.

## Deployment order

```text
1. Apply migration 045 (schema runner / db:setup / migrate-supabase)
2. Verify invariants (SQL below)
3. Deploy backend (new authorization)
4. Deploy frontend (readOnly UX already present)
5. Smoke: Contactar + Client↔Agent owner RO + schedule visit
```

## Verification SQL (run after 045)

```sql
-- OWNER publishers must have null assigned_agent_id
SELECT COUNT(*) AS owner_publisher_mismatches
FROM property_conversations pc
JOIN properties p ON p.id = pc.property_id
WHERE pc.conversation_type = 'PROPERTY_CLIENT'
  AND (p.publisher_type = 'OWNER' OR p.publisher_type IS NULL)
  AND pc.assigned_agent_id IS NOT NULL;

-- AGENT publishers must match publisher_id
SELECT COUNT(*) AS agent_publisher_mismatches
FROM property_conversations pc
JOIN properties p ON p.id = pc.property_id
WHERE pc.conversation_type = 'PROPERTY_CLIENT'
  AND p.publisher_type = 'AGENT'
  AND p.publisher_id IS NOT NULL
  AND pc.assigned_agent_id IS DISTINCT FROM p.publisher_id;

-- Active write participants must only be client + owner/agent counterparty
SELECT COUNT(*) AS invalid_active_writers
FROM property_conversation_participant_states ps
JOIN property_conversations pc ON pc.id = ps.conversation_id
JOIN properties p ON p.id = pc.property_id
WHERE pc.conversation_type = 'PROPERTY_CLIENT'
  AND ps.revoked_at IS NULL
  AND ps.user_id IS DISTINCT FROM pc.client_id
  AND (
    (pc.assigned_agent_id IS NOT NULL AND ps.user_id IS DISTINCT FROM pc.assigned_agent_id)
    OR (pc.assigned_agent_id IS NULL AND ps.user_id IS DISTINCT FROM p.owner_id)
  );
```

All three counts must be `0`.
