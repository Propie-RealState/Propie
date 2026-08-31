import { Send, Star, X } from "lucide-react";
import React from "react";
import { useAppTheme } from "../../../../theme/useAppTheme";

export type ReviewablePropertyOption = {
  property_id: string;
  property_title: string;
};

type WriteReviewModalProps = {
  title: string;
  subtitle?: string;
  subtitleFontSize?: number;
  commentPlaceholder: string;
  rating: number;
  onRatingChange: (value: number) => void;
  comment: string;
  onCommentChange: (value: string) => void;
  error: string | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
  properties?: ReviewablePropertyOption[];
  selectedPropertyId?: string;
  onSelectedPropertyChange?: (propertyId: string) => void;
};

export function WriteReviewModal({
  title,
  subtitle,
  subtitleFontSize = 13,
  commentPlaceholder,
  rating,
  onRatingChange,
  comment,
  onCommentChange,
  error,
  submitting,
  onClose,
  onSubmit,
  properties,
  selectedPropertyId,
  onSelectedPropertyChange,
}: WriteReviewModalProps) {
  const colors = useAppTheme();
  const showPropertySelect = (properties?.length ?? 0) > 1 && onSelectedPropertyChange;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: "white",
          borderRadius: 20,
          padding: 22,
          boxShadow: "0 22px 60px rgba(0,0,0,0.18)",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 19,
                fontWeight: 800,
                color: "#1a1a1a",
                fontFamily: "'Sora', sans-serif",
              }}
            >
              {title}
            </h3>
            {subtitle !== undefined && (
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: subtitleFontSize,
                  color: "#6e6e73",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "#f5f5f7",
              border: "none",
              borderRadius: 10,
              width: 36,
              height: 36,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <X size={18} color="#1a1a1a" />
          </button>
        </div>

        {showPropertySelect && (
          <div style={{ marginBottom: 14 }}>
            <label
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "#6e6e73",
                marginBottom: 6,
                display: "block",
              }}
            >
              Propiedad
            </label>
            <select
              value={selectedPropertyId}
              onChange={(event) => onSelectedPropertyChange(event.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 12,
                border: "1.5px solid #e5e5ea",
                fontSize: 14,
                color: "#1a1a1a",
                background: "white",
                outline: "none",
              }}
            >
              {properties!.map((property) => (
                <option key={property.property_id} value={property.property_id}>
                  {property.property_title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 8,
            padding: "12px 0 16px",
          }}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onRatingChange(value)}
              aria-label={`${value} estrellas`}
              style={{
                width: 44,
                height: 44,
                border: "none",
                borderRadius: 12,
                background: value <= rating ? "#fff7ed" : "#f5f5f7",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Star
                size={25}
                color="#f59e0b"
                fill={value <= rating ? "#f59e0b" : "none"}
              />
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(event) => onCommentChange(event.target.value)}
          maxLength={1000}
          rows={5}
          placeholder={commentPlaceholder}
          style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1.5px solid #e5e5ea",
            borderRadius: 14,
            padding: "13px 14px",
            fontSize: 14,
            color: "#1a1a1a",
            lineHeight: 1.5,
            resize: "none",
            outline: "none",
            fontFamily: "'Inter', sans-serif",
          }}
        />

        {error && (
          <p style={{ margin: "10px 0 0", color: "#ef4444", fontSize: 12 }}>
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={rating === 0 || submitting}
          style={{
            width: "100%",
            marginTop: 14,
            background: rating > 0 && !submitting ? colors.primary : "#e5e5ea",
            border: "none",
            borderRadius: 14,
            padding: "14px",
            color: rating > 0 && !submitting ? "white" : "#9a9aa0",
            fontSize: 15,
            fontWeight: 800,
            cursor: rating > 0 && !submitting ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Send size={16} />
          {submitting ? "Publicando..." : "Publicar reseña"}
        </button>
      </div>
    </div>
  );
}
