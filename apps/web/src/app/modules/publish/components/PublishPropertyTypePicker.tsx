import React from "react";
import { useAppTheme } from "../../../../theme/useAppTheme";
import type { PropertyType } from "../../properties/types/property-primitives";

const propertyCards = [
  {
    id: "HOUSE" as PropertyType,
    label: "Casa",
    emoji: "🏠",
  },
  {
    id: "APARTMENT" as PropertyType,
    label: "Departamento",
    emoji: "🏢",
  },
  {
    id: "LAND" as PropertyType,
    label: "Terreno",
    emoji: "🌳",
  },
  {
    id: "COMMERCIAL" as PropertyType,
    label: "Local",
    emoji: "🏪",
  },
  {
    id: "OFFICE" as PropertyType,
    label: "Oficina",
    emoji: "💼",
  },
];

type PublishPropertyTypePickerProps = {
  value: PropertyType | null;
  onChange: (next: PropertyType) => void;
};

export function PublishPropertyTypePicker({
  value,
  onChange,
}: PublishPropertyTypePickerProps) {
  const theme = useAppTheme();

  return (
    <div>
      <h3
        style={{
          margin: "0 0 14px",
          fontSize: 16,
          fontWeight: 700,
          color: "#1a1a1a",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        Tipo de propiedad
      </h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 10,
        }}
      >
        {propertyCards.map((card) => (
          <button
            key={card.id}
            onClick={() => onChange(card.id)}
            style={{
              background: "white",
              border:
                value === card.id
                  ? `2px solid ${theme.primary}`
                  : "2px solid transparent",
              borderRadius: 16,
              padding: "20px 16px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              transition: "all 0.15s ease",
              boxShadow:
                value === card.id
                  ? "0 4px 16px rgba(197,46,62,0.15)"
                  : "0 1px 6px rgba(0,0,0,0.06)",
            }}
            onMouseEnter={(e) => {
              if (value !== card.id) {
                (e.currentTarget as HTMLButtonElement).style.borderColor =
                  "#e5e5ea";
                (e.currentTarget as HTMLButtonElement).style.boxShadow =
                  "0 4px 12px rgba(0,0,0,0.08)";
              }
            }}
            onMouseLeave={(e) => {
              if (value !== card.id) {
                (e.currentTarget as HTMLButtonElement).style.borderColor =
                  "transparent";
                (e.currentTarget as HTMLButtonElement).style.boxShadow =
                  "0 1px 6px rgba(0,0,0,0.06)";
              }
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background:
                  value === card.id
                    ? "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)"
                    : "#f8f8f8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
              }}
            >
              {card.emoji}
            </div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: "#1a1a1a",
                textAlign: "center",
              }}
            >
              {card.label}
            </div>
            {value === card.id && (
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: theme.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: -4,
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "white",
                  }}
                />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
