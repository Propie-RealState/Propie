import React from "react";
import { useAppTheme } from "../../../../theme/useAppTheme";
import type { WizardOperationType } from "../types/property-publish.types";

type OperationType = WizardOperationType | null;

const operationCards = [
  {
    id: "venta" as WizardOperationType,
    label: "Venta",
    emoji: "💰",
    desc: "Vendé tu propiedad",
  },
  {
    id: "alquiler" as WizardOperationType,
    label: "Alquiler",
    emoji: "🏘️",
    desc: "Alquilá largo plazo",
  },
  {
    id: "temporario" as WizardOperationType,
    label: "Temporario",
    emoji: "🌴",
    desc: "Alquiler temporario",
  },
];

type PublishOperationTypePickerProps = {
  value: OperationType;
  onChange: (next: WizardOperationType) => void;
};

export function PublishOperationTypePicker({
  value,
  onChange,
}: PublishOperationTypePickerProps) {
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
        Tipo de operación
      </h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {operationCards.map((card) => (
          <button
            key={card.id}
            onClick={() => onChange(card.id)}
            style={{
              width: "100%",
              background: "white",
              border:
                value === card.id
                  ? `2px solid ${theme.primary}`
                  : "2px solid transparent",
              borderRadius: 16,
              padding: "18px 18px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 14,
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
                width: 50,
                height: 50,
                borderRadius: 14,
                background:
                  value === card.id
                    ? "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)"
                    : "#f8f8f8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                flexShrink: 0,
              }}
            >
              {card.emoji}
            </div>
            <div style={{ flex: 1, textAlign: "left" }}>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#1a1a1a",
                  fontFamily: "'Sora', sans-serif",
                }}
              >
                {card.label}
              </div>
              <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
                {card.desc}
              </div>
            </div>
            {value === card.id && (
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: theme.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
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
