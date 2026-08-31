import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  listPropertyConversations,
  startInternalPropertyConversation,
  startPropertyConversation,
} from "../services/property-conversations.service";
import { showToast } from "../../../../lib/toast";

export function usePropertyDetailsConversations(
  propertyId: string | undefined,
  canManageProperty: boolean,
) {
  const navigate = useNavigate();
  const [conversationCount, setConversationCount] = useState(0);
  const [isStartingConversation, setIsStartingConversation] = useState(false);
  const [isOpeningInternalChat, setIsOpeningInternalChat] = useState(false);

  useEffect(() => {
    async function loadCount() {
      if (!propertyId || !canManageProperty) {
        setConversationCount(0);
        return;
      }

      try {
        const conversations = await listPropertyConversations();
        setConversationCount(
          conversations.filter(
            (conversation) => conversation.propertyId === propertyId,
          ).length,
        );
      } catch (error) {
        console.error("Error loading property conversation count:", error);
        setConversationCount(0);
      }
    }

    void loadCount();
  }, [propertyId, canManageProperty]);

  const openClientConversation = async (canContact: boolean) => {
    if (!propertyId) {
      return;
    }

    if (!canContact) {
      showToast("El chat no está disponible para esta propiedad.");
      return;
    }

    try {
      setIsStartingConversation(true);
      const conversation = await startPropertyConversation(propertyId);
      navigate(`/mensajes/${conversation.id}`);
    } catch (error) {
      console.error("Error starting property conversation:", error);
      showToast(
        "No pudimos iniciar la conversación. Verificá que la propiedad esté publicada.",
      );
    } finally {
      setIsStartingConversation(false);
    }
  };

  const openInternalConversation = async (agentId?: string) => {
    if (!propertyId || isOpeningInternalChat) {
      return;
    }

    try {
      setIsOpeningInternalChat(true);
      const conversation = await startInternalPropertyConversation(
        propertyId,
        agentId,
      );
      navigate(`/mensajes/${conversation.id}`);
    } catch (error) {
      console.error("Error opening internal conversation:", error);
      showToast("No pudimos abrir el chat. Intentá nuevamente.");
    } finally {
      setIsOpeningInternalChat(false);
    }
  };

  return {
    conversationCount,
    isStartingConversation,
    isOpeningInternalChat,
    openClientConversation,
    openInternalConversation,
  };
}
