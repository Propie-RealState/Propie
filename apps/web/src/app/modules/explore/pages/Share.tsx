import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Check } from "lucide-react";
import React from "react";
import { pageScrollStyle, pageShellStyle } from "../../../components/layout/layout-styles";
import { getPropertyById } from "../services/property-details.service";
import { formatPrice } from "../utils/formatPrice";
import { ShareButtons } from "../components/ShareButtons";


type MappedProperty = Awaited<ReturnType<typeof getPropertyById>>;

function formatPropertyAddress(property: MappedProperty) {
  return [
    property.location.address,
    property.location.neighborhood,
    property.location.city,
    property.location.province,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function Share() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<MappedProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [customMessage, setCustomMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) {
      setProperty(null);
      setLoading(false);
      return;
    }

    const propertyId = id;
    let cancelled = false;

    async function loadProperty() {
      setLoading(true);
      try {
        const data = await getPropertyById(propertyId);
        if (!cancelled) {
          setProperty(data);
        }
      } catch (error) {
        console.error("Error loading property for share:", error);
        if (!cancelled) {
          setProperty(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProperty();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    setCustomMessage("");
    setCopied(false);
  }, [id]);

  const propertyUrl = `${window.location.origin}/propiedad/${id ?? ""}`;
  const formattedPrice = property
    ? formatPrice(property.price, property.currency)
    : "";
  const address = property ? formatPropertyAddress(property) : "";
  const baseMessage = property
    ? `${property.title} - ${formattedPrice}\n${address}`
    : "";


  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(propertyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Error al copiar:", err);
    }
  };

  if (loading) {
    return (
      <div style={pageShellStyle}>
        <div style={{ padding: 24, textAlign: "center", color: "#6e6e73" }}>
          Cargando...
        </div>
      </div>
    );
  }

  if (!property || !id) {
    return (
      <div style={pageShellStyle}>
        <div style={{ padding: 24, textAlign: "center", color: "#6e6e73" }}>
          Propiedad no encontrada
        </div>
      </div>
    );
  }

  return (
    <div style={pageShellStyle}>
      {/* Header */}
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
          onClick={() => navigate(-1)}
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
          Compartir
        </h1>

        {/* Spacer */}
        <div style={{ width: 70 }} />
      </div>

      {/* Content */}
      <div
        style={{
          ...pageScrollStyle,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "24px 20px 40px",
        }}
      >
        <div style={{ width: "100%", maxWidth: 640, display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Property Preview Card */}
          <div
            data-testid="share-property-preview"
            style={{
              background: "white",
              borderRadius: 16,
              padding: "16px",
              border: "1.5px solid #e5e5ea",
              display: "flex",
              gap: 16,
            }}
          >
            {property.coverImage ? (
              <img
                src={property.coverImage}
                alt={property.title}
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 12,
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 12,
                  background: "#f5f5f7",
                  flexShrink: 0,
                }}
              />
            )}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#1a1a1a",
                  marginBottom: 6,
                  fontFamily: "'Sora', sans-serif",
                }}
              >
                {formattedPrice}
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#1a1a1a",
                  marginBottom: 4,
                }}
              >
                {property.title}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "#6e6e73",
                  lineHeight: 1.4,
                }}
              >
                {address}
              </div>
            </div>
          </div>

          <ShareButtons
            propertyUrl={propertyUrl}
            propertyTitle={property.title}
            baseMessage={baseMessage}
            customMessage={customMessage}
          />

          {/* Custom Message */}
          <div
            style={{
              background: "white",
              borderRadius: 16,
              padding: "20px",
              border: "1.5px solid #e5e5ea",
            }}
          >
            <h2
              style={{
                margin: "0 0 12px",
                fontSize: 16,
                fontWeight: 700,
                color: "#1a1a1a",
                fontFamily: "'Sora', sans-serif",
              }}
            >
              Agregar mensaje
            </h2>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: 13,
                color: "#6e6e73",
                lineHeight: 1.5,
              }}
            >
              Personaliza el mensaje que se enviará junto con el enlace de la propiedad
            </p>
            <textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Ej: Mirá esta propiedad que encontré, creo que te puede interesar..."
              rows={4}
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: 14,
                border: "1.5px solid #e5e5ea",
                fontSize: 15,
                color: "#1a1a1a",
                outline: "none",
                resize: "none",
                fontFamily: "'Inter', sans-serif",
                lineHeight: 1.6,
                boxSizing: "border-box",
              }}
              onFocus={(e) => {
                (e.target as HTMLTextAreaElement).style.borderColor = "#C52E3E";
                (e.target as HTMLTextAreaElement).style.boxShadow = "0 0 0 3px rgba(197,46,62,0.08)";
              }}
              onBlur={(e) => {
                (e.target as HTMLTextAreaElement).style.borderColor = "#e5e5ea";
                (e.target as HTMLTextAreaElement).style.boxShadow = "none";
              }}
            />
            <div
              style={{
                fontSize: 12,
                color: "#9a9aa0",
                marginTop: 8,
                textAlign: "right",
              }}
            >
              {customMessage.length} caracteres
            </div>
          </div>

          {/* Copy Link */}
          <div
            style={{
              background: "white",
              borderRadius: 16,
              padding: "20px",
              border: "1.5px solid #e5e5ea",
            }}
          >
            <h2
              style={{
                margin: "0 0 16px",
                fontSize: 16,
                fontWeight: 700,
                color: "#1a1a1a",
                fontFamily: "'Sora', sans-serif",
              }}
            >
              Copiar enlace
            </h2>
            <div
              data-testid="share-property-url"
              style={{
                background: "#f5f5f7",
                borderRadius: 12,
                padding: "12px 16px",
                marginBottom: 12,
                wordBreak: "break-all",
                fontSize: 14,
                color: "#6e6e73",
                lineHeight: 1.5,
              }}
            >
              {propertyUrl}
            </div>
            <button
              onClick={handleCopyLink}
              style={{
                width: "100%",
                background: copied ? "#34C759" : "#1a1a1a",
                border: "none",
                borderRadius: 14,
                padding: "14px",
                color: "white",
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                transition: "all 0.2s ease",
              }}
            >
              {copied ? (
                <>
                  <Check size={20} />
                  ¡Copiado!
                </>
              ) : (
                <>
                  <Copy size={20} />
                  Copiar enlace
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
