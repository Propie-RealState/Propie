import type { CSSProperties, RefObject } from "react";
import { Calendar, Mail, MapPin, Phone } from "lucide-react";
import { registerApiLimits } from "@propie/registration-validation";

import { useAppTheme } from "../../../../theme/useAppTheme";
import { FieldError } from "../../register/validation/index";

type ProfileContactFieldsProps = {
  isEditing: boolean;
  email: string | undefined;
  displayPhone: string;
  displayLocation: string;
  memberSince: string | null;
  phone: string;
  location: string;
  phoneInputRef: RefObject<HTMLInputElement | null>;
  locationInputRef: RefObject<HTMLInputElement | null>;
  showPhoneError: boolean;
  showLocationError: boolean;
  phoneError?: string;
  locationError?: string;
  onPhoneChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onPhoneBlur: () => void;
  onLocationBlur: () => void;
};

export function ProfileContactFields({
  isEditing,
  email,
  displayPhone,
  displayLocation,
  memberSince,
  phone,
  location,
  phoneInputRef,
  locationInputRef,
  showPhoneError,
  showLocationError,
  phoneError,
  locationError,
  onPhoneChange,
  onLocationChange,
  onPhoneBlur,
  onLocationBlur,
}: ProfileContactFieldsProps) {
  const colors = useAppTheme();

  const editableFieldStyle = (hasError: boolean): CSSProperties => ({
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: `1.5px solid ${hasError ? "#ef4444" : colors.primary}`,
    background: "#f9f9fb",
    fontSize: 14,
    color: "#1a1a1a",
    outline: "none",
    boxSizing: "border-box",
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: isEditing ? 14 : 0,
        borderRadius: isEditing ? 14 : 0,
        background: isEditing ? colors.lightBg : "transparent",
        border: isEditing ? `1px dashed ${colors.primary}40` : "none",
      }}
    >
      {isEditing && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: colors.primary,
          }}
        >
          Editá los campos resaltados y guardá con ✓
        </span>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Mail size={18} color="#6e6e73" />
        <span style={{ fontSize: 14, color: "#1a1a1a" }}>{email}</span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: isEditing ? "flex-start" : "center",
          gap: 12,
          flex: 1,
        }}
      >
        <Phone
          size={18}
          color={isEditing ? colors.primary : "#6e6e73"}
          style={{ marginTop: isEditing ? 10 : 0 }}
          aria-hidden
        />
        {isEditing ? (
          <div style={{ flex: 1, minWidth: 0 }}>
            <label
              htmlFor="profile-phone"
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#6e6e73",
                marginBottom: 6,
              }}
            >
              Teléfono
            </label>
            <input
              ref={phoneInputRef}
              id="profile-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              name="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              onBlur={onPhoneBlur}
              placeholder="Ej: 1123456789"
              maxLength={registerApiLimits.phone.max}
              aria-invalid={showPhoneError ? "true" : "false"}
              aria-describedby={
                showPhoneError ? "profile-phone-error" : undefined
              }
              data-testid="profile-field-phone"
              style={editableFieldStyle(showPhoneError)}
            />
            <FieldError
              id="profile-phone-error"
              message={showPhoneError ? phoneError : undefined}
            />
          </div>
        ) : (
          <span style={{ fontSize: 14, color: "#1a1a1a" }}>{displayPhone}</span>
        )}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: isEditing ? "flex-start" : "center",
          gap: 12,
          flex: 1,
        }}
      >
        <MapPin
          size={18}
          color={isEditing ? colors.primary : "#6e6e73"}
          style={{ marginTop: isEditing ? 10 : 0 }}
          aria-hidden
        />
        {isEditing ? (
          <div style={{ flex: 1, minWidth: 0 }}>
            <label
              htmlFor="profile-location"
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#6e6e73",
                marginBottom: 6,
              }}
            >
              Localización
            </label>
            <input
              ref={locationInputRef}
              id="profile-location"
              type="text"
              autoComplete="address-level2"
              name="location"
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              onBlur={onLocationBlur}
              placeholder="Ciudad o zona"
              maxLength={registerApiLimits.location.max}
              aria-invalid={showLocationError ? "true" : "false"}
              aria-describedby={
                showLocationError ? "profile-location-error" : undefined
              }
              data-testid="profile-field-location"
              style={editableFieldStyle(showLocationError)}
            />
            <FieldError
              id="profile-location-error"
              message={showLocationError ? locationError : undefined}
            />
          </div>
        ) : (
          <span style={{ fontSize: 14, color: "#1a1a1a" }}>
            {displayLocation}
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Calendar size={18} color="#6e6e73" />
        <span style={{ fontSize: 14, color: "#6e6e73" }}>
          {memberSince
            ? `Miembro desde ${memberSince}`
            : "Miembro reciente"}
        </span>
      </div>
    </div>
  );
}
