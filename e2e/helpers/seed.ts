import { writeFileSync } from "node:fs";
import { join } from "node:path";

import bcrypt from "bcryptjs";

import { createE2ePool } from "./db";
import type { E2eSeedData } from "./test-data";

const OWNER_EMAIL = "e2e-owner@propie.test";
const CLIENT_EMAIL = "e2e-client@propie.test";
const AGENT_EMAIL = "e2e-agent@propie.test";
const OTHER_AGENT_EMAIL = "e2e-other-agent@propie.test";
const CONTACT_PROPERTY_TITLE = "E2E Smoke Contact Property";
const CONTACT_PROPERTY_ADDRESS = "Av. Colon 100, Cordoba";
const AGENT_PROPERTY_TITLE = "E2E Agent Published Property";
const AGENT_PROPERTY_ADDRESS = "Av. Figueroa 200, Cordoba";
const SHARE_PROPERTY_ALPHA_TITLE = "E2E Share Property Alpha";
const SHARE_PROPERTY_ALPHA_ADDRESS = "Calle Alpha 100, Cordoba";
const SHARE_PROPERTY_BETA_TITLE = "E2E Share Property Beta";
const SHARE_PROPERTY_BETA_ADDRESS = "Calle Beta 200, Cordoba";
const SEED_PASSWORD = process.env.E2E_PASSWORD ?? "E2eTestPass1!";

async function upsertUser(
  pool: ReturnType<typeof createE2ePool>,
  input: {
    email: string;
    role: "OWNER" | "CLIENT" | "AGENT";
    firstName: string;
    lastName: string;
  },
) {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  const existing = await pool.query<{ id: string }>(
    `SELECT id FROM users WHERE email = $1`,
    [input.email],
  );

  if (existing.rows[0]) {
    await pool.query(
      `
        UPDATE users
        SET password_hash = $2,
            role = $3,
            is_active = true,
            is_verified = true,
            updated_at = now()
        WHERE id = $1
      `,
      [existing.rows[0].id, passwordHash, input.role],
    );

    const userId = existing.rows[0].id;

    await pool.query(
      `
        INSERT INTO profiles (user_id, first_name, last_name)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id) DO NOTHING
      `,
      [userId, input.firstName, input.lastName],
    );

    return userId;
  }

  const created = await pool.query<{ id: string }>(
    `
      INSERT INTO users (
        first_name,
        last_name,
        email,
        password_hash,
        role,
        is_active,
        is_verified
      )
      VALUES ($1, $2, $3, $4, $5, true, true)
      RETURNING id
    `,
    [input.firstName, input.lastName, input.email, passwordHash, input.role],
  );

  const userId = created.rows[0].id;

  await pool.query(
    `
      INSERT INTO profiles (user_id, first_name, last_name)
      VALUES ($1, $2, $3)
    `,
    [userId, input.firstName, input.lastName],
  );

  return userId;
}

async function ensurePublishedProperty(
  pool: ReturnType<typeof createE2ePool>,
  ownerId: string,
  input: {
    title: string;
    description: string;
    address: string;
    imageLabel: string;
  },
) {
  const existing = await pool.query<{ id: string }>(
    `SELECT id FROM properties WHERE title = $1 LIMIT 1`,
    [input.title],
  );

  if (existing.rows[0]) {
    return existing.rows[0].id;
  }

  const property = await pool.query<{ id: string }>(
    `
      INSERT INTO properties (
        owner_id,
        title,
        description,
        property_type,
        operation_type,
        price,
        currency,
        bedrooms,
        bathrooms,
        area_m2,
        status,
        publisher_id,
        publisher_type,
        published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $1, 'OWNER', now())
      RETURNING id
    `,
    [
      ownerId,
      input.title,
      input.description,
      "HOUSE",
      "SALE",
      150000,
      "USD",
      3,
      2,
      120,
      "ACTIVE",
    ],
  );

  const propertyId = property.rows[0].id;

  await pool.query(
    `
      INSERT INTO property_commercialization (
        property_id,
        commercialization_type,
        allow_chat
      )
      VALUES ($1, 'DIRECT', true)
      ON CONFLICT (property_id) DO UPDATE
      SET allow_chat = true,
          updated_at = now()
    `,
    [propertyId],
  );

  await pool.query(
    `
      INSERT INTO property_locations (
        property_id,
        country,
        province,
        city,
        neighborhood,
        address,
        latitude,
        longitude
      )
      VALUES ($1, 'Argentina', 'Cordoba', 'Cordoba', 'Centro', $2, $3, $4)
      ON CONFLICT (property_id) DO NOTHING
    `,
    [propertyId, input.address, -31.4201, -64.1888],
  );

  await pool.query(
    `
      INSERT INTO property_images (
        property_id,
        image_url,
        thumb_url,
        is_cover,
        display_order
      )
      VALUES ($1, $2, $2, true, 0)
    `,
    [
      propertyId,
      `https://placehold.co/600x400/png?text=${encodeURIComponent(input.imageLabel)}`,
    ],
  );

  return propertyId;
}

