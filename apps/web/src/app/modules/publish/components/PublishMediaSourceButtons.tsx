import { Camera, Image, Video } from "lucide-react";
import { useRef } from "react";
import React from "react";

type PublishMediaSourceButtonsProps = {
  primaryColor: string;
  disabled: boolean;
  onSelectFiles: (files: FileList | null, type: "image" | "video") => void;
};

export function PublishMediaSourceButtons({
  primaryColor,
  disabled,
  onSelectFiles,
}: PublishMediaSourceButtonsProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const applyHover = (
    event: React.MouseEvent<HTMLButtonElement>,
    entering: boolean,
  ) => {
    if (entering) {
      event.currentTarget.style.borderColor = primaryColor;
      event.currentTarget.style.boxShadow = "0 4px 12px rgba(197,46,62,0.1)";
      return;
    }

    event.currentTarget.style.borderColor = "#e5e5ea";
    event.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)";
  };

  const buttonStyle: React.CSSProperties = {
    flex: 1,
    background: "white",
    border: "1.5px solid #e5e5ea",
    borderRadius: 16,
    padding: "16px 12px",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    transition: "all 0.15s ease",
    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
  };

  return (
    <div style={{ display: "flex", gap: 10 }}>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        onChange={(e) => {
          onSelectFiles(e.target.files, "image");
          if (cameraInputRef.current) cameraInputRef.current.value = "";
        }}
        className="visually-hidden"
      />
      <button
        onClick={() => cameraInputRef.current?.click()}
        disabled={disabled}
        style={buttonStyle}
        onMouseEnter={(e) => applyHover(e, true)}
        onMouseLeave={(e) => applyHover(e, false)}
      >
        <Camera size={24} color={primaryColor} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a1a" }}>
          Cámara
        </span>
      </button>

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          onSelectFiles(e.target.files, "image");
          if (galleryInputRef.current) galleryInputRef.current.value = "";
        }}
        className="visually-hidden"
      />
      <button
        onClick={() => galleryInputRef.current?.click()}
        disabled={disabled}
        style={buttonStyle}
        onMouseEnter={(e) => applyHover(e, true)}
        onMouseLeave={(e) => applyHover(e, false)}
      >
        <Image size={24} color={primaryColor} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a1a" }}>
          Galería
        </span>
      </button>

      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        multiple
        onChange={(e) => {
          onSelectFiles(e.target.files, "video");
          if (videoInputRef.current) videoInputRef.current.value = "";
        }}
        className="visually-hidden"
      />
      <button
        onClick={() => videoInputRef.current?.click()}
        disabled={disabled}
        style={buttonStyle}
        onMouseEnter={(e) => applyHover(e, true)}
        onMouseLeave={(e) => applyHover(e, false)}
      >
        <Video size={24} color={primaryColor} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a1a" }}>
          Videos
        </span>
      </button>
    </div>
  );
}
