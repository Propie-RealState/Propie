import {
  getConversationContext,
  isActiveAgentOnProperty,
  isOwnerObserver,
  isWriteParticipant,
} from "./participants.repository";
import { getParticipantState } from "./participant-states.repository";

export async function canManageConversation(input: {
  userId: string;
  conversationId: string;
}): Promise<boolean> {
  const context = await getConversationContext(input.conversationId);

  if (!context) {
    return false;
  }

  if (context.ownerId === input.userId) {
    return true;
  }

  if (context.conversationType === "PROPERTY_INTERNAL") {
    return (
      context.internalAgentId === input.userId
      && await isActiveAgentOnProperty(input.userId, context.propertyId)
    );
  }

  if (context.assignedAgentId) {
    return (
      context.assignedAgentId === input.userId
      && await isActiveAgentOnProperty(input.userId, context.propertyId)
    );
  }

  return false;
}

/** Read access: write participants + owner observer on Client ↔ Agent. */
export async function canReadConversation(input: {
  userId: string;
  conversationId: string;
}): Promise<boolean> {
  const context = await getConversationContext(input.conversationId);

  if (!context) {
    return false;
  }

  if (isOwnerObserver(input.userId, context)) {
    return true;
  }

  const state = await getParticipantState(input);

  if (state?.revoked_at) {
    return false;
  }

  return isWriteParticipant(input.userId, context);
}

/** @deprecated Prefer canReadConversation */
export async function canAccessConversation(input: {
  userId: string;
  conversationId: string;
}): Promise<boolean> {
  return canReadConversation(input);
}

export async function canSendMessage(input: {
  userId: string;
  conversationId: string;
}): Promise<boolean> {
  const context = await getConversationContext(input.conversationId);

  if (!context) {
    return false;
  }

  if (isOwnerObserver(input.userId, context)) {
    return false;
  }

  const state = await getParticipantState(input);

  if (!state || state.revoked_at) {
    return false;
  }

  return isWriteParticipant(input.userId, context);
}

/** Mark-read is write-participant only (observers must not clear unread). */
export async function canMarkConversationRead(input: {
  userId: string;
  conversationId: string;
}): Promise<boolean> {
  return canSendMessage(input);
}

export async function canReadMessageHistorically(input: {
  userId: string;
  conversationId: string;
  messageCreatedAt: string;
}): Promise<boolean> {
  const context = await getConversationContext(input.conversationId);

  if (!context) {
    return false;
  }

  if (isOwnerObserver(input.userId, context)) {
    return true;
  }

  const state = await getParticipantState(input);

  if (!state) {
    return false;
  }

  if (!state.revoked_at) {
    return canReadConversation(input);
  }

  return (
    new Date(input.messageCreatedAt).getTime()
    <= new Date(state.revoked_at).getTime()
  );
}
