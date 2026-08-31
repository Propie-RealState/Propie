import { Star, Video, X, GripVertical } from "lucide-react";
import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ResponsiveImage } from "../../../../lib/media/ResponsiveImage";
import type { MediaAsset } from "../../../../lib/media/media-asset";

type PublishSortableMediaCardProps = {
  item: MediaAsset;
  primaryColor: string;
  disabled?: boolean;
  onRemove: (id: string) => void;
  onSetCover: (id: string) => void;
};

export function PublishSortableMediaCard({
  item,
  primaryColor,
  disabled = false,
  onRemove,
  onSetCover,
}: PublishSortableMediaCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id!, disabled });

  const style: React.CSSProperties = {
    position: "relative",
    aspectRatio: "1",
    borderRadius: 14,
    overflow: "hidden",
    background: "#e5e5ea",
    border: item.isCover ? `2px solid ${primaryColor}` : "2px solid transparent",
    boxShadow: isDragging
      ? "0 8px 24px rgba(0,0,0,0.2)"
      : "0 2px 8px rgba(0,0,0,0.06)",
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 1 : 0,
  };

  return (
    <div ref={setNodeRef} style={style}>
      {item.type === "image" ? (
        <ResponsiveImage
          src={item.url}
          thumbSrc={item.thumbUrl}
          sizes={item.srcSet ? "(max-width: 768px) 50vw, 240px" : undefined}
          alt="Preview"
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
          }}
        />
      ) : (
        <video
          src={item.url}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
          }}
        />
      )}

      {item.isCover && (
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            background: primaryColor,
            borderRadius: 8,
            padding: "4px 10px",
            display: "flex",
            alignItems: "center",
            gap: 4,
            boxShadow: `0 2px 8px ${primaryColor}4D`,
          }}
        >
          <Star size={12} color="white" fill="white" />
          <span style={{ fontSize: 11, fontWeight: 700, color: "white" }}>
            Portada
          </span>
        </div>
      )}

      {item.type === "video" && !item.isCover && (
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            background: "rgba(0,0,0,0.6)",
            borderRadius: 8,
            padding: "4px 8px",
            display: "flex",
            alignItems: "center",
            gap: 4,
            backdropFilter: "blur(8px)",
          }}
        >
          <Video size={12} color="white" />
        </div>
      )}

      <div
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <button
          onClick={() => onRemove(item.id!)}
          disabled={disabled}
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "rgba(0,0,0,0.6)",
            border: "none",
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.5 : 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backdropFilter: "blur(8px)",
          }}
        >
          <X size={16} color="white" />
        </button>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 8,
          display: "flex",
          gap: 6,
        }}
      >
        {!item.isCover && item.type === "image" && (
          <button
            onClick={() => onSetCover(item.id!)}
            disabled={disabled}
            style={{
              padding: "6px 10px",
              borderRadius: 8,
              background: "rgba(0,0,0,0.6)",
              border: "none",
              cursor: disabled ? "not-allowed" : "pointer",
              opacity: disabled ? 0.5 : 1,
              display: "flex",
              alignItems: "center",
              gap: 4,
              backdropFilter: "blur(8px)",
            }}
          >
            <Star size={12} color="white" />
            <span style={{ fontSize: 10, fontWeight: 600, color: "white" }}>
              Portada
            </span>
          </button>
        )}
      </div>

      <button
        type="button"
        {...attributes}
        {...listeners}
        style={{
          position: "absolute",
          bottom: 8,
          left: 8,
          width: 28,
          height: 28,
          borderRadius: 8,
          background: "rgba(0,0,0,0.6)",
          border: "none",
          cursor: disabled ? "not-allowed" : isDragging ? "grabbing" : "grab",
          opacity: disabled ? 0.5 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backdropFilter: "blur(8px)",
          touchAction: "none",
        }}
      >
        <GripVertical size={14} color="white" />
      </button>
    </div>
  );
}
