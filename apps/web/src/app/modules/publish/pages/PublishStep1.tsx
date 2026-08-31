import { useState, useEffect } from "react";
import { PublishWizardCTA } from "../components/PublishWizardCTA";
import { PublishWizardLayout } from "../components/PublishWizardLayout";
import { usePropertyPublish } from "../context/PropertyPublishContext";
import React from "react";
import type { PropertyOperationType } from "../../properties/types/property-primitives";
import { useIsAgent } from "../../../../theme/useAppTheme";
import { PublishLocationPicker } from "../components/PublishLocationPicker";
import { PublishOperationTypePicker } from "../components/PublishOperationTypePicker";
import { PublishPropertyTypePicker } from "../components/PublishPropertyTypePicker";
import { getNextPublishWizardPath } from "../publish-wizard-steps";
import { useSavePublishStep1 } from "../hooks/useSavePublishStep1";
import type { WizardOperationType } from "../types/property-publish.types";

type OperationType = WizardOperationType | null;

export default function PublishStep1() {
  const isAgent = useIsAgent();
  const nextPath = getNextPublishWizardPath("publicar", isAgent);

  const { data, updateData, startCreatePublish } = usePropertyPublish();
  const { isSaving, saveStep1 } = useSavePublishStep1({
    data,
    updateData,
    nextPath,
  });

  useEffect(() => {
    if (data.publishMode === null) {
      startCreatePublish();
    }
  }, []);

  const [operationType, setOperationType] = useState<OperationType>(null);
  const [showValidation, setShowValidation] = useState(false);

  useEffect(() => {
    if (data.listingType) {
      const reverseListingTypeMap: Record<PropertyOperationType, OperationType> =
        {
          SALE: "venta",
          RENT: "alquiler",
          TEMPORARY: "temporario",
        };

      setOperationType(reverseListingTypeMap[data.listingType]);
    }
  }, []);

  const locationValue = {
    country: data.country,
    province: data.province,
    city: data.city,
    neighborhood: data.neighborhood,
    address: data.address,
    lat: data.lat,
    lng: data.lng,
  };

  const handleContinue = async () => {
    if (!data.propertyType || !operationType || isSaving) {
      return;
    }

    await saveStep1(operationType);
  };

  const isFormValid =
    operationType &&
    data.propertyType &&
    data.address &&
    data.lat !== null &&
    data.lng !== null;

  const continueHint =
    showValidation && !isFormValid
      ? "Seleccioná el tipo de operación, tipo de propiedad y una dirección en el mapa."
      : undefined;

  const handleContinueAttempt = () => {
    if (!isFormValid) {
      setShowValidation(true);
      return;
    }

    void handleContinue();
  };

  const stepTitle =
    data.publishMode === "edit" ? "Editar propiedad" : "Publicá tu propiedad";

  return (
    <PublishWizardLayout
      title={stepTitle}
      footer={
        <PublishWizardCTA
          label="Continuar"
          onClick={handleContinueAttempt}
          hint={continueHint}
          loading={isSaving}
        />
      }
    >
      <PublishOperationTypePicker
        value={operationType}
        onChange={setOperationType}
      />

      <PublishPropertyTypePicker
        value={data.propertyType}
        onChange={(propertyType) => updateData({ propertyType })}
      />

      <div>
        <h3
          style={{
            margin: "0 0 14px",
            fontSize: 16,
            fontWeight: 700,
            color: "#1a1a1a",
            fontFamily: "'Sora', sans-serif",
          }}
        >
          Dirección
        </h3>
        <PublishLocationPicker
          value={locationValue}
          onChange={(nextLocation) => updateData(nextLocation)}
        />
      </div>
    </PublishWizardLayout>
  );
}
