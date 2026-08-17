import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthHeroHeader } from "../components/AuthHeroHeader";
import { Check } from "lucide-react";
import React from "react";
import { useRegister } from "../../context/RegisterContext";
import { useAuth } from "../../context/AuthContext";
import { REGISTER_COMPLETION } from "../components/register/registerCompletionTheme";
import { RegisterSuccessOverlay } from "../components/register/RegisterSuccessOverlay";
import { apiFetch } from "../../lib/api";
import {
  buildRegisterPayload,
  type RegisterApiResponse,
} from "../../lib/buildRegisterPayload";
import { getPendingAvatarFile } from "../../lib/pending-avatar";
import {
  CharCounter,
  FieldError,
  ValidationSummary,
  type FieldErrors,
  validateBio,
  buildRegistrationContext,
  ensureRegistrationReady,
  getRegisterSubmitErrorMessage,
  handleRegisterValidationFailure,
  navigateWithRegisterErrors,
  useRegisterRedirectErrors,
} from "../../features/register/validation";
import { continueRegistrationAfterSignup } from "../../features/register/continue-registration-after-signup";
import { registerApiLimits } from "@propie/registration-validation";
import { trackEvent } from "../../lib/analytics";
import { AnalyticsEvents } from "../../lib/analytics-events";

export default function RegisterOwnerInfo() {
  const navigate = useNavigate();
  const auth = useAuth();
  const { data, updateData, reset } = useRegister();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [bioApiError, setBioApiError] = useState<string | undefined>();
  const seedFieldErrors = useCallback((errors: FieldErrors) => {
    if (errors.bio) setBioApiError(errors.bio);
  }, []);
  const { formError, showFinalSubmitNotice } =
    useRegisterRedirectErrors(seedFieldErrors);

  const ownerTheme = REGISTER_COMPLETION.OWNER;

  const handleFinalizar = async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(undefined);

    try {
      const registrationContext = buildRegistrationContext(data, {
        profilePhoto: getPendingAvatarFile(),
      });
      const readiness = ensureRegistrationReady(data, registrationContext);
      if (!readiness.valid) {
        navigateWithRegisterErrors(navigate, readiness.route, {
          registerFieldErrors: readiness.errors,
        });
        return;
      }

      updateData({
        mainGoal: "EXPLORE",
      });

      const payload = buildRegisterPayload(
        {
          ...data,
          mainGoal: "EXPLORE",
        },
        "OWNER",
        "EXPLORE",
      );
      const response = await apiFetch<RegisterApiResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!response?.data?.requiresVerification || !response?.data?.email) {
        throw new Error("INVALID_REGISTER_RESPONSE");
      }

      trackEvent(AnalyticsEvents.AUTH_SIGNUP, { role: "OWNER" });

      await continueRegistrationAfterSignup(auth, data, {
        onVerificationRequired: () => navigate("/registro/verification"),
        onSignupComplete: () => setShowSuccess(true),
      });
    } catch (error) {
      if (!handleRegisterValidationFailure(error, data, navigate)) {
        setSubmitError(getRegisterSubmitErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const charCount = data.bio.length;
  const maxChars = registerApiLimits.bio.max;
  const bioError = bioApiError || validateBio(data.bio).error;
  const visibleFormError = submitError || formError;

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "#f5f5f7",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* ── HERO ── */}
      <div
        style={{
          position: "relative",
          background: "linear-gradient(160deg, #5A32F0 0%, #4417E6 55%, #3510B8 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingBottom: 0,
        }}
      >
        <div style={{ position: "absolute", width: 300, height: 300, background: "radial-gradient(circle, rgba(255,255,255,0.10) 0%, transparent 70%)", top: -80, right: -60, pointerEvents: "none" }} />
        <div style={{ position: "absolute", width: 180, height: 180, background: "radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 70%)", bottom: 40, left: -40, pointerEvents: "none" }} />

        <AuthHeroHeader />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "32px 28px 12px" }}>
          <h1
            style={{
              color: "white",
              fontSize: "clamp(26px, 7vw, 34px)",
              fontWeight: 800,
              letterSpacing: "-1.2px",
              lineHeight: 1.15,
              fontFamily: "'Sora', sans-serif",
              margin: 0,
            }}
          >
            ¡Ya casi terminamos!
          </h1>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "24px 24px 40px",
        }}
      >
        <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 24 }}>
          {showFinalSubmitNotice && (
            <div
              role="status"
              style={{
                background: "linear-gradient(135deg, #fff4f4 0%, #ffe8e8 100%)",
                border: "1.5px solid #f5c2c7",
                borderRadius: 14,
                padding: "14px 16px",
                fontSize: 14,
                color: "#8b1e1e",
                lineHeight: 1.5,
              }}
            >
              Revisá los datos marcados para poder crear tu cuenta.
            </div>
          )}
          {visibleFormError && <ValidationSummary errors={[visibleFormError]} />}
          <div>
            <label htmlFor="bio" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1a1a1a", marginBottom: 8 }}>
              Sobre mí <span style={{ color: "#9a9aa0", fontWeight: 400 }}>(opcional)</span>
            </label>
            <div style={{ position: "relative" }}>
              <textarea
                id="bio"
                value={data.bio}
                onChange={(e) => {
                  if (e.target.value.length <= maxChars) {
                    setBioApiError(undefined);
                    updateData({
                      bio: e.target.value,
                    });
                  }
                }}
                placeholder="Contale a otros usuarios sobre tu experiencia como propietario, tus expectativas, o lo que consideres importante..."
                rows={6}
                style={{
                  width: "100%",
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: "1.5px solid #e5e5ea",
                  fontSize: 15,
                  color: "#1a1a1a",
                  outline: "none",
                  transition: "all 0.15s ease",
                  boxSizing: "border-box",
                  resize: "none",
                  fontFamily: "'Inter', sans-serif",
                  lineHeight: 1.6,
                }}
                onFocus={(e) => {
                  (e.target as HTMLTextAreaElement).style.borderColor = "#4417E6";
                  (e.target as HTMLTextAreaElement).style.boxShadow = "0 0 0 3px rgba(68,23,230,0.08)";
                }}
                onBlur={(e) => {
                  (e.target as HTMLTextAreaElement).style.borderColor = "#e5e5ea";
                  (e.target as HTMLTextAreaElement).style.boxShadow = "none";
                }}
              />
              <div style={{ position: "absolute", bottom: 12, right: 16 }}>
                <CharCounter current={charCount} max={maxChars} />
              </div>
            </div>
            <FieldError message={bioError} />
            <p style={{ margin: "8px 0 0", fontSize: 12, color: "#9a9aa0", lineHeight: 1.5 }}>
              Esta información ayuda a generar confianza con potenciales inquilinos o compradores
            </p>
          </div>

          <button
            type="button"
            onClick={handleFinalizar}
            disabled={isSubmitting}
            style={{
              width: "100%",
              background: isSubmitting ? "#e5e5ea" : ownerTheme.primary,
              border: "none",
              borderRadius: 16,
              padding: "16px 20px",
              cursor: isSubmitting ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              transition: "all 0.18s ease",
              boxShadow: isSubmitting ? "none" : ownerTheme.buttonShadow,
            }}
            onMouseEnter={(e) => {
              if (isSubmitting) return;
              (e.currentTarget as HTMLButtonElement).style.background = ownerTheme.primaryHover;
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = ownerTheme.buttonShadowHover;
            }}
            onMouseLeave={(e) => {
              if (isSubmitting) return;
              (e.currentTarget as HTMLButtonElement).style.background = ownerTheme.primary;
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = ownerTheme.buttonShadow;
            }}
          >
            <Check size={22} color="white" strokeWidth={2.5} />
            <span style={{ fontSize: 17, fontWeight: 800, color: "white", letterSpacing: "-0.2px" }}>
              {isSubmitting ? "Creando cuenta…" : "Finalizar"}
            </span>
          </button>

          <div
            style={{
              background: "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)",
              borderRadius: 16,
              padding: "16px 18px",
              marginTop: 4,
            }}
          >
            <p style={{ margin: 0, fontSize: 13, color: "#4417E6", lineHeight: 1.6, fontWeight: 500 }}>
              💡 Podés completar tu perfil en cualquier momento desde la configuración de tu cuenta
            </p>
          </div>
        </div>
      </div>

      <RegisterSuccessOverlay
        open={showSuccess}
        variant="OWNER"
        title="¡Tu cuenta está lista!"
        subtitle="Ya creamos tu perfil de propietario. Bienvenido a Propie."
        onFinish={() => {
          setShowSuccess(false);
          reset();
          navigate("/explorar", { replace: true });
        }}
      />
    </div>
  );
}
