import { db } from "@/database/client";

import { USER_ROLES } from "@/constants/roles";
import { hasRole } from "@/utils/authorization";

import { ensureParticipantStates } from "../repositories/participant-states.repository";
import { getConversationContext } from "../repositories/participants.repository";
import {
  getPropertyChatGate,
  upsertPropertyConversation,
} from "../repositories/property-conversations.repository";
import { mapConversationRow } from "../utils/map-conversation";

async function assertClientUser(userId: string) {
  const result = await db.query<{ role: string }>(
    `
      SELECT role
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [userId],
  );

  if (!hasRole(result.rows[0]?.role ?? "", USER_ROLES.CLIENT)) {
    throw new Error("FORBIDDEN");
  }
}

function resolveAssignedAgentId(gate: {
  publisherId: string | null;
  publisherType: "OWNER" | "AGENT" | null;
}): string | null {
  if (gate.publisherType === "AGENT" && gate.publisherId) {
    return gate.publisherId;
  }

  return null;
}

export async function startConversationService(input: {
  clientId: string;
  propertyId: string;
}) {
  await assertClientUser(input.clientId);

  const gate = await getPropertyChatGate(input.propertyId);

  if (!gate) {
    throw new Error("PROPERTY_NOT_AVAILABLE");
  }

  if (!gate.allowChat) {
    throw new Error("CHAT_DISABLED");
  }

  const assignedAgentId = resolveAssignedAgentId(gate);

  const conversation = await upsertPropertyConversation({
    propertyId: input.propertyId,
    clientId: input.clientId,
    assignedAgentId,
  });

  const context = await getConversationContext(conversation.id);

  if (!context) {
    throw new Error("CONVERSATION_NOT_FOUND");
  }

  if (!context.clientId) {
    throw new Error("CONVERSATION_NOT_FOUND");
  }

  const participants: Array<{
    userId: string;
    role: "CLIENT" | "OWNER" | "AGENT";
  }> = [
    { userId: context.clientId, role: "CLIENT" },
  ];

  if (context.assignedAgentId) {
    participants.push({
      userId: context.assignedAgentId,
      role: "AGENT",
    });
  } else {
    participants.push({
      userId: context.ownerId,
      role: "OWNER",
    });
  }

  await ensureParticipantStates({
    conversationId: conversation.id,
    participants,
  });

  return mapConversationRow(conversation);
}
