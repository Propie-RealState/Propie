import { Clock } from "lucide-react";

import { useAppTheme } from "../../../../theme/useAppTheme";
import { AgentApplicationActions } from "../../agent-applications/components/AgentApplicationActions";
import type { OwnerAgentApplicationActionStatus } from "../../agent-applications/hooks/useOwnerAgentApplicationActions";
import type { AgentApplicationStatus } from "../../agent-applications/services/agent-applications.service";
import type { NotificationItem } from "../services/notifications.service";
import { NotificationIcon } from "./NotificationIcon";

function isAgentApplicationRequest(notification: NotificationItem) {
  return (
    notification.type === "AGENT_APPLICATION_RECEIVED" &&
    Boolean(notification.entityId)
  );
}

function getApplicationStatusLabel(status: AgentApplicationStatus) {
  switch (status) {
    case "ACCEPTED":
      return "Aceptada";
    case "REJECTED":
      return "Rechazada";
    case "CANCELLED":
      return "Cancelada";
    default:
      return "Pendiente";
  }
}

type NotificationListItemProps = {
  notification: NotificationItem;
  applicationStatus?: AgentApplicationStatus;
  updatingId: string | null;
  onOpen: (notification: NotificationItem) => void;
  onApplicationAction: (
    notification: NotificationItem,
    status: OwnerAgentApplicationActionStatus,
  ) => void;
};

export function NotificationListItem({
  notification,
  applicationStatus,
  updatingId,
  onOpen,
  onApplicationAction,
}: NotificationListItemProps) {
  const colors = useAppTheme();
  const applicationId = notification.entityId;
  const isPendingApplication =
    isAgentApplicationRequest(notification) && applicationStatus === "PENDING";
  const isResolvedApplication =
    isAgentApplicationRequest(notification) &&
    applicationStatus !== undefined &&
    applicationStatus !== "PENDING";

  return (
    <div
      style={{
        width: "100%",
        borderTop: "1px solid #f0f0f0",
        background: notification.read ? "white" : "#faf9ff",
        padding: "16px 18px",
      }}
    >
      <button
        type="button"
        onClick={() => {
          onOpen(notification);
        }}
        style={{
          width: "100%",
          border: "none",
          background: "transparent",
          padding: 0,
          cursor: "pointer",
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          textAlign: "left",
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: colors.lightBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <NotificationIcon type={notification.type} color={colors.primary} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 4,
            }}
          >
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: "#1a1a1a",
              }}
            >
              {notification.title}
            </div>
            {!notification.read && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: colors.primary,
                  flexShrink: 0,
                }}
              />
            )}
          </div>
          <div
            style={{
              fontSize: 13,
              color: "#6e6e73",
              lineHeight: 1.45,
            }}
          >
            {notification.body}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              color: "#9a9aa0",
              fontSize: 12,
              marginTop: 8,
            }}
          >
            <Clock size={13} />
            {new Date(notification.createdAt).toLocaleString("es-AR", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </button>

      {isPendingApplication && applicationId && (
        <AgentApplicationActions
          applicationId={applicationId}
          updatingId={updatingId}
          layout="notification"
          onAction={(_id, status) => {
            onApplicationAction(notification, status);
          }}
        />
      )}

      {isResolvedApplication && applicationStatus && (
        <div
          style={{
            marginTop: 12,
            marginLeft: 54,
            fontSize: 12,
            fontWeight: 700,
            color: applicationStatus === "ACCEPTED" ? "#166534" : "#6e6e73",
          }}
        >
          Solicitud {getApplicationStatusLabel(applicationStatus).toLowerCase()}
        </div>
      )}
    </div>
  );
}
