import { CheckCircle, Clock, Eye, MessageCircle, Users } from "lucide-react";
import React from "react";
import {
  getPropertyStatusLabel,
  getPropertyStatusStyle,
} from "../utils/property-status-display";

type PropertyPublicationStatusCardProps = {
  status: string;
  views: number;
  conversationCount: number;
  primaryColor: string;
};

export function PropertyPublicationStatusCard({
  status,
  views,
  conversationCount,
  primaryColor,
}: PropertyPublicationStatusCardProps) {
  const publicationStatusStyle = getPropertyStatusStyle(status);
  const PublicationStatusIcon = status === "PAUSED" ? Clock : CheckCircle;

  return (
    <div
      style={{
        background: "white",
        borderRadius: 16,
        padding: "20px",
        border: "1.5px solid #e5e5ea",
      }}
    >
      <h3
        style={{
          margin: "0 0 16px",
          fontSize: 16,
          fontWeight: 700,
          color: "#1a1a1a",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        Estado de publicación
      </h3>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: publicationStatusStyle?.bg ?? "#f3f4f6",
          color: publicationStatusStyle?.text ?? "#6b7280",
          padding: "8px 14px",
          borderRadius: 10,
          fontSize: 14,
          fontWeight: 600,
          marginBottom: 16,
        }}
      >
        <PublicationStatusIcon size={16} />
        {getPropertyStatusLabel(status)}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 12,
          marginTop: 16,
        }}
      >
        <div
          style={{
            textAlign: "center",
            padding: "12px",
            background: "#f5f5f7",
            borderRadius: 12,
          }}
        >
          <Eye size={20} color={primaryColor} style={{ margin: "0 auto 6px" }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
            {views}
          </div>
          <div style={{ fontSize: 11, color: "#6e6e73" }}>Vistas</div>
        </div>
        <div
          style={{
            textAlign: "center",
            padding: "12px",
            background: "#f5f5f7",
            borderRadius: 12,
          }}
        >
          <Users size={20} color={primaryColor} style={{ margin: "0 auto 6px" }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>0</div>
          <div style={{ fontSize: 11, color: "#6e6e73" }}>Solicitudes</div>
        </div>
        <div
          style={{
            textAlign: "center",
            padding: "12px",
            background: "#f5f5f7",
            borderRadius: 12,
          }}
        >
          <MessageCircle
            size={20}
            color={primaryColor}
            style={{ margin: "0 auto 6px" }}
          />
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
            {conversationCount}
          </div>
          <div style={{ fontSize: 11, color: "#6e6e73" }}>Chats</div>
        </div>
      </div>
    </div>
  );
}