async function ensureContactProperty(
  pool: ReturnType<typeof createE2ePool>,
  ownerId: string,
) {
  return ensurePublishedProperty(pool, ownerId, {
    title: CONTACT_PROPERTY_TITLE,
    description: "Propiedad de prueba para smoke tests E2E.",
    address: CONTACT_PROPERTY_ADDRESS,
    imageLabel: "E2E",
  });
}

async function ensureAgentAssignment(
  pool: ReturnType<typeof createE2ePool>,
  propertyId: string,
  agentId: string,
  assignedBy: string,
) {
  const existing = await pool.query<{ id: string }>(
    `
      SELECT id
      FROM property_assignments
      WHERE property_id = $1
        AND agent_id = $2
      LIMIT 1
    `,
    [propertyId, agentId],
  );

  if (existing.rows[0]) {
    await pool.query(
      `
        UPDATE property_assignments
        SET is_active = true,
            assigned_by = $2
        WHERE id = $1
      `,
      [existing.rows[0].id, assignedBy],
    );
    return;
  }

  await pool.query(
    `
      INSERT INTO property_assignments (
        property_id,
        agent_id,
        assigned_by,
        is_active
      )
      VALUES ($1, $2, $3, true)
    `,
    [propertyId, agentId, assignedBy],
  );
}

async function ensureAgentPublishedProperty(
  pool: ReturnType<typeof createE2ePool>,
  ownerId: string,
  agentId: string,
  otherAgentId: string,
) {
  const existing = await pool.query<{ id: string }>(
    `SELECT id FROM properties WHERE title = $1 LIMIT 1`,
    [AGENT_PROPERTY_TITLE],
  );

  let propertyId = existing.rows[0]?.id;

  if (!propertyId) {
    propertyId = await ensurePublishedProperty(pool, ownerId, {
      title: AGENT_PROPERTY_TITLE,
      description: "Propiedad publicada por agente para chat Client↔Agent.",
      address: AGENT_PROPERTY_ADDRESS,
      imageLabel: "Agent",
    });
  }

  await pool.query(
    `
      UPDATE properties
      SET publisher_id = $2,
          publisher_type = 'AGENT'
      WHERE id = $1
    `,
    [propertyId, agentId],
  );

  await pool.query(
    `
      INSERT INTO property_commercialization (
        property_id,
        commercialization_type,
        allow_chat
      )
      VALUES ($1, 'AGENTS', true)
      ON CONFLICT (property_id) DO UPDATE
      SET allow_chat = true,
          commercialization_type = 'AGENTS',
          updated_at = now()
    `,
    [propertyId],
  );

  await ensureAgentAssignment(pool, propertyId, agentId, ownerId);
  await ensureAgentAssignment(pool, propertyId, otherAgentId, ownerId);

  return propertyId;
}

