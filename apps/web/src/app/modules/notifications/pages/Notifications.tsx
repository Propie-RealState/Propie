import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell } from "lucide-react";

import { useAppTheme } from "../../../../theme/useAppTheme";
import { emitPushEngagement } from "../../../../lib/push-notifications";
import { AppFooterNav } from "../../../components/navigation/AppFooterNav";
import { pageShellStyle, pageScrollStyle } from "../../../components/layout/layout-styles";
import { NotificationsBell } from "../components/NotificationsBell";
import {
  AGENT_APPLICATIONS_CHANGED_EVENT,
  useOwnerAgentApplicationActions,
} from "../../agent-applications/hooks/useOwnerAgentApplicationActions";
import {
  getOwnerAgentApplications,
  type AgentApplicationStatus,
  type OwnerAgentApplication,
} from "../../agent-applications/services/agent-applications.service";
import { NotificationListItem } from "../components/NotificationListItem";
import { useNotifications } from "../hooks/useNotifications";
import type { NotificationItem } from "../services/notifications.service";

export default function Notifications() {
  const navigate = useNavigate();
  const colors = useAppTheme();
  const {
    items,
    loading,
    loadingMore,
    hasMore,
    markRead,
    markAllRead,
    loadMore,
    getRoute,
    reload,
  } = useNotifications();
  const { updatingId, updateStatus } = useOwnerAgentApplicationActions({
    dispatchChangedOnError: true,
    resolveErrorMessage: (error) =>
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      typeof error.message === "string"
        ? error.message
        : "No pudimos actualizar la solicitud.",
  });
  const [applicationStatuses, setApplicationStatuses] = useState<
    Record<string, AgentApplicationStatus>
  >({});

  useEffect(() => {
    emitPushEngagement();
  }, []);

  useEffect(() => {
    async function loadApplicationStatuses() {
      try {
        const applications = await getOwnerAgentApplications();
        setApplicationStatuses(
          Object.fromEntries(
            applications.map((application: OwnerAgentApplication) => [
              application.id,
              application.status,
            ]),
          ),
        );
      } catch (error) {
        console.error("Error loading agent applications", error);
      }
    }

    void loadApplicationStatuses();

    const refresh = () => {
      void loadApplicationStatuses();
    };

    window.addEventListener(AGENT_APPLICATIONS_CHANGED_EVENT, refresh);

    return () => {
      window.removeEventListener(AGENT_APPLICATIONS_CHANGED_EVENT, refresh);
    };
  }, []);

  async function handleApplicationStatus(
    notification: NotificationItem,
    status: "ACCEPTED" | "REJECTED",
  ) {
    if (!notification.entityId) {
      return;
    }

    await updateStatus(notification.entityId, status, async () => {
      setApplicationStatuses((current) => ({
        ...current,
        [notification.entityId!]: status,
      }));
      if (!notification.read) {
        await markRead(notification.id);
      }
      await reload();
    });
  }

  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <div style={pageShellStyle}>
      <div
        style={{
          background: "white",
          borderBottom: "1px solid #e5e5ea",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <button
          onClick={() => navigate(-1)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: "#1a1a1a",
            fontSize: 15,
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={20} />
          Volver
        </button>

        <h1
          style={{
            margin: 0,
            fontSize: 17,
            fontWeight: 700,
            color: "#1a1a1a",
            fontFamily: "'Sora', sans-serif",
          }}
        >
          Notificaciones
        </h1>

        <NotificationsBell />
      </div>

      <div
        style={{
          ...pageScrollStyle,
          display: "flex",
          justifyContent: "center",
          padding: "22px 20px 40px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 640,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: 20,
              border: "1.5px solid #e5e5ea",
              padding: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 800,
                  color: "#1a1a1a",
                  fontFamily: "'Sora', sans-serif",
                }}
              >
                Centro de notificaciones
              </h2>
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: 13,
                  color: "#6e6e73",
                  lineHeight: 1.5,
                }}
              >
                Propiedades cercanas, favoritos y solicitudes de agente.
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  void markAllRead();
                }}
                style={{
                  border: "none",
                  background: colors.lightBg,
                  color: colors.primary,
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Marcar todas
              </button>
            )}
          </div>

          <section
            style={{
              background: "white",
              borderRadius: 20,
              border: "1.5px solid #e5e5ea",
              overflow: "hidden",
            }}
          >
            {loading ? (
              <div style={{ padding: 22, color: "#6e6e73", fontSize: 14 }}>
                Cargando notificaciones...
              </div>
            ) : items.length === 0 ? (
              <div
                style={{
                  padding: "36px 22px",
                  textAlign: "center",
                  color: "#6e6e73",
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: colors.lightBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 14px",
                  }}
                >
                  <Bell size={24} color={colors.primary} />
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a" }}>
                  Sin novedades por ahora
                </div>
                <div style={{ fontSize: 13, marginTop: 6, lineHeight: 1.5 }}>
                  Te avisamos cuando haya actividad relevante para vos.
                </div>
              </div>
            ) : (
              items.map((notification) => (
                <NotificationListItem
                  key={notification.id}
                  notification={notification}
                  applicationStatus={
                    notification.entityId
                      ? applicationStatuses[notification.entityId]
                      : undefined
                  }
                  updatingId={updatingId}
                  onOpen={(item) => {
                    if (!item.read) {
                      void markRead(item.id);
                    }
                    navigate(getRoute(item));
                  }}
                  onApplicationAction={(item, status) => {
                    void handleApplicationStatus(item, status);
                  }}
                />
              ))
            )}

            {hasMore && !loading && (
              <div style={{ padding: 16, borderTop: "1px solid #f0f0f0" }}>
                <button
                  type="button"
                  onClick={() => {
                    void loadMore();
                  }}
                  disabled={loadingMore}
                  style={{
                    width: "100%",
                    border: "none",
                    background: "#fafafa",
                    borderRadius: 12,
                    padding: "12px 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    color: colors.primary,
                    cursor: loadingMore ? "default" : "pointer",
                  }}
                >
                  {loadingMore ? "Cargando..." : "Cargar más"}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      <AppFooterNav />
    </div>
  );
}
