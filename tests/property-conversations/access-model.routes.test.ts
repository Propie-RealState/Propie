import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { buildApp } from "@/app";
import { db } from "@/database/client";
import { generateAccessToken } from "@/modules/auth/services/jwt";
import {
  cleanupFixture,
  seedClientAgentConversationFixture,
  seedConversationFixture,
} from "../helpers/test-db";
import { createTestUser } from "../helpers/test-users";

async function tokenFor(userId: string, role: string) {
  const user = await db.query<{ email: string }>(
    `SELECT email FROM users WHERE id = $1`,
    [userId],
  );

  return generateAccessToken({
    userId,
    email: user.rows[0].email,
    role,
  });
}

describe("Client ↔ Agent HTTP access", () => {
  let fixture: Awaited<ReturnType<typeof seedClientAgentConversationFixture>>;
  let app: Awaited<ReturnType<typeof buildApp>>;
  let ownerToken: string;
  let agentToken: string;
  let clientToken: string;
  let otherAgentToken: string;
  let strangerToken: string;
  let otherAgentId: string;

  beforeAll(async () => {
    fixture = await seedClientAgentConversationFixture();
    otherAgentId = await createTestUser("AGENT");

    await db.query(
      `
        INSERT INTO property_assignments (
          property_id,
          agent_id,
          assigned_by,
          is_active
        )
        VALUES ($1, $2, $3, true)
      `,
      [fixture.propertyId, otherAgentId, fixture.ownerId],
    );

    app = await buildApp();
    ownerToken = await tokenFor(fixture.ownerId, "OWNER");
    agentToken = await tokenFor(fixture.agentId, "AGENT");
    clientToken = await tokenFor(fixture.clientId, "CLIENT");
    otherAgentToken = await tokenFor(otherAgentId, "AGENT");
    strangerToken = await tokenFor(fixture.strangerId, "CLIENT");
  });

  afterAll(async () => {
    await db.query(
      `DELETE FROM property_assignments WHERE agent_id = $1`,
      [otherAgentId],
    );
    await db.query(`DELETE FROM users WHERE id = $1`, [otherAgentId]);
    await cleanupFixture(fixture);
    await app.close();
  });

  it("owner GET conversation → 200 readOnly", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/property-conversations/${fixture.conversationId}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.readOnly).toBe(true);
  });

  it("owner GET messages → 200", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().success).toBe(true);
  });

  it("owner POST message → 403", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { body: "Owner should not send" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("FORBIDDEN");
  });

  it("owner POST read → 403", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/read`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  it("publisher agent can send", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${agentToken}` },
      payload: { body: "Agent reply" },
    });

    expect(response.statusCode).toBe(201);
  });

  it("client can send", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${clientToken}` },
      payload: { body: "Client reply" },
    });

    expect(response.statusCode).toBe(201);
  });

  it("other active agent GET → denied", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/property-conversations/${fixture.conversationId}`,
      headers: { authorization: `Bearer ${otherAgentToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  it("other active agent POST → denied", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${otherAgentToken}` },
      payload: { body: "Nope" },
    });

    expect(response.statusCode).toBe(403);
  });

  it("unrelated user GET → denied", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/property-conversations/${fixture.conversationId}`,
      headers: { authorization: `Bearer ${strangerToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  it("unrelated user POST → denied", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${strangerToken}` },
      payload: { body: "Nope" },
    });

    expect(response.statusCode).toBe(403);
  });
});

describe("Client ↔ Owner HTTP access", () => {
  let fixture: Awaited<ReturnType<typeof seedConversationFixture>>;
  let app: Awaited<ReturnType<typeof buildApp>>;
  let ownerToken: string;
  let agentToken: string;

  beforeAll(async () => {
    fixture = await seedConversationFixture();
    app = await buildApp();
    ownerToken = await tokenFor(fixture.ownerId, "OWNER");
    agentToken = await tokenFor(fixture.agentId, "AGENT");
  });

  afterAll(async () => {
    await cleanupFixture(fixture);
    await app.close();
  });

  it("owner can send on Client ↔ Owner", async () => {
    const response = await app.inject({
      method: "POST",
      url: `/property-conversations/${fixture.conversationId}/messages`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { body: "Owner reply" },
    });

    expect(response.statusCode).toBe(201);
  });

  it("other agent cannot access Client ↔ Owner", async () => {
    const getResponse = await app.inject({
      method: "GET",
      url: `/property-conversations/${fixture.conversationId}`,
      headers: { authorization: `Bearer ${agentToken}` },
    });

    expect(getResponse.statusCode).toBe(403);
  });
});
