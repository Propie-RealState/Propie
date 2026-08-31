import { MapPin } from "lucide-react";
import React from "react";
import type { PropertyCurrency } from "../../properties/types/property-primitives";
import { formatPrice } from "../utils/formatPrice";

function formatOperationType(type: string) {
  if (type === "SALE") return "En venta";
  if (type === "RENT") return "En alquiler";
  return type;
}

type PropertySummaryProps = {
  operationType: string;
  price: number;
  currency: PropertyCurrency;
  locationLabel: string;
  title: string;
  description: string;
  publisherName?: string | null;
  showPublisherName?: boolean;
  primaryColor: string;
};

export function PropertySummary({
  operationType,
  price,
  currency,
  locationLabel,
  title,
  description,
  publisherName,
  showPublisherName = false,
  primaryColor,
}: PropertySummaryProps) {
  return (
    <>
      <div>
        <div
          style={{
            display: "inline-block",
            background: primaryColor,
            color: "white",
            padding: "6px 12px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            textTransform: "uppercase",
            marginBottom: 12,
          }}
        >
          {formatOperationType(operationType)}
        </div>
        <h1 className="property-details-price">
          {formatPrice(price, currency)}
        </h1>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            color: "#6e6e73",
            fontSize: 14,
          }}
        >
          <MapPin size={16} />
          <span>{locationLabel}</span>
        </div>
      </div>

      {showPublisherName && publisherName ? (
        <p style={{ margin: 0, color: "#6e6e73", fontSize: 14 }}>
          Publicada por {publisherName}
        </p>
      ) : null}

      <div>
        <h2
          style={{
            margin: "0 0 12px",
            fontSize: 20,
            fontWeight: 700,
            color: "#1a1a1a",
            fontFamily: "'Sora', sans-serif",
          }}
        >
          {title}
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: 15,
            color: "#1a1a1a",
            lineHeight: 1.6,
          }}
        >
          {description}
        </p>
      </div>
    </>
  );
}
