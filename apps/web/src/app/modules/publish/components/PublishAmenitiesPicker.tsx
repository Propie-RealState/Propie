import React from "react";
import { useAppTheme } from "../../../../theme/useAppTheme";

export type AmenityType =
  | "pileta"
  | "patio"
  | "balcon"
  | "mascotas"
  | "seguridad";

const amenitiesList: { id: AmenityType; label: string; emoji: string }[] = [
  { id: "pileta", label: "Pileta", emoji: "🏊" },
  { id: "patio", label: "Patio", emoji: "🌿" },
  { id: "balcon", label: "Balcón", emoji: "🪟" },
  { id: "mascotas", label: "Mascotas", emoji: "🐕" },
  { id: "seguridad", label: "Seguridad", emoji: "🔒" },
];

type PublishAmenitiesPickerProps = {
  selected: AmenityType[];
  onToggle: (amenity: AmenityType) => void;
};

export function PublishAmenitiesPicker({
  selected,
  onToggle,
}: PublishAmenitiesPickerProps) {
  const theme = useAppTheme();

  return (
    <div>
      <h3
        style={{
          margin: "0 0 12px",
          fontSize: 16,
          fontWeight: 700,
          color: "#1a1a1a",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        Amenities
      </h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {amenitiesList.map((amenity) => {
          const isSelected = selected.includes(amenity.id);

          return (
            <button
              key={amenity.id}
              onClick={() => onToggle(amenity.id)}
              style={{
                background: isSelected ? theme.primary : "white",
                border: isSelected
                  ? `2px solid ${theme.primary}`
                  : "2px solid #e5e5ea",
                borderRadius: 12,
                padding: "10px 16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                transition: "all 0.15s ease",
                boxShadow: isSelected
                  ? "0 4px 12px rgba(197,46,62,0.2)"
                  : "0 1px 4px rgba(0,0,0,0.04)",
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = theme.primary;
                  e.currentTarget.style.boxShadow =
                    "0 4px 12px rgba(197,46,62,0.1)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = "#e5e5ea";
                  e.currentTarget.style.boxShadow =
                    "0 1px 4px rgba(0,0,0,0.04)";
                }
              }}
            >
              <span style={{ fontSize: 18 }}>{amenity.emoji}</span>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: isSelected ? "white" : "#1a1a1a",
                }}
              >
                {amenity.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
