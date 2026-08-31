import {
  DollarSign,
  Image as ImageIcon,
  MapPin,
  Home,
  Tag,
  BedDouble,
  Bath,
  Maximize2,
} from "lucide-react";
import React from "react";
import { useAppTheme } from "../../../../theme/useAppTheme";
import { formatPrice } from "../../explore/utils/formatPrice";
import type { PropertyPublishData } from "../types/property-publish.types";

const propertyTypeLabel: Record<string, string> = {
  HOUSE: "Casa",
  APARTMENT: "Departamento",
  LAND: "Terreno",
  COMMERCIAL: "Local comercial",
  OFFICE: "Oficina",
};

const listingTypeLabel: Record<string, string> = {
  SALE: "Venta",
  RENT: "Alquiler",
  TEMPORARY: "Temporario",
};

type PublishReviewSummaryProps = {
  data: PropertyPublishData;
};

export function PublishReviewSummary({ data }: PublishReviewSummaryProps) {
  const theme = useAppTheme();

  const previewPrice = data.price
    ? formatPrice(data.price, data.currency ?? "USD")
    : "Sin precio";

  const previewAddress = data.address || data.city || "Sin ubicación";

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
        Vista previa
      </h3>
      <div
        style={{
          background: "white",
          borderRadius: 16,
          padding: "18px",
          boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {data.title && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <ImageIcon size={20} color={theme.primary} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
                  {data.title}
                </div>
                <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
                  Título
                </div>
              </div>
            </div>
            <div style={{ height: 1, background: "#f0f0f0" }} />
          </>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <DollarSign size={20} color="#16a34a" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
              {previewPrice}
            </div>
            <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
              Precio
            </div>
          </div>
        </div>

        <div style={{ height: 1, background: "#f0f0f0" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <MapPin size={20} color="#ca8a04" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
              {previewAddress}
            </div>
            <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
              Ubicación
            </div>
          </div>
        </div>

        <div style={{ height: 1, background: "#f0f0f0" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Home size={20} color={theme.primary} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
              {data.propertyType
                ? (propertyTypeLabel[data.propertyType] ?? data.propertyType)
                : "—"}
            </div>
            <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
              Tipo de propiedad
            </div>
          </div>
        </div>

        <div style={{ height: 1, background: "#f0f0f0" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Tag size={20} color="#be185d" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
              {data.listingType
                ? (listingTypeLabel[data.listingType] ?? data.listingType)
                : "—"}
            </div>
            <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
              Operación
            </div>
          </div>
        </div>

        {data.bedrooms || data.bathrooms || data.areaM2 ? (
          <>
            <div style={{ height: 1, background: "#f0f0f0" }} />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  background: "#f8f8fb",
                  borderRadius: 12,
                  padding: "12px 8px",
                }}
              >
                <BedDouble size={18} color={theme.primary} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a" }}>
                  {data.bedrooms ?? "—"}
                </div>
                <div style={{ fontSize: 11, color: "#6e6e73" }}>Hab.</div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  background: "#f8f8fb",
                  borderRadius: 12,
                  padding: "12px 8px",
                }}
              >
                <Bath size={18} color={theme.primary} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a" }}>
                  {data.bathrooms ?? "—"}
                </div>
                <div style={{ fontSize: 11, color: "#6e6e73" }}>Baños</div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  background: "#f8f8fb",
                  borderRadius: 12,
                  padding: "12px 8px",
                }}
              >
                <Maximize2 size={18} color={theme.primary} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a" }}>
                  {data.areaM2 ?? "—"}
                </div>
                <div style={{ fontSize: 11, color: "#6e6e73" }}>m²</div>
              </div>
            </div>
          </>
        ) : null}

        {data.description && (
          <>
            <div style={{ height: 1, background: "#f0f0f0" }} />
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#1a1a1a",
                  marginBottom: 6,
                }}
              >
                Descripción
              </div>
              <div style={{ fontSize: 13, color: "#6e6e73", lineHeight: 1.6 }}>
                {data.description.length > 120
                  ? `${data.description.slice(0, 120)}...`
                  : data.description}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
