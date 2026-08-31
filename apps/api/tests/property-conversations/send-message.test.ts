import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/database/client";
import { sendMessageService } from "@/modules/property-conversations/services/send-message.service";
import {
  cleanupFixture,
  seedConversationFixture,
} from "../helpers/test-db";

async function countNotifications(userId: string) {
  const result = await db.query<{ count: string }>(
    `
      SELECT COUNT(*)::text AS count
      FROM notifications
      WHERE user_id = $1
        AND type = 'MESSAGE_RECEIVED'
    `,
    [userId],
  );

  return Number(result.rows[0]?.count ?? 0);
}

async function getLatestMessage(conversationId: string) {
  const result = await db.query<{ sender_id: string; body: string }>(
    `
      SELECT sender_id, body
      FROM property_conversation_messages
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `,
    [conversationId],
  );

  return result.rows[0] ?? null;
}

describe("messaging (Client ↔ Owner)", () => {
  let fixture: Awaited<ReturnType<typeof seedConversationFixture>>;

  beforeAll(async () => {
    fixture = await seedConversationFixture();
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
  });

  it("client sends message", async () => {
    const message = await sendMessageService({
      userId: fixture.clientId,
      conversationId: fixture.conversationId,
      body: "Client follow-up",
    });

    expect(message.senderId).toBe(fixture.clientId);
    expect(message.body).toBe("Client follow-up");
  });

  it("owner sends message", async () => {
    await sendMessageService({
      userId: fixture.ownerId,
      conversationId: fixture.conversationId,
      body: "Owner reply",
    });

    const latest = await getLatestMessage(fixture.conversationId);
    expect(latest?.sender_id).toBe(fixture.ownerId);
    expect(latest?.body).toBe("Owner reply");
  });

  it("blocks non-publisher agent from sending", async () => {
    await expect(
      sendMessageService({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
        body: "Agent should not send",
      }),
    ).rejects.toThrow("FORBIDDEN");
  });

  it("creates MESSAGE_RECEIVED for owner participant, not agent", async () => {
    const ownerBefore = await countNotifications(fixture.ownerId);
    const agentBefore = await countNotifications(fixture.agentId);

    await sendMessageService({
      userId: fixture.clientId,
      conversationId: fixture.conversationId,
      body: "Hola owner",
    });

    expect(await countNotifications(fixture.ownerId)).toBe(ownerBefore + 1);
    expect(await countNotifications(fixture.agentId)).toBe(agentBefore);
  });
});
