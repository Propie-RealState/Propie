import { Briefcase, CheckCircle, Heart, MessageCircle } from "lucide-react";
import React from "react";
import { stickyCtaPadding } from "../../../components/layout/layout-styles";

const ctaStyle: React.CSSProperties = {
  padding: stickyCtaPadding,
  paddingLeft: "max(20px, env(safe-area-inset-left))",
  paddingRight: "max(20px, env(safe-area-inset-right))",
};

type PropertyDetailsCtaProps = {
  variant: "client" | "guest" | "agent";
  primaryColor: string;
  gradient: string;
  shadow: string;
  isFavorite?: boolean;
  canContact?: boolean;
  isStartingConversation?: boolean;
  requestSent?: boolean;
  acceptsAgentParticipation?: boolean;
  onFavorite?: () => void;
  onContact?: () => void;
  onLogin?: () => void;
  onApplyAgent?: () => void;
};

export function PropertyDetailsCta({
  variant,
  primaryColor,
  gradient,
  shadow,
  isFavorite = false,
  canContact = true,
  isStartingConversation = false,
  requestSent = false,
  acceptsAgentParticipation = true,
  onFavorite,
  onContact,
  onLogin,
  onApplyAgent,
}: PropertyDetailsCtaProps) {
  if (variant === "agent") {
    if (acceptsAgentParticipation === false) {
      return null;
    }

    return (
      <div className="property-details-cta" style={ctaStyle}>
        <button
          onClick={onApplyAgent}
          disabled={requestSent}
          style={{
            flex: 1,
            background: requestSent ? "#dcfce7" : gradient,
            border: "none",
            borderRadius: 14,
            padding: "16px",
            color: requestSent ? "#166534" : "white",
            fontSize: 16,
            fontWeight: 700,
            cursor: requestSent ? "default" : "pointer",
            boxShadow: requestSent ? "none" : shadow,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          {requestSent ? <CheckCircle size={20} /> : <Briefcase size={20} />}
          {requestSent ? "Solicitud enviada" : "Enviar solicitud"}
        </button>
      </div>
    );
  }

  const goLogin = variant === "guest";

  return (
    <div className="property-details-cta" style={ctaStyle}>
      <button
        type="button"
        onClick={goLogin ? onLogin : onFavorite}
        style={{
          background: "#f0f0f0",
          border: "none",
          borderRadius: 12,
          padding: "14px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Heart
          size={22}
          color={!goLogin && isFavorite ? primaryColor : "#1a1a1a"}
          fill={!goLogin && isFavorite ? primaryColor : "none"}
        />
      </button>
      <button
        type="button"
        onClick={goLogin ? onLogin : onContact}
        disabled={!goLogin && (isStartingConversation || !canContact)}
        style={{
          flex: 1,
          background: goLogin || canContact ? primaryColor : "#e5e5ea",
          border: "none",
          borderRadius: 12,
          padding: "14px",
          color: goLogin || canContact ? "white" : "#9a9aa0",
          fontSize: 16,
          fontWeight: 700,
          cursor:
            !goLogin && (isStartingConversation || !canContact)
              ? "not-allowed"
              : "pointer",
          opacity: isStartingConversation ? 0.7 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <MessageCircle size={20} />
        {goLogin
          ? "Contactar"
          : isStartingConversation
            ? "Abriendo..."
            : canContact
              ? "Contactar"
              : "Chat no disponible"}
      </button>
    </div>
  );
}
