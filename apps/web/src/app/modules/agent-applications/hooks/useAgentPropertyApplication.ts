import { useEffect, useState } from "react";
import {
  getMyAgentApplicationByProperty,
  sendAgentApplication,
  type AgentApplicationStatus,
} from "../services/agent-applications.service";
import { AGENT_APPLICATIONS_CHANGED_EVENT } from "./useOwnerAgentApplicationActions";
import { showToast } from "../../../../lib/toast";

export function useAgentPropertyApplication(
  propertyId: string | undefined,
  enabled: boolean,
) {
  const [status, setStatus] = useState<AgentApplicationStatus | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    async function loadStatus() {
      if (!propertyId || !enabled) {
        setStatus(null);
        return;
      }

      try {
        const application = await getMyAgentApplicationByProperty(propertyId);
        setStatus(application?.status ?? null);
      } catch (error) {
        console.error("Error loading agent application status:", error);
        setStatus(null);
      }
    }

    void loadStatus();
  }, [propertyId, enabled]);

  const sendRequest = async () => {
    if (!propertyId || !message.trim()) {
      return;
    }

    try {
      setIsSending(true);
      await sendAgentApplication({
        propertyId,
        message,
      });
      setStatus("PENDING");
      setIsModalOpen(false);
      setMessage("");
      window.dispatchEvent(new Event(AGENT_APPLICATIONS_CHANGED_EVENT));
    } catch (error) {
      console.error("Error enviando solicitud:", error);
      showToast("No pudimos enviar la solicitud. Intentá nuevamente.");
    } finally {
      setIsSending(false);
    }
  };

  return {
    status,
    isModalOpen,
    message,
    isSending,
    openModal: () => setIsModalOpen(true),
    closeModal: () => setIsModalOpen(false),
    setMessage,
    sendRequest,
  };
}
