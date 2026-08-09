-- Freeze PROPERTY_CLIENT counterparty from property publisher, then revoke
-- non-writer participant states so unread/notify match the new access model.
--
-- assigned_agent_id NULL  → Client ↔ Owner (both write)
-- assigned_agent_id set   → Client ↔ Agent (owner is read-only observer)

UPDATE property_conversations pc
SET
  assigned_agent_id = p.publisher_id,
  updated_at = now()
FROM properties p
WHERE pc.property_id = p.id
  AND pc.conversation_type = 'PROPERTY_CLIENT'
  AND p.publisher_type = 'AGENT'
  AND p.publisher_id IS NOT NULL
  AND pc.assigned_agent_id IS DISTINCT FROM p.publisher_id;

UPDATE property_conversations pc
SET
  assigned_agent_id = NULL,
  updated_at = now()
FROM properties p
WHERE pc.property_id = p.id
  AND pc.conversation_type = 'PROPERTY_CLIENT'
  AND (p.publisher_type = 'OWNER' OR p.publisher_type IS NULL)
  AND pc.assigned_agent_id IS NOT NULL;

-- Revoke anyone who is not a write participant for PROPERTY_CLIENT threads.
UPDATE property_conversation_participant_states ps
SET
  revoked_at = COALESCE(ps.revoked_at, now()),
  updated_at = now()
FROM property_conversations pc
INNER JOIN properties p
  ON p.id = pc.property_id
WHERE ps.conversation_id = pc.id
  AND pc.conversation_type = 'PROPERTY_CLIENT'
  AND ps.revoked_at IS NULL
  AND ps.user_id IS DISTINCT FROM pc.client_id
  AND (
    (
      pc.assigned_agent_id IS NOT NULL
      AND ps.user_id IS DISTINCT FROM pc.assigned_agent_id
    )
    OR (
      pc.assigned_agent_id IS NULL
      AND ps.user_id IS DISTINCT FROM p.owner_id
    )
  );
