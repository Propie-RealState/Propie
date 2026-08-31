import { useState } from "react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../../context/AuthContext";
import {
  ArrowLeft,
  Check,
  Edit,
  LogOut,
  Shield,
  X,
} from "lucide-react";
import { ProfileActionMenu } from "../components/ProfileActionMenu";
import { ProfileContactFields } from "../components/ProfileContactFields";
import { ProfileReviewsSection } from "../components/ProfileReviewsSection";
import { ProfileStatsGrid } from "../components/ProfileStatsGrid";
import { useProfileEdit } from "../hooks/useProfileEdit";
import { useAppTheme, useIsAgent } from "../../../../theme/useAppTheme";
import { useOwnerApplicationCount } from "../../agent-applications/hooks/useOwnerApplicationCount";
import { pageShellStyle, pageScrollStyle } from "../../../components/layout/layout-styles";
import { AppModal } from "../../../components/layout/AppModal";
import { AppFooterNav } from "../../../components/navigation/AppFooterNav";
import { NotificationsBell } from "../../notifications/components/NotificationsBell";
import {
  canPublishProperties,
  isClientRole,
  isAdminRole,
} from "../../../../lib/roles";
import { StarRating } from "../../../components/StarRating";
import { useAgentReviews } from "../../agents/hooks/useAgentReviews";
import { getAppVersion } from "../../../../lib/app-version";

