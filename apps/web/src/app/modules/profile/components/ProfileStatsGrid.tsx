import { Briefcase, Eye, Home, MessageCircle, Star } from "lucide-react";

import { useAppTheme } from "../../../../theme/useAppTheme";

type ProfileStatsGridProps = {
  isAgent: boolean;
  totalWorkedProperties: number;
  completedProperties: number;
  averageRating: number;
  ownerActiveListings: number;
  ownerTotalViews: number;
  ownerTotalChats: number;
};

export function ProfileStatsGrid({
  isAgent,
  totalWorkedProperties,
  completedProperties,
  averageRating,
  ownerActiveListings,
  ownerTotalViews,
  ownerTotalChats,
}: ProfileStatsGridProps) {
  const colors = useAppTheme();

  return (
    <div
      style={{
        background: "white",
        borderRadius: 20,
        padding: "24px",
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
        Estadísticas
      </h3>

      {isAgent ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <Home
              size={22}
              color={colors.primary}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {totalWorkedProperties}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Trabajadas
            </div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <Briefcase
              size={22}
              color={colors.primary}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {completedProperties}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Cerradas
            </div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <Star
              size={22}
              color="#f59e0b"
              fill={averageRating > 0 ? "#f59e0b" : "none"}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {averageRating > 0 ? averageRating.toFixed(1) : "—"}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Reputación
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <Home
              size={22}
              color={colors.primary}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {ownerActiveListings}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Propiedades
            </div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <Eye
              size={22}
              color={colors.primary}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {ownerTotalViews}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Vistas
            </div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px 12px",
              background: "#f5f5f7",
              borderRadius: 14,
            }}
          >
            <MessageCircle
              size={22}
              color={colors.primary}
              style={{ margin: "0 auto 8px" }}
            />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
              {ownerTotalChats}
            </div>
            <div style={{ fontSize: 11, color: "#6e6e73", marginTop: 4 }}>
              Chats
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
