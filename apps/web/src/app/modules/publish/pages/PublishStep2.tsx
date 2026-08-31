import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PublishWizardCTA } from "../components/PublishWizardCTA";
import { PublishWizardLayout } from "../components/PublishWizardLayout";
import { Image } from "lucide-react";
import React from "react";
import { usePropertyPublish } from "../context/PropertyPublishContext";
import { PublishMediaGridSkeleton } from "../components/PublishMediaGridSkeleton";
import { PublishPendingMediaCard } from "../components/PublishPendingMediaCard";
import { PublishSortableMediaCard } from "../components/PublishSortableMediaCard";
import { PublishMediaSourceButtons } from "../components/PublishMediaSourceButtons";
import { usePublishStep2Media } from "../hooks/usePublishStep2Media";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy } from "@dnd-kit/sortable";
import { useAppTheme, useIsAgent } from "../../../../theme/useAppTheme";
import { getNextPublishWizardPath } from "../publish-wizard-steps";

export default function PublishStep2() {
  const theme = useAppTheme();
  const isAgent = useIsAgent();
  const nextPath = getNextPublishWizardPath("fotos-videos", isAgent);
  const { data } = usePropertyPublish();
  const navigate = useNavigate();
  const [showValidation, setShowValidation] = useState(false);

  const {
    mediaItems,
    pendingUploads,
    isLoading,
    isUploading,
    handleFileSelect,
    handleRemove,
    handleSetCover,
    handleDragEnd,
    retryUpload,
    dismissFailed,
  } = usePublishStep2Media(data.propertyId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  const handleContinue = () => {
    if (nextPath) {
      navigate(nextPath);
    }
  };

  const isFormValid =
    mediaItems.length > 0 &&
    !isUploading &&
    pendingUploads.every((item) => item.status !== "error");

  const uploadsBusy = isUploading || isLoading;

  const continueHint = isUploading
    ? "Esperá a que terminen de subirse los archivos."
    : showValidation && !isFormValid
      ? pendingUploads.some((item) => item.status === "error")
        ? "Resolvé los archivos con error antes de continuar."
        : "Agregá al menos una foto o video para continuar."
      : undefined;

  const handleContinueAttempt = () => {
    if (!isFormValid) {
      setShowValidation(true);
      return;
    }

    handleContinue();
  };

  return (
    <PublishWizardLayout
      title="Fotos y videos"
      footer={
        <PublishWizardCTA
          label="Continuar"
          onClick={handleContinueAttempt}
          disabled={uploadsBusy}
          hint={continueHint}
        />
      }
    >
      <PublishMediaSourceButtons
        primaryColor={theme.primary}
        disabled={uploadsBusy}
        onSelectFiles={handleFileSelect}
      />

      {isUploading && (
        <div
          role="status"
          aria-live="polite"
          style={{
            height: 4,
            borderRadius: 999,
            background: "#ececf0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: "40%",
              borderRadius: 999,
              background: theme.primary,
              animation: "propie-upload-progress 1.1s ease-in-out infinite",
            }}
          />
          <style>
            {
              "@keyframes propie-upload-progress{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}"
            }
          </style>
        </div>
      )}

      {isLoading ? (
        <PublishMediaGridSkeleton />
      ) : mediaItems.length > 0 || pendingUploads.length > 0 ? (
        <div>
          <h3
            style={{
              margin: "0 0 12px",
              fontSize: 15,
              fontWeight: 600,
              color: "#1a1a1a",
            }}
          >
            {mediaItems.length + pendingUploads.length}{" "}
            {mediaItems.length + pendingUploads.length === 1
              ? "archivo"
              : "archivos"}{" "}
            {isUploading ? "subiendo…" : "subidos"}
          </h3>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={mediaItems.map((item) => item.id!)}
              strategy={rectSortingStrategy}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: 12,
                }}
              >
                {mediaItems.map((item) => (
                  <PublishSortableMediaCard
                    key={item.id}
                    item={item}
                    primaryColor={theme.primary}
                    disabled={uploadsBusy}
                    onRemove={handleRemove}
                    onSetCover={handleSetCover}
                  />
                ))}
                {pendingUploads.map((item) => (
                  <PublishPendingMediaCard
                    key={item.localId}
                    item={item}
                    onRetry={retryUpload}
                    onDismiss={dismissFailed}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <div
          style={{
            padding: "40px 20px",
            borderRadius: 16,
            border: "2px dashed #e5e5ea",
            textAlign: "center",
            background: "white",
          }}
        >
          <Image
            size={48}
            color="#d0d0d0"
            style={{ margin: "0 auto 12px" }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: "#6e6e73",
              lineHeight: 1.6,
            }}
          >
            Aún no agregaste fotos ni videos
          </p>
          <p style={{ margin: "6px 0 0", fontSize: 12, color: "#9a9aa0" }}>
            Usá los botones de arriba para comenzar
          </p>
        </div>
      )}

      {mediaItems.length > 0 && !isUploading && (
        <div
          style={{
            background: "linear-gradient(135deg, #f0eeff 0%, #e4deff 100%)",
            borderRadius: 14,
            padding: "14px 16px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: theme.primary,
              lineHeight: 1.6,
              fontWeight: 500,
            }}
          >
            💡 Arrastrá las fotos para reordenarlas y marcá la portada
          </p>
        </div>
      )}
    </PublishWizardLayout>
  );
}
