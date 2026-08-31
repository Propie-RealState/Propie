import { Briefcase, Star } from "lucide-react";
import React from "react";

export type PropertyOwnerCardInfo = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null | undefined;
  bio: string | null;
  memberSince: string | null;
  totalReviews: number;
  averageRating: number;
  activeProperties: number;
};

type PropertyOwnerCardProps = {
  ownerInfo: PropertyOwnerCardInfo;
  primaryColor: string;
  onViewProfile: () => void;
};

export function PropertyOwnerCard({
  ownerInfo,
  primaryColor,
  onViewProfile,
}: PropertyOwnerCardProps) {
  const fullName =
    [ownerInfo.firstName, ownerInfo.lastName].filter(Boolean).join(" ") ||
    "Propietario";

  const initial = fullName.charAt(0).toUpperCase();

  const hasReviews = ownerInfo.totalReviews > 0;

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
          margin: "0 0 14px",
          fontSize: 15,
          fontWeight: 700,
          color: "#1a1a1a",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        Publicado por
      </h3>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "#f0eeff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {ownerInfo.avatarUrl ? (
            <img
              src={ownerInfo.avatarUrl}
              alt={fullName}
              loading="lazy"
              decoding="async"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: 22, fontWeight: 700, color: primaryColor }}>
              {initial}
            </span>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a", marginBottom: 4 }}>
            {fullName}
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: "#f5f5f7",
              padding: "3px 8px",
              borderRadius: 6,
              fontSize: 11,
              color: "#6e6e73",
              fontWeight: 600,
            }}
          >
            <Briefcase size={10} color={primaryColor} />
            Propietario
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        {hasReviews ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={13}
                  color="#f59e0b"
                  fill={s <= Math.round(ownerInfo.averageRating) ? "#f59e0b" : "none"}
                />
              ))}
            </div>
            <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1a1a" }}>
              {ownerInfo.averageRating.toFixed(1)}
            </span>
            <span style={{ fontSize: 12, color: "#6e6e73" }}>
              ({ownerInfo.totalReviews} {ownerInfo.totalReviews === 1 ? "reseña" : "reseñas"})
            </span>
          </div>
        ) : (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: "#f0f0f5",
              padding: "4px 10px",
              borderRadius: 8,
              fontSize: 12,
              color: "#6e6e73",
              fontWeight: 500,
            }}
          >
            ✨ Nuevo en Propie
          </div>
        )}
      </div>

      {ownerInfo.activeProperties > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 12,
            color: "#3a3a3c",
            marginBottom: 10,
          }}
        >
          <Briefcase size={12} color="#9a9aa0" />
          <span>
            {ownerInfo.activeProperties}{" "}
            {ownerInfo.activeProperties === 1
              ? "propiedad publicada"
              : "propiedades publicadas"}
          </span>
        </div>
      )}

      {ownerInfo.memberSince && (
        <p style={{ margin: "0 0 14px", fontSize: 12, color: "#9a9aa0" }}>
          Miembro desde{" "}
          {new Date(ownerInfo.memberSince).toLocaleDateString("es-AR", {
            month: "long",
            year: "numeric",
          })}
        </p>
      )}

      <button
        type="button"
        onClick={onViewProfile}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          fontSize: 13,
          fontWeight: 600,
          color: primaryColor,
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: 0,
          fontFamily: "'Inter', sans-serif",
        }}
      >
        Ver perfil completo →
      </button>
    </div>
  );
}
