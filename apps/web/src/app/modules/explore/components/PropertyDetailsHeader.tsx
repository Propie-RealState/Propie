import { ArrowLeft, BarChart3, Edit, Share2 } from "lucide-react";
import React from "react";
import { NotificationsBell } from "../../notifications/components/NotificationsBell";
import { pageHeaderStyle } from "../../../components/layout/layout-styles";

type PropertyDetailsHeaderProps = {
  isLoggedIn: boolean;
  canManageProperty: boolean;
  primaryColor: string;
  onBack: () => void;
  onLogin: () => void;
  onShare: () => void;
  onEdit: () => void;
};

export function PropertyDetailsHeader({
  isLoggedIn,
  canManageProperty,
  primaryColor,
  onBack,
  onLogin,
  onShare,
  onEdit,
}: PropertyDetailsHeaderProps) {
  return (
    <div
      className="property-details-header"
      style={{
        ...pageHeaderStyle,
        width: "100%",
        alignSelf: "stretch",
      }}
    >
      <button
        className="property-details-header__back"
        onClick={onBack}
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

      <div className="property-details-header__actions">
        {isLoggedIn && <NotificationsBell />}
        {!isLoggedIn && (
          <button
            className="property-details-header__icon-btn"
            onClick={onLogin}
            style={{
              background: primaryColor,
              border: "none",
              borderRadius: 10,
              padding: "8px 16px",
              color: "white",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Ingresá
          </button>
        )}
        <button
          className="property-details-header__icon-btn"
          aria-label="Compartir"
          onClick={onShare}
          style={{
            background: "#f0f0f0",
            border: "none",
            borderRadius: 10,
            padding: "8px 12px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Share2 size={18} color="#1a1a1a" />
        </button>
        {canManageProperty && (
          <>
            <button
              className="property-details-header__icon-btn"
              style={{
                background: "#f0f0f0",
                border: "none",
                borderRadius: 10,
                padding: "8px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <BarChart3 size={18} color="#1a1a1a" />
            </button>
            <button
              className="property-details-header__icon-btn"
              onClick={onEdit}
              style={{
                background: "#f0f0f0",
                border: "none",
                borderRadius: 10,
                padding: "8px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Edit size={18} color="#1a1a1a" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
