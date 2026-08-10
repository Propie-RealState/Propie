import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/database/client";
import { listConversationsService } from "@/modules/property-conversations/services/list-conversations.service";
import { markReadService } from "@/modules/property-conversations/services/mark-read.service";
import { sendMessageService } from "@/modules/property-conversations/services/send-message.service";
import {
  cleanupFixture,
  seedClientAgentConversationFixture,
  seedConversationFixture,
} from "../helpers/test-db";

async function getParticipantUnread(
  conversationId: string,
  userId: string,
) {
  const result = await db.query<{
    unread_count: number;
    last_read_at: string | null;
  }>(
    `
      SELECT unread_count, last_read_at
      FROM property_conversation_participant_states
      WHERE conversation_id = $1
        AND user_id = $2
    `,
    [conversationId, userId],
  );

  return result.rows[0];
}

describe("unread counters (Client ↔ Owner)", () => {
  let fixture: Awaited<ReturnType<typeof seedConversationFixture>>;

  beforeAll(async () => {
    fixture = await seedConversationFixture();
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
  });

  it("increments unread for owner, not for unrelated agent", async () => {
    await sendMessageService({
      userId: fixture.clientId,
      conversationId: fixture.conversationId,
      body: "Unread bump",
    });

    const ownerState = await getParticipantUnread(
      fixture.conversationId,
      fixture.ownerId,
    );
    const agentState = await getParticipantUnread(
      fixture.conversationId,
      fixture.agentId,
    );

    expect(ownerState.unread_count).toBeGreaterThan(0);
    expect(agentState).toBeUndefined();
  });

  it("resets unread on mark read", async () => {
    await markReadService({
      userId: fixture.ownerId,
      conversationId: fixture.conversationId,
    });

    const ownerState = await getParticipantUnread(
      fixture.conversationId,
      fixture.ownerId,
    );

    expect(ownerState.unread_count).toBe(0);
  });

  it("lists conversation with latest preview", async () => {
    await sendMessageService({
      userId: fixture.clientId,
      conversationId: fixture.conversationId,
      body: "Latest preview body",
    });

    const inbox = await listConversationsService({
      userId: fixture.ownerId,
      userRole: "OWNER",
    });

    const row = inbox.find((item) => item.id === fixture.conversationId);
    expect(row?.lastMessagePreview).toContain("Latest preview");
  });
});

describe("unread counters (Client ↔ Agent owner observer)", () => {
  let fixture: Awaited<
    ReturnType<typeof seedClientAgentConversationFixture>
  >;

  beforeAll(async () => {
    fixture = await seedClientAgentConversationFixture();
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
  });

  it("increments unread for agent, not owner observer", async () => {
    await sendMessageService({
      userId: fixture.clientId,
      conversationId: fixture.conversationId,
      body: "For agent only",
    });

    const agentState = await getParticipantUnread(
      fixture.conversationId,
      fixture.agentId,
    );
    const ownerState = await getParticipantUnread(
      fixture.conversationId,
      fixture.ownerId,
    );

    expect(agentState.unread_count).toBeGreaterThan(0);
    expect(ownerState).toBeUndefined();
  });

  it("owner mark-read is forbidden and does not clear agent unread", async () => {
    const before = await getParticipantUnread(
      fixture.conversationId,
      fixture.agentId,
    );

    await expect(
      markReadService({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).rejects.toThrow("FORBIDDEN");

    const after = await getParticipantUnread(
      fixture.conversationId,
      fixture.agentId,
    );

    expect(after.unread_count).toBe(before.unread_count);
  });
});