export default function Profile() {
  const navigate = useNavigate();

  const { user, logout, refreshUser } = useAuth();

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const {
    isSaving,
    isEditing,
    phone,
    location,
    phoneInputRef,
    locationInputRef,
    phoneValidation,
    locationValidation,
    showPhoneError,
    showLocationError,
    canSave,
    handleStartEditing,
    handleCancelEdit,
    handlePhoneChange,
    handleLocationChange,
    setPhoneTouched,
    setLocationTouched,
    handleSaveProfile,
  } = useProfileEdit(user, refreshUser);

  const displayLocation =
    user?.profile?.location ||
    user?.profile?.address ||
    user?.profile?.nationality ||
    "Sin ubicación";

  const displayPhone = user?.profile?.phone || "Sin teléfono";

  const memberSinceLabel = user?.profile?.created_at
    ? new Date(user.profile.created_at).toLocaleDateString("es-AR", {
        month: "long",
        year: "numeric",
      })
    : null;

  const realUser = {
    name:
      `${user?.profile?.first_name || ""} ${user?.profile?.last_name || ""}`.trim() ||
      "Usuario",

    email: user?.email,

    phone: displayPhone,

    location: displayLocation,

    memberSince: memberSinceLabel,

    verified: true,

    photo:
      user?.profile?.avatar_url ||
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400",

    stats: {
      agente: {
        activeListings: 0,
        totalViews: 0,
        totalChats: 0,
      },

      owner: {
        activeListings: 0,
        totalViews: 0,
        totalChats: 0,
      },
    },
    bio: user?.profile?.bio || "",
  };

  const colors = useAppTheme();
  const isAgent = useIsAgent();
  const isClient = isClientRole(user?.role);
  const isAdmin = isAdminRole(user?.role);
  const showPublisherStats = canPublishProperties(user?.role);
  const { count: pendingApplicationCount } = useOwnerApplicationCount();
  const { reviews, loading: reviewsLoading, hasMore, loadMore } = useAgentReviews(
    isAgent ? user?.id : undefined,
  );

  const averageRating = user?.profile?.average_rating ?? 0;
  const totalReviews = user?.profile?.total_reviews ?? 0;
  const totalWorkedProperties = user?.profile?.total_worked_properties ?? 0;
  const completedProperties = user?.profile?.completed_properties ?? 0;

  const roleLabel = isAgent
    ? "Agente"
    : isClient
      ? "Explorador"
      : "Propietario";

  const handleLogout = async () => {
    sessionStorage.removeItem("userType");
    await logout();
    setShowLogoutModal(false);
    navigate("/explore");
  };

  if (!user) {
    return null;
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
          Perfil
        </h1>

        <NotificationsBell />
      </div>

      {/* Content */}
      <div
        style={{
          ...pageScrollStyle,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "24px 20px calc(120px + env(safe-area-inset-bottom))",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 640,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* Profile Card */}
          <div
            style={{
              background: "white",
              borderRadius: 20,
              padding: "28px 24px",
              border: "1.5px solid #e5e5ea",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Background decoration */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 80,
                background: colors.heroGradient,
                opacity: 0.1,
              }}
            />

            <div style={{ position: "relative", zIndex: 1 }}>
              {/* Profile Photo & Name */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  marginBottom: 20,
                }}
              >
                <div style={{ position: "relative" }}>
                  <img
                    src={realUser.photo}
                    alt={realUser.name}
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: `3px solid ${colors.primary}`,
                    }}
                  />
                  {realUser.verified && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: 2,
                        right: 2,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: "#10b981",
                        border: "3px solid white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Shield size={12} color="white" strokeWidth={3} />
                    </div>
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 22,
                      fontWeight: 700,
                      color: "#1a1a1a",
                      fontFamily: "'Sora', sans-serif",
                      letterSpacing: "-0.5px",
                    }}
                  >
                    {realUser.name}
                  </h2>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      background: colors.lightBg,
                      padding: "4px 10px",
                      borderRadius: 8,
                      marginTop: 6,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: colors.primary,
                      }}
                    >
                      {roleLabel}
                    </span>
                  </div>

                  {isAgent && (
                    <div style={{ marginTop: 6 }}>
                      <StarRating
                        rating={averageRating}
                        totalReviews={totalReviews}
                        size={13}
                        compact={false}
                        showCount={true}
                      />
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        disabled={isSaving}
                        title="Cancelar"
                        aria-label="Cancelar edición"
                        style={{
                          background: "#f5f5f7",
                          border: "1px solid #e5e5ea",
                          borderRadius: 12,
                          width: 40,
                          height: 40,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: isSaving ? "not-allowed" : "pointer",
                        }}
                      >
                        <X size={18} color="#6e6e73" />
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={!canSave}
                        title="Guardar"
                        aria-label="Guardar perfil"
                        style={{
                          background: canSave ? colors.primary : "#e5e5ea",
                          border: "none",
                          borderRadius: 12,
                          width: 40,
                          height: 40,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: canSave ? "pointer" : "not-allowed",
                          opacity: isSaving ? 0.7 : 1,
                        }}
                      >
                        <Check
                          size={18}
                          color={canSave ? "white" : "#9a9aa0"}
                          strokeWidth={2.5}
                        />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartEditing}
                      title="Editar perfil"
                      aria-label="Editar perfil"
                      style={{
                        background: colors.lightBg,
                        border: "none",
                        borderRadius: 12,
                        width: 40,
                        height: 40,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Edit size={18} color={colors.primary} />
                    </button>
                  )}
                </div>
              </div>

              <ProfileContactFields
                isEditing={isEditing}
                email={realUser.email}
                displayPhone={displayPhone}
                displayLocation={displayLocation}
                memberSince={realUser.memberSince}
                phone={phone}
                location={location}
                phoneInputRef={phoneInputRef}
                locationInputRef={locationInputRef}
                showPhoneError={showPhoneError}
                showLocationError={showLocationError}
                phoneError={phoneValidation.error}
                locationError={locationValidation.error}
                onPhoneChange={handlePhoneChange}
                onLocationChange={handleLocationChange}
                onPhoneBlur={() => setPhoneTouched(true)}
                onLocationBlur={() => setLocationTouched(true)}
              />
            </div>
          </div>

          {showPublisherStats && (
            <ProfileStatsGrid
              isAgent={isAgent}
              totalWorkedProperties={totalWorkedProperties}
              completedProperties={completedProperties}
              averageRating={averageRating}
              ownerActiveListings={realUser.stats.owner.activeListings}
              ownerTotalViews={realUser.stats.owner.totalViews}
              ownerTotalChats={realUser.stats.owner.totalChats}
            />
          )}

          {isAgent && (
            <ProfileReviewsSection
              reviews={reviews}
              reviewsLoading={reviewsLoading}
              hasMore={hasMore}
              loadMore={loadMore}
              averageRating={averageRating}
              totalReviews={totalReviews}
            />
          )}

          <ProfileActionMenu
            pendingApplicationCount={pendingApplicationCount}
            isAdmin={isAdmin}
            isClient={isClient}
          />

          {/* Logout Button */}
          <button
            onClick={() => setShowLogoutModal(true)}
            style={{
              width: "100%",
              background: "white",
              border: "1.5px solid #fee2e2",
              borderRadius: 16,
              padding: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "#fee2e2";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "#ef4444";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "white";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "#fee2e2";
            }}
          >
            <LogOut size={20} color="#ef4444" />
            <span style={{ fontSize: 15, fontWeight: 600, color: "#ef4444" }}>
              Cerrar sesión
            </span>
          </button>

          {/* Version */}
          <p
            style={{
              textAlign: "center",
              fontSize: 12,
              color: "#9a9aa0",
              marginTop: 8,
            }}
          >
            Versión {getAppVersion()}
          </p>
        </div>
      </div>

      <AppFooterNav />

      <AppModal
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        title="¿Cerrar sesión?"
        titleId="logout-modal-title"
        maxWidth={400}
      >
        <p
          style={{
            margin: "0 0 24px",
            fontSize: 14,
            color: "#6e6e73",
            lineHeight: 1.6,
          }}
        >
          ¿Estás seguro que querés cerrar sesión? Vas a tener que volver a
          ingresar para acceder a tu cuenta.
        </p>
        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={() => setShowLogoutModal(false)}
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
            onClick={handleLogout}
            style={{
              flex: 1,
              background: "#ef4444",
              border: "none",
              borderRadius: 14,
              padding: "14px",
              color: "white",
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </AppModal>
    </div>
  );
}
