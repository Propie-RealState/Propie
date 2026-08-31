import { useState } from "react";
import { PublishWizardCTA } from "../components/PublishWizardCTA";
import { PublishWizardLayout } from "../components/PublishWizardLayout";
import { CheckCircle2, Upload } from "lucide-react";
import React from "react";
import {
  usePropertyPublish,
} from "../context/PropertyPublishContext";
import { resolveWizardFinalization } from "../finalization/resolve-wizard-finalization";
import PublishSuccessModal from "../components/PublishSuccessModal";
import { PublishReviewSummary } from "../components/PublishReviewSummary";
import { useAppTheme } from "../../../../theme/useAppTheme";
import { showToast } from "../../../../lib/toast";
import { getApiErrorMessage } from "../../../../lib/api-error-message";

export default function PublishStep5() {
  const theme = useAppTheme();

  const {
    data,
  } = usePropertyPublish();
  const finalization = resolveWizardFinalization(data.publishMode);
  const [checklist, setChecklist] = useState({
    autorizado: false,
    terminos: false,
    identidad: true, // Auto-checked because user completed registration
  });
  const [escritura, setEscritura] = useState<File | null>(null);
  const [autorizacion, setAutorizacion] = useState<File | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const handleCheckboxChange = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFileUpload = (type: "escritura" | "autorizacion", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (type === "escritura") setEscritura(file);
      else setAutorizacion(file);
    }
  };

  const handleFinalize = async () => {
    if (isFinalizing) {
      return;
    }

    if (!data.propertyId) {
      showToast("No encontramos la propiedad. Volvé a abrir el flujo e intentá de nuevo.");
      return;
    }

    setIsFinalizing(true);

    try {
      await finalization.finalize(data.propertyId);
      setShowSuccess(true);
    } catch (error) {
      console.error("Wizard finalization failed", error);
      showToast(
        getApiErrorMessage(
          error,
          finalization.kind === "publish"
            ? "No pudimos publicar la propiedad. Intentá de nuevo."
            : "No pudimos guardar los cambios. Intentá de nuevo.",
        ),
      );
    } finally {
      setIsFinalizing(false);
    }
  };

  const isFormValid = checklist.autorizado && checklist.terminos && checklist.identidad;

  const finalizeHint =
    showValidation && !isFormValid
      ? "Completá todas las verificaciones requeridas para continuar"
      : undefined;

  const handleFinalizeAttempt = () => {
    if (!isFormValid) {
      setShowValidation(true);
      return;
    }

    void handleFinalize();
  };

  return (
    <>
      <PublishWizardLayout
        title={finalization.stepTitle}
        footer={
          <PublishWizardCTA
            label={finalization.ctaLabel}
            onClick={handleFinalizeAttempt}
            hint={finalizeHint}
            loading={isFinalizing}
            loadingLabel={
              finalization.kind === "publish"
                ? "Publicando..."
                : "Guardando cambios..."
            }
            large
          />
        }
      >
          {/* Checklist */}
          <div>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: "#1a1a1a", fontFamily: "'Sora', sans-serif" }}>
              Verificación
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Item 1 */}
              <label
                style={{
                  background: "white",
                  border: "2px solid transparent",
                  borderRadius: 16,
                  padding: "16px 18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
                }}
              >
                <input
                  type="checkbox"
                  checked={checklist.autorizado}
                  onChange={() => handleCheckboxChange("autorizado")}
                  className="visually-hidden"
                />
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    border: checklist.autorizado ? `2px solid ${theme.primary}` : "2px solid #d1d1d6",
                    background: checklist.autorizado ? theme.primary : "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 0.15s ease",
                  }}
                >
                  {checklist.autorizado && <CheckCircle2 size={16} color="white" />}
                </div>
                <div style={{ flex: 1, fontSize: 14, color: "#1a1a1a", fontWeight: 500 }}>
                  Soy titular o estoy autorizado a publicar esta propiedad
                </div>
              </label>

              {/* Item 2 */}
              <label
                style={{
                  background: "white",
                  border: "2px solid transparent",
                  borderRadius: 16,
                  padding: "16px 18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
                }}
              >
                <input
                  type="checkbox"
                  checked={checklist.terminos}
                  onChange={() => handleCheckboxChange("terminos")}
                  className="visually-hidden"
                />
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    border: checklist.terminos ? `2px solid ${theme.primary}` : "2px solid #d1d1d6",
                    background: checklist.terminos ? theme.primary : "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 0.15s ease",
                  }}
                >
                  {checklist.terminos && <CheckCircle2 size={16} color="white" />}
                </div>
                <div style={{ flex: 1, fontSize: 14, color: "#1a1a1a", fontWeight: 500 }}>
                  Acepto los términos y condiciones de publicación
                </div>
              </label>

              {/* Item 3 - Auto-checked */}
              <div
                style={{
                  background: "white",
                  border: "2px solid transparent",
                  borderRadius: 16,
                  padding: "16px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
                  opacity: 0.7,
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    background: "#10b981",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CheckCircle2 size={16} color="white" />
                </div>
                <div style={{ flex: 1, fontSize: 14, color: "#1a1a1a", fontWeight: 500 }}>
                  Identidad validada
                </div>
              </div>
            </div>
          </div>

          {/* Optional uploads */}
          <div>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: "#1a1a1a", fontFamily: "'Sora', sans-serif" }}>
              Documentos opcionales
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Escritura */}
              <label
                style={{
                  background: "white",
                  border: "2px dashed #d1d1d6",
                  borderRadius: 16,
                  padding: "18px 18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  transition: "all 0.15s ease",
                }}
              >
                <input
                  type="file"
                  accept=".pdf,.jpg,.png"
                  onChange={(e) => handleFileUpload("escritura", e)}
                  className="visually-hidden"
                />
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: escritura ? "#f0eeff" : "#f8f8f8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {escritura ? <CheckCircle2 size={20} color={theme.primary} /> : <Upload size={20} color="#9a9aa0" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
                    {escritura ? escritura.name : "Escritura"}
                  </div>
                  <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
                    {escritura ? "Documento cargado" : "PDF, JPG o PNG"}
                  </div>
                </div>
              </label>

              {/* Autorización */}
              <label
                style={{
                  background: "white",
                  border: "2px dashed #d1d1d6",
                  borderRadius: 16,
                  padding: "18px 18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  transition: "all 0.15s ease",
                }}
              >
                <input
                  type="file"
                  accept=".pdf,.jpg,.png"
                  onChange={(e) => handleFileUpload("autorizacion", e)}
                  className="visually-hidden"
                />
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: autorizacion ? "#f0eeff" : "#f8f8f8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {autorizacion ? <CheckCircle2 size={20} color={theme.primary} /> : <Upload size={20} color="#9a9aa0" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>
                    {autorizacion ? autorizacion.name : "Autorización"}
                  </div>
                  <div style={{ fontSize: 12, color: "#6e6e73", marginTop: 2 }}>
                    {autorizacion ? "Documento cargado" : "PDF, JPG o PNG"}
                  </div>
                </div>
              </label>
            </div>
          </div>

          <PublishReviewSummary data={data} />
      </PublishWizardLayout>

      <PublishSuccessModal
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        finalization={finalization}
      />
    </>
  );
}
