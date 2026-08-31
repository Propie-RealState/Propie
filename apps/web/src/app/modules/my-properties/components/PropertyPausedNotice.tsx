import { useState } from "react";
import { subscribePropertyActiveAgain } from "../services/property-status.service";

type PropertyPausedNoticeProps = {
  propertyId: string;
  primaryColor: string;
  canSubscribe: boolean;
};

export function PropertyPausedNotice({
  propertyId,
  primaryColor,
  canSubscribe,
}: PropertyPausedNoticeProps) {
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  return (
    <div
      style={{
        background: "#fff7ed",
        border: "1px solid #fed7aa",
        borderRadius: 16,
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <p style={{ margin: 0, color: "#9a3412", fontWeight: 600 }}>
        Esta propiedad está pausada por el momento.
      </p>
      {canSubscribe && (
        <button
          type="button"
          disabled={isSubscribing || isSubscribed}
          onClick={async () => {
            setIsSubscribing(true);
            try {
              await subscribePropertyActiveAgain(propertyId);
              setIsSubscribed(true);
            } catch (error) {
              console.error("Status subscription failed", error);
            } finally {
              setIsSubscribing(false);
            }
          }}
          style={{
            alignSelf: "flex-start",
            background: primaryColor,
            color: "white",
            border: "none",
            borderRadius: 12,
            padding: "10px 14px",
            fontWeight: 700,
            cursor: isSubscribing || isSubscribed ? "not-allowed" : "pointer",
          }}
        >
          {isSubscribing
            ? "Guardando..."
            : isSubscribed
              ? "Te avisaremos"
              : "Avisame cuando vuelva a estar activa"}
        </button>
      )}
    </div>
  );
}
