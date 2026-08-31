import { Check, X } from "lucide-react";

import { useAppTheme } from "../../../../theme/useAppTheme";
import type { OwnerAgentApplicationActionStatus } from "../hooks/useOwnerAgentApplicationActions";

type AgentApplicationActionsLayout = "card" | "notification";

type AgentApplicationActionsProps = {
  applicationId: string;
  updatingId: string | null;
  layout: AgentApplicationActionsLayout;
  onAction: (
    applicationId: string,
    status: OwnerAgentApplicationActionStatus,
  ) => void;
};

export function AgentApplicationActions({
  applicationId,
  updatingId,
  layout,
  onAction,
}: AgentApplicationActionsProps) {
  const colors = useAppTheme();
  const isUpdating = updatingId === applicationId;
  const isNotification = layout === "notification";

  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        marginTop: 12,
        ...(isNotification ? { marginLeft: 54 } : {}),
      }}
    >
      <button
        type="button"
        onClick={() => {
          onAction(applicationId, "REJECTED");
        }}
        disabled={isUpdating}
        style={{
          flex: 1,
          background: "white",
          border: "1.5px solid #fee2e2",
          borderRadius: isNotification ? 12 : 14,
          padding: isNotification ? "11px 12px" : "13px",
          color: "#ef4444",
          fontSize: isNotification ? 13 : 14,
          fontWeight: 800,
          cursor: isUpdating ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: isNotification ? 6 : 8,
        }}
      >
        <X size={isNotification ? 15 : 16} />
        Rechazar
      </button>
      <button
        type="button"
        onClick={() => {
          onAction(applicationId, "ACCEPTED");
        }}
        disabled={isUpdating}
        style={{
          flex: 1,
          background: colors.primary,
          border: "none",
          borderRadius: isNotification ? 12 : 14,
          padding: isNotification ? "11px 12px" : "13px",
          color: "white",
          fontSize: isNotification ? 13 : 14,
          fontWeight: 800,
          cursor: isUpdating ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: isNotification ? 6 : 8,
          boxShadow: colors.buttonShadow,
        }}
      >
        <Check size={isNotification ? 15 : 16} />
        Aceptar
      </button>
    </div>
  );
}
