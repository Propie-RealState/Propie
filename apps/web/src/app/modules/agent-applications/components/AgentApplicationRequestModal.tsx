import { Send } from "lucide-react";
import React from "react";
import { AppModal } from "../../../components/layout/AppModal";

type AgentApplicationRequestModalProps = {
  open: boolean;
  message: string;
  isSending: boolean;
  primaryColor: string;
  onClose: () => void;
  onMessageChange: (value: string) => void;
  onSend: () => void;
};

export function AgentApplicationRequestModal({
  open,
  message,
  isSending,
  primaryColor,
  onClose,
  onMessageChange,
  onSend,
}: AgentApplicationRequestModalProps) {
  return (
    <AppModal
      open={open}
      onClose={onClose}
      title="Solicitar comercialización"
      titleId="agent-request-modal-title"
      maxWidth={480}
    >
      <p
        style={{
          margin: "0 0 20px",
          fontSize: 14,
          color: "#6e6e73",
          lineHeight: 1.6,
        }}
      >
        Enviale un mensaje al propietario explicando por qué sos el agente ideal para
        comercializar esta propiedad.
      </p>

      <textarea
        value={message}
        onChange={(e) => onMessageChange(e.target.value)}
        placeholder="Hola! Me especializo en esta zona y me gustaría comercializar tu propiedad..."
        rows={6}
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
          marginBottom: 16,
        }}
      />

      <div style={{ display: "flex", gap: 10 }}>
        <button
          onClick={onClose}
          style={{
            flex: 1,
            background: "white",
            border: "1.5px solid #e5e5ea",
            borderRadius: 14,
            padding: "14px",
            color: "#1a1a1a",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Cancelar
        </button>
        <button
          onClick={onSend}
          disabled={!message.trim() || isSending}
          style={{
            flex: 1,
            background: message.trim() && !isSending ? primaryColor : "#e5e5ea",
            border: "none",
            borderRadius: 14,
            padding: "14px",
            color: message.trim() && !isSending ? "white" : "#9a9aa0",
            fontSize: 15,
            fontWeight: 600,
            cursor: message.trim() && !isSending ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Send size={16} />
          {isSending ? "Enviando..." : "Enviar solicitud"}
        </button>
      </div>
    </AppModal>
  );
}
