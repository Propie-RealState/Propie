import { useState } from "react";

import { showToast } from "../../../../lib/toast";
import { updateOwnerAgentApplicationStatus } from "../services/agent-applications.service";

export const AGENT_APPLICATIONS_CHANGED_EVENT = "agent-applications:changed";

const DEFAULT_STATUS_ERROR = "No pudimos actualizar la solicitud.";

export type OwnerAgentApplicationActionStatus = "ACCEPTED" | "REJECTED";

type UseOwnerAgentApplicationActionsOptions = {
  resolveErrorMessage?: (error: unknown) => string;
  dispatchChangedOnError?: boolean;
};

function defaultErrorMessage(): string {
  return DEFAULT_STATUS_ERROR;
}

export function useOwnerAgentApplicationActions(
  options: UseOwnerAgentApplicationActionsOptions = {},
) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function updateStatus(
    applicationId: string,
    status: OwnerAgentApplicationActionStatus,
    onSuccess?: () => void | Promise<void>,
  ) {
    try {
      setUpdatingId(applicationId);
      await updateOwnerAgentApplicationStatus(applicationId, status);
      await onSuccess?.();
      window.dispatchEvent(new Event(AGENT_APPLICATIONS_CHANGED_EVENT));
    } catch (error) {
      console.error("Error updating application", error);
      showToast(
        options.resolveErrorMessage?.(error) ?? defaultErrorMessage(),
      );
      if (options.dispatchChangedOnError) {
        window.dispatchEvent(new Event(AGENT_APPLICATIONS_CHANGED_EVENT));
      }
    } finally {
      setUpdatingId(null);
    }
  }

  return {
    updatingId,
    updateStatus,
  };
}
