import { ArrowLeft } from "lucide-react";
import React from "react";

type PublicProfileTopBarProps = {
  title: string;
  onBack: () => void;
};

export function PublicProfileTopBar({ title, onBack }: PublicProfileTopBarProps) {
  return (
    <div
      style={{
        flexShrink: 0,
        background: "white",
        borderBottom: "1px solid #e5e5ea",
        padding: "16px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}
    >
      <button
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

      <h1
        style={{
          margin: 0,
          fontSize: 17,
          fontWeight: 700,
          color: "#1a1a1a",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        {title}
      </h1>

      <div style={{ width: 70 }} />
    </div>
  );
}
