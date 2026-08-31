import { Bath, Bed, Maximize } from "lucide-react";
import React from "react";

type PropertyQuickFactsProps = {
  bedrooms: number;
  bathrooms: number;
  areaM2: number;
  primaryColor: string;
};

export function PropertyQuickFacts({
  bedrooms,
  bathrooms,
  areaM2,
  primaryColor,
}: PropertyQuickFactsProps) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: 16,
        padding: "20px",
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 16,
      }}
    >
      <div style={{ textAlign: "center" }}>
        <Bed size={24} color={primaryColor} style={{ margin: "0 auto 8px" }} />
        <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
          {bedrooms}
        </div>
        <div style={{ fontSize: 12, color: "#6e6e73" }}>Ambientes</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <Bath size={24} color={primaryColor} style={{ margin: "0 auto 8px" }} />
        <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
          {bathrooms}
        </div>
        <div style={{ fontSize: 12, color: "#6e6e73" }}>Baños</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <Maximize size={24} color={primaryColor} style={{ margin: "0 auto 8px" }} />
        <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
          {areaM2}
        </div>
        <div style={{ fontSize: 12, color: "#6e6e73" }}>m²</div>
      </div>
    </div>
  );
}