async function ensureVisitConversation(
  pool: ReturnType<typeof createE2ePool>,
  propertyId: string,
  ownerId: string,
  clientId: string,
) {
  const existing = await pool.query<{ id: string }>(
    `
      SELECT id
      FROM property_conversations
      WHERE property_id = $1
        AND client_id = $2
        AND conversation_type = 'PROPERTY_CLIENT'
      LIMIT 1
    `,
    [propertyId, clientId],
  );

  if (existing.rows[0]) {
    return existing.rows[0].id;
  }

  const conversation = await pool.query<{ id: string }>(
    `
      INSERT INTO property_conversations (
        property_id,
        conversation_type,
        client_id,
        status
      )
      VALUES ($1, 'PROPERTY_CLIENT', $2, 'OPEN')
      RETURNING id
    `,
    [propertyId, clientId],
  );

  const conversationId = conversation.rows[0].id;

  await pool.query(
    `
      INSERT INTO property_conversation_messages (
        conversation_id,
        sender_id,
        sender_role,
        body
      )
      VALUES ($1, $2, 'CLIENT', $3)
    `,
    [conversationId, clientId, "Hola, me interesa coordinar una visita."],
  );

  for (const participant of [
    { userId: clientId, role: "CLIENT" },
    { userId: ownerId, role: "OWNER" },
  ]) {
    await pool.query(
      `
        INSERT INTO property_conversation_participant_states (
          conversation_id,
          user_id,
          participant_role
        )
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
      `,
      [conversationId, participant.userId, participant.role],
    );
  }

  return conversationId;
}

export async function seedE2eData(): Promise<E2eSeedData> {
  const pool = createE2ePool();

  try {
    const ownerId = await upsertUser(pool, {
      email: OWNER_EMAIL,
      role: "OWNER",
      firstName: "E2E",
      lastName: "Owner",
    });

    const clientId = await upsertUser(pool, {
      email: CLIENT_EMAIL,
      role: "CLIENT",
      firstName: "E2E",
      lastName: "Client",
    });

    const agentId = await upsertUser(pool, {
      email: AGENT_EMAIL,
      role: "AGENT",
      firstName: "E2E",
      lastName: "Agent",
    });

    const otherAgentId = await upsertUser(pool, {
      email: OTHER_AGENT_EMAIL,
      role: "AGENT",
      firstName: "E2E",
      lastName: "OtherAgent",
    });

    const contactPropertyId = await ensureContactProperty(pool, ownerId);
    const agentPublishedPropertyId = await ensureAgentPublishedProperty(
      pool,
      ownerId,
      agentId,
      otherAgentId,
    );
    const shareAlphaId = await ensurePublishedProperty(pool, ownerId, {
      title: SHARE_PROPERTY_ALPHA_TITLE,
      description: "Propiedad E2E para validar preview de compartir.",
      address: SHARE_PROPERTY_ALPHA_ADDRESS,
      imageLabel: "Alpha",
    });
    const shareBetaId = await ensurePublishedProperty(pool, ownerId, {
      title: SHARE_PROPERTY_BETA_TITLE,
      description: "Segunda propiedad E2E para validar preview de compartir.",
      address: SHARE_PROPERTY_BETA_ADDRESS,
      imageLabel: "Beta",
    });
    const visitConversationId = await ensureVisitConversation(
      pool,
      contactPropertyId,
      ownerId,
      clientId,
    );

    const shareProperties = [
      {
        id: contactPropertyId,
        title: CONTACT_PROPERTY_TITLE,
        address: CONTACT_PROPERTY_ADDRESS,
      },
      {
        id: shareAlphaId,
        title: SHARE_PROPERTY_ALPHA_TITLE,
        address: SHARE_PROPERTY_ALPHA_ADDRESS,
      },
      {
        id: shareBetaId,
        title: SHARE_PROPERTY_BETA_TITLE,
        address: SHARE_PROPERTY_BETA_ADDRESS,
      },
    ];

    const seedData: E2eSeedData = {
      password: SEED_PASSWORD,
      owner: { id: ownerId, email: OWNER_EMAIL },
      client: { id: clientId, email: CLIENT_EMAIL },
      agent: { id: agentId, email: AGENT_EMAIL },
      otherAgent: { id: otherAgentId, email: OTHER_AGENT_EMAIL },
      contactProperty: shareProperties[0],
      agentPublishedProperty: {
        id: agentPublishedPropertyId,
        title: AGENT_PROPERTY_TITLE,
        address: AGENT_PROPERTY_ADDRESS,
      },
      shareProperties,
      visitConversation: { id: visitConversationId },
    };

    writeFileSync(
      join(process.cwd(), "e2e", ".seed-output.json"),
      JSON.stringify(seedData, null, 2),
      "utf8",
    );

    return seedData;
  } finally {
    await pool.end();
  }
}
