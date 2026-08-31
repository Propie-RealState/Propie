import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import React, { type ReactNode } from "react";

import { PropieLogo } from "./PropieLogo";

type Props = {
  logoSize?: number;
  onBack?: () => void;
  /** Optional slot (e.g. register step progress). App chrome does not own feature UI. */
  progress?: ReactNode;
};

export function AuthHeroHeader({
  logoSize = 72,
  onBack,
  progress = null,
}: Props) {
  const navigate = useNavigate();

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          paddingTop: "max(12px, env(safe-area-inset-top))",
          paddingLeft: 20,
          paddingRight: 20,
          margin: "0 auto",
        }}
      >
        <button
          type="button"
          onClick={onBack ?? (() => navigate(-1))}
          aria-label="Volver"
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "1px solid rgba(255,255,255,0.28)",
            background: "rgba(255,255,255,0.18)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            padding: 0,
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={20} color="white" strokeWidth={2.25} />
        </button>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          width: "100%",
          maxWidth: 420,
          margin: "0 auto",
          paddingTop: 6,
          paddingBottom: 10,
          paddingLeft: 20,
          paddingRight: 20,
        }}
      >
        <PropieLogo size={logoSize} />
      </div>

      {progress}
    </div>
  );
}
