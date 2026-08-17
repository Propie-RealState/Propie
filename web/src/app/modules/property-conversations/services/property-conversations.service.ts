import { apiFetch } from "../../../../lib/api";
import { trackEvent } from "../../../../lib/analytics";
import { AnalyticsEvents } from "../../../../lib/analytics-events";

import type {
  PropertyConversation,
  PropertyConversationMessage,
} from "../types/property-conversation.types";

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

export async function listPropertyConversations() {
  const response = await apiFetch<ApiResponse<PropertyConversation[]>>(
    "/property-conversations",
  );

  return response.data;
}

export async function listHistoricalPropertyConversations() {
  const response = await apiFetch<ApiResponse<PropertyConversation[]>>(
    "/property-conversations/historical",
  );

  return response.data;
}

export async function startPropertyConversation(propertyId: string) {
  const response = await apiFetch<ApiResponse<PropertyConversation>>(
    "/property-conversations",
    {
      method: "POST",
      body: JSON.stringify({ propertyId }),
    },
  );

  trackEvent(AnalyticsEvents.CONVERSATION_STARTED, {
    conversationType: "client_inquiry",
  });

  return response.data;
}

export async function startInternalPropertyConversation(
  propertyId: string,
  agentId?: string,
) {
  const response = await apiFetch<ApiResponse<PropertyConversation>>(
    "/property-conversations/internal",
    {
      method: "POST",
      body: JSON.stringify({
        propertyId,
        ...(agentId ? { agentId } : {}),
      }),
    },
  );

  trackEvent(AnalyticsEvents.CONVERSATION_STARTED, {
    conversationType: "internal",
  });

  return response.data;
}

export async function getPropertyConversation(conversationId: string) {
  const response = await apiFetch<ApiResponse<PropertyConversation>>(
    `/property-conversations/${conversationId}`,
  );

  return response.data;
}

export async function listPropertyConversationMessages(
  conversationId: string,
  params?: { limit?: number; offset?: number },
) {
  const search = new URLSearchParams();

  if (params?.limit) {
    search.set("limit", String(params.limit));
  }

  if (params?.offset) {
    search.set("offset", String(params.offset));
  }

  const query = search.toString();
  const path = `/property-conversations/${conversationId}/messages${
    query ? `?${query}` : ""
  }`;

  const response = await apiFetch<ApiResponse<PropertyConversationMessage[]>>(
    path,
  );

  return response.data;
}

export async function sendPropertyConversationMessage(
  conversationId: string,
  body: string,
) {
  const response = await apiFetch<ApiResponse<PropertyConversationMessage>>(
    `/property-conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );

  trackEvent(AnalyticsEvents.MESSAGE_SENT);

  return response.data;
}

export async function markPropertyConversationRead(conversationId: string) {
  const response = await apiFetch<ApiResponse<{ conversationId: string }>>(
    `/property-conversations/${conversationId}/read`,
    {
      method: "POST",
      body: JSON.stringify({}),
    },
  );

  return response.data;
}
