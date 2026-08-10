import { describe, it, expect, beforeAll, afterAll } from "vitest";

import {
  canReadConversation,
  canSendMessage,
  canReadMessageHistorically,
} from "@/modules/property-conversations/repositories/can-access-conversation.repository";
import {
  cleanupFixture,
  seedClientAgentConversationFixture,
  seedConversationFixture,
} from "../helpers/test-db";

describe("Client ↔ Owner permissions", () => {
  let fixture: Awaited<ReturnType<typeof seedConversationFixture>>;

  beforeAll(async () => {
    fixture = await seedConversationFixture();
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
  });

  it("blocks unauthorized user", async () => {
    expect(
      await canReadConversation({
        userId: fixture.strangerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(false);
  });

  it("allows client read and send", async () => {
    expect(
      await canReadConversation({
        userId: fixture.clientId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
    expect(
      await canSendMessage({
        userId: fixture.clientId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
  });

  it("allows owner read and send", async () => {
    expect(
      await canReadConversation({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
    expect(
      await canSendMessage({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
  });

  it("blocks other agents from read and send", async () => {
    expect(
      await canReadConversation({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(false);
    expect(
      await canSendMessage({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(false);
  });
});

describe("Client ↔ Agent permissions", () => {
  let fixture: Awaited<ReturnType<typeof seedClientAgentConversationFixture>>;

  beforeAll(async () => {
    fixture = await seedClientAgentConversationFixture();
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
  });

  it("allows client and agent read/send", async () => {
    expect(
      await canSendMessage({
        userId: fixture.clientId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
    expect(
      await canSendMessage({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
  });

  it("allows owner read-only (no send)", async () => {
    expect(
      await canReadConversation({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
    expect(
      await canSendMessage({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(false);
  });

  it("blocks removed publisher agent from sending", async () => {
    await fixture.deactivateAgent();

    expect(
      await canSendMessage({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(false);
  });

  it("allows removed publisher agent historical read until revoke", async () => {
    expect(
      await canReadMessageHistorically({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
        messageCreatedAt: fixture.firstMessageAt,
      }),
    ).toBe(true);

    expect(
      await canReadMessageHistorically({
        userId: fixture.agentId,
        conversationId: fixture.conversationId,
        messageCreatedAt: new Date().toISOString(),
      }),
    ).toBe(false);
  });

  it("keeps owner observer read after agent revoke", async () => {
    expect(
      await canReadConversation({
        userId: fixture.ownerId,
        conversationId: fixture.conversationId,
      }),
    ).toBe(true);
  });
});
