import {
  canReadConversation,
  canSendMessage,
} from "../repositories/can-access-conversation.repository";
import { getParticipantState } from "../repositories/participant-states.repository";
import { findConversationDetailByIdRepository } from "../repositories/property-conversations.repository";
import { mapConversationDetailRow } from "../utils/map-conversation";
import { canAdminRead } from "@/utils/authorization";

export async function getConversationService(input: {
  userId: string;
  userRole: string;
  conversationId: string;
}) {
  const conversation = await findConversationDetailByIdRepository(
    input.conversationId,
  );

  if (!conversation) {
    throw new Error("CONVERSATION_NOT_FOUND");
  }

  if (canAdminRead(input.userRole)) {
    return mapConversationDetailRow(conversation, input.userId, {
      readOnly: true,
    });
  }

  const canRead = await canReadConversation({
    userId: input.userId,
    conversationId: input.conversationId,
  });

  if (canRead) {
    const canSend = await canSendMessage({
      userId: input.userId,
      conversationId: input.conversationId,
    });

    return mapConversationDetailRow(conversation, input.userId, {
      readOnly: !canSend,
    });
  }

  const state = await getParticipantState({
    userId: input.userId,
    conversationId: input.conversationId,
  });

  if (state?.revoked_at) {
    return mapConversationDetailRow(conversation, input.userId, {
      readOnly: true,
    });
  }

  throw new Error("FORBIDDEN");
}
