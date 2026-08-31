import React, { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../../context/AuthContext";
import {
  isAdminRole,
  isAgentRole,
  isExactRole,
} from "../../../../lib/roles";
import { fetchEditPublishWizardData } from "../mappers/fetch-edit-publish-wizard-data";
import { usePropertyPublish } from "../../publish/context/PropertyPublishContext";
import { useAgentPropertyApplication } from "../../agent-applications/hooks/useAgentPropertyApplication";
import { AgentApplicationRequestModal } from "../../agent-applications/components/AgentApplicationRequestModal";
import { EnabledAgentsSection } from "../components/EnabledAgentsSection";
import { usePropertyDetailsConversations } from "../../property-conversations/hooks/usePropertyDetailsConversations";
import { PropertyPausedNotice } from "../../my-properties/components/PropertyPausedNotice";
import { PropertyPublicationStatusCard } from "../../my-properties/components/PropertyPublicationStatusCard";
import {
  isFavorite,
  toggleFavoriteId,
} from "../../../../lib/favorites-storage";
import { ExplorePageSkeleton } from "../../../components/skeletons/PageSkeletons";
import {
  PropertyGallerySkeleton,
  PropertyImageGallery,
} from "../components/PropertyImageGallery";
import "./property-details.css";
import {
  pageHeaderStyle,
  pageShellStyle,
  pageScrollStyle,
} from "../../../components/layout/layout-styles";
import { usePropertyDetails } from "../hooks/usePropertyDetails";
import { PropertyDetailsHeader } from "../components/PropertyDetailsHeader";
import { PropertyDetailsCta } from "../components/PropertyDetailsCta";
import { PropertyOwnerCard } from "../components/PropertyOwnerCard";
import { PropertyQuickFacts } from "../components/PropertyQuickFacts";
import { PropertySummary } from "../components/PropertySummary";

type UserType = "guest" | "client" | "owner" | "agente" | null;

type PropertyDetailsLocationState = {
  backTo?: string;
};

export default function PropertyDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = (location.state as PropertyDetailsLocationState | null)?.backTo;
  const { updateData, reset } = usePropertyPublish();
  const { id } = useParams();
  const { user } = useAuth();
  const isLoggedIn = !!user;

  const { property, isLoading } = usePropertyDetails(id);

  const isAgentUser = Boolean(user && isAgentRole(user.role));
  const agentApplication = useAgentPropertyApplication(id, isAgentUser);

  const getUserType = (): UserType => {
    if (!isLoggedIn) return "guest";
    if (isAdminRole(user?.role)) return "owner";
    if (isExactRole(user?.role, "AGENT")) return "agente";
    if (isExactRole(user?.role, "OWNER")) return "owner";
    if (isExactRole(user?.role, "CLIENT")) return "client";
    return "client";
  };

  const userType = getUserType();
  const isOwner =
    userType === "owner" && (!property || property.ownerId === user?.id);
  const isAgent = userType === "agente";
  const canManageProperty =
    isOwner || agentApplication.status === "ACCEPTED";
  const isPublisher = Boolean(
    user?.id && property?.publisherId && user.id === property.publisherId,
  );
  const canContactProperty =
    property?.status === "ACTIVE" && property?.allowChat !== false;
  const isPaused = property?.status === "PAUSED";
  const isReserved = property?.status === "RESERVED";

  const conversations = usePropertyDetailsConversations(
    property?.id,
    canManageProperty,
  );

  const [approvedRequests, setApprovedRequests] = useState<string[]>([]);
  const [rejectedRequests, setRejectedRequests] = useState<string[]>([]);

  const requestSent =
    agentApplication.status === "PENDING" ||
    agentApplication.status === "REJECTED";

  const colors = {
    primary: isAgent ? "#C52E3E" : "#4417E6",
    gradient: isAgent
      ? "linear-gradient(135deg, #FF8C5B 0%, #C52E3E 100%)"
      : "linear-gradient(135deg, #5A32F0 0%, #4417E6 100%)",
    lightBg: isAgent
      ? "linear-gradient(135deg, #fff4ed 0%, #ffe8d6 100%)"
      : "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)",
    shadow: isAgent
      ? "0 4px 16px rgba(197,46,62,0.24)"
      : "0 4px 16px rgba(68,23,230,0.24)",
  };

  const handleApproveRequest = (requestId: string) => {
    setApprovedRequests((prev) => [...prev, requestId]);
  };

  const handleRejectRequest = (requestId: string) => {
    setRejectedRequests((prev) => [...prev, requestId]);
  };

  const handleUndoReject = (requestId: string) => {
    setRejectedRequests((prev) => prev.filter((rid) => rid !== requestId));
  };

  void approvedRequests;
  void rejectedRequests;
  void handleApproveRequest;
  void handleRejectRequest;
  void handleUndoReject;

  const handleShare = () => {
    navigate(`/compartir/${property?.id}`);
  };

  const handleOpenOwnerProfile = () => {
    if (!property?.ownerId || !property?.id) {
      return;
    }

    navigate(`/perfil/${property.ownerId}`, {
      state: {
        reviewPropertyId: property.id,
        reviewPropertyTitle: property.title,
      },
    });
  };

  const handleEdit = async () => {
    if (!property?.id) {
      return;
    }

    try {
      const editData = await fetchEditPublishWizardData(property.id);
      reset();
      updateData(editData);
      navigate("/publicar");
    } catch (error) {
      console.error("Error hydrating property edit:", error);
    }
  };

  if (isLoading) {
    return (
      <div style={{ ...pageShellStyle, background: "#ededed" }}>
        <div
          style={{
            ...pageScrollStyle,
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
          }}
        >
          <div
            className="property-details-header property-details-header--skeleton"
            style={pageHeaderStyle}
            aria-hidden
          />
          <section className="property-details-gallery" aria-hidden>
            <PropertyGallerySkeleton />
          </section>
          <section className="property-details-panel" aria-hidden>
            <ExplorePageSkeleton />
          </section>
        </div>
      </div>
    );
  }

  if (!property) {
    return <div>Propiedad no encontrada</div>;
  }

  const locationParts = [
    property.location.address,
    property.location.neighborhood,
    property.location.city,
    property.location.province,
  ].filter(Boolean);

  return (
    <div style={{ ...pageShellStyle, background: "#ededed" }}>
      <div
        style={{
          ...pageScrollStyle,
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <PropertyDetailsHeader
          isLoggedIn={isLoggedIn}
          canManageProperty={canManageProperty}
          primaryColor={colors.primary}
          onBack={() => {
            if (backTo) {
              navigate(backTo);
              return;
            }
            navigate(-1);
          }}
          onLogin={() => navigate("/ingresar")}
          onShare={handleShare}
          onEdit={() => void handleEdit()}
        />

        <section
          className="property-details-gallery"
          aria-label={`Fotos de ${property.title}`}
        >
          <PropertyImageGallery
            images={property.images}
            title={property.title}
          />
        </section>

        <section className="property-details-panel">
          <div className="property-details-content">
            <PropertySummary
              operationType={property.operationType}
              price={property.price}
              currency={property.currency}
              locationLabel={locationParts.join(", ")}
              title={property.title}
              description={property.description}
              publisherName={property.publisherName}
              showPublisherName={!isPublisher && Boolean(property.publisherName)}
              primaryColor={colors.primary}
            />

            {isPaused && (
              <PropertyPausedNotice
                propertyId={property.id}
                primaryColor={colors.primary}
                canSubscribe={isLoggedIn && !isPublisher}
              />
            )}

            {isReserved && (
              <div
                style={{
                  alignSelf: "flex-start",
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                Reservada
              </div>
            )}

            <PropertyQuickFacts
              bedrooms={property.bedrooms}
              bathrooms={property.bathrooms}
              areaM2={property.areaM2}
              primaryColor={colors.primary}
            />

            {property.ownerInfo && !isOwner && (
              <PropertyOwnerCard
                ownerInfo={property.ownerInfo}
                primaryColor={colors.primary}
                onViewProfile={handleOpenOwnerProfile}
              />
            )}

            {!canManageProperty && (
              <EnabledAgentsSection
                agents={property.agents}
                primaryColor={colors.primary}
                lightBg={colors.lightBg}
                propertyId={property.id}
                propertyTitle={property.title}
              />
            )}

            {canManageProperty && (
              <>
                <PropertyPublicationStatusCard
                  status={property.status}
                  views={property.views}
                  conversationCount={conversations.conversationCount}
                  primaryColor={colors.primary}
                />

                <EnabledAgentsSection
                  agents={property.agents}
                  primaryColor={colors.primary}
                  lightBg={colors.lightBg}
                  propertyId={property.id}
                  propertyTitle={property.title}
                  showManagementActions={isOwner}
                  showOwnerChat={isAgent}
                  onOpenChat={
                    isOwner
                      ? (agentId) =>
                          void conversations.openInternalConversation(agentId)
                      : undefined
                  }
                  onOpenOwnerChat={
                    isAgent
                      ? () => void conversations.openInternalConversation()
                      : undefined
                  }
                />
              </>
            )}

            {userType === "client" && (
              <PropertyDetailsCta
                variant="client"
                primaryColor={colors.primary}
                gradient={colors.gradient}
                shadow={colors.shadow}
                isFavorite={Boolean(id && isFavorite(id))}
                canContact={canContactProperty}
                isStartingConversation={conversations.isStartingConversation}
                onFavorite={() => {
                  if (id) {
                    void toggleFavoriteId(id);
                  }
                }}
                onContact={() =>
                  void conversations.openClientConversation(canContactProperty)
                }
              />
            )}

            {userType === "guest" && (
              <PropertyDetailsCta
                variant="guest"
                primaryColor={colors.primary}
                gradient={colors.gradient}
                shadow={colors.shadow}
                onLogin={() => navigate("/ingresar")}
              />
            )}

            {isAgent && !canManageProperty && (
              <PropertyDetailsCta
                variant="agent"
                primaryColor={colors.primary}
                gradient={colors.gradient}
                shadow={colors.shadow}
                requestSent={requestSent}
                acceptsAgentParticipation={
                  property.acceptsAgentParticipation !== false
                }
                onApplyAgent={agentApplication.openModal}
              />
            )}
          </div>
        </section>
      </div>

      <AgentApplicationRequestModal
        open={agentApplication.isModalOpen}
        message={agentApplication.message}
        isSending={agentApplication.isSending}
        primaryColor={colors.primary}
        onClose={agentApplication.closeModal}
        onMessageChange={agentApplication.setMessage}
        onSend={() => void agentApplication.sendRequest()}
      />
    </div>
  );
}
