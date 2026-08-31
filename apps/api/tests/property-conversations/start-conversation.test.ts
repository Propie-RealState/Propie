import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/database/client";
import { listConversationsService } from "@/modules/property-conversations/services/list-conversations.service";
import { startConversationService } from "@/modules/property-conversations/services/start-conversation.service";
import {
  cleanupStartConversationProperty,
  seedStartConversationProperty,
} from "../helpers/test-db";

describe("conversation creation (owner publisher)", () => {
  let fixture: Awaited<ReturnType<typeof seedStartConversationProperty>>;

  beforeAll(async () => {
    fixture = await seedStartConversationProperty({ publisherType: "OWNER" });
  });

  afterAll(async () => {
    await cleanupStartConversationProperty(fixture);
  });

  it("client creates conversation linked to property", async () => {
    const conversation = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    expect(conversation.propertyId).toBe(fixture.propertyId);
    expect(conversation.clientId).toBe(fixture.clientId);
    expect(conversation.assignedAgentId).toBeNull();
    expect(conversation.status).toBe("OPEN");
  });

  it("returns existing conversation for same property+client", async () => {
    const first = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    const second = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    expect(second.id).toBe(first.id);
  });

  it("conversation visible to owner in list", async () => {
    const conversation = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    const inbox = await listConversationsService({
      userId: fixture.ownerId,
      userRole: "OWNER",
    });

    expect(inbox.map((item) => item.id)).toContain(conversation.id);
  });

  it("conversation not visible to non-publisher agents", async () => {
    const conversation = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    const inbox = await listConversationsService({
      userId: fixture.agentId,
      userRole: "AGENT",
    });

    expect(inbox.map((item) => item.id)).not.toContain(conversation.id);
  });

  it("rejects when allow_chat is false", async () => {
    await fixture.setAllowChat(false);

    await expect(
      startConversationService({
        clientId: fixture.clientId,
        propertyId: fixture.propertyId,
      }),
    ).rejects.toThrow("CHAT_DISABLED");
  });
});

describe("conversation creation (agent publisher)", () => {
  let fixture: Awaited<ReturnType<typeof seedStartConversationProperty>>;

  beforeAll(async () => {
    fixture = await seedStartConversationProperty({ publisherType: "AGENT" });
  });

  afterAll(async () => {
    await cleanupStartConversationProperty(fixture);
  });

  it("freezes assigned_agent_id to publisher agent", async () => {
    const conversation = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    expect(conversation.assignedAgentId).toBe(fixture.agentId);

    const states = await db.query<{ user_id: string; participant_role: string }>(
      `
        SELECT user_id, participant_role
        FROM property_conversation_participant_states
        WHERE conversation_id = $1
          AND revoked_at IS NULL
        ORDER BY participant_role
      `,
      [conversation.id],
    );

    expect(states.rows.map((row) => row.user_id).sort()).toEqual(
      [fixture.agentId, fixture.clientId].sort(),
    );
    expect(states.rows.map((row) => row.user_id)).not.toContain(
      fixture.ownerId,
    );
  });

  it("visible to publisher agent and owner (list)", async () => {
    const conversation = await startConversationService({
      clientId: fixture.clientId,
      propertyId: fixture.propertyId,
    });

    const agentInbox = await listConversationsService({
      userId: fixture.agentId,
      userRole: "AGENT",
    });
    const ownerInbox = await listConversationsService({
      userId: fixture.ownerId,
      userRole: "OWNER",
    });

    expect(agentInbox.map((item) => item.id)).toContain(conversation.id);
    expect(ownerInbox.map((item) => item.id)).toContain(conversation.id);

    const ownerRow = ownerInbox.find((item) => item.id === conversation.id);
    expect(ownerRow?.readOnly).toBe(true);
  });
});
