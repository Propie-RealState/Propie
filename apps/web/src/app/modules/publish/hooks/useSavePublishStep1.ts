import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProperty } from "../services/create-property";
import { updatePropertyBasic } from "../services/updatePropertyBasic";
import { updatePropertyLocation } from "../services/update-property-location";
import type {
  PropertyPublishData,
  WizardOperationType,
} from "../types/property-publish.types";
import type { PropertyOperationType } from "../../properties/types/property-primitives";
import { showToast } from "../../../../lib/toast";
import { getApiErrorMessage } from "../../../../lib/api-error-message";

const listingTypeMap = {
  venta: "SALE",
  alquiler: "RENT",
  temporario: "TEMPORARY",
} as const satisfies Record<WizardOperationType, PropertyOperationType>;

type UseSavePublishStep1Args = {
  data: PropertyPublishData;
  updateData: (values: Partial<PropertyPublishData>) => void;
  nextPath: string | null;
};

export function useSavePublishStep1({
  data,
  updateData,
  nextPath,
}: UseSavePublishStep1Args) {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);

  const persistLocationForProperty = async (propertyId: string) => {
    if (!data.address || data.lat === null || data.lng === null) {
      return;
    }

    await updatePropertyLocation(propertyId, {
      country: data.country || "Argentina",
      province: data.province || "Cordoba",
      city: data.city || "Cordoba",
      neighborhood: data.neighborhood || "Centro",
      address: data.address,
      lat: data.lat,
      lng: data.lng,
    });
  };

  const saveStep1 = async (operationType: WizardOperationType) => {
    if (!data.propertyType || isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      const mappedListingType = listingTypeMap[operationType];

      const basicPayload = {
        title: data.title ?? "",
        description: data.description ?? "",
        price: Number(data.price ?? 0),
        currency: data.currency ?? "USD",
        bedrooms: Number(data.bedrooms ?? 0),
        bathrooms: Number(data.bathrooms ?? 0),
        areaM2: Number(data.areaM2 ?? 0),
        propertyType: data.propertyType,
        operationType: mappedListingType,
      };

      const contextUpdate = {
        propertyType: data.propertyType,
        listingType: mappedListingType,
      };

      const isEditMode =
        data.publishMode === "edit" && Boolean(data.propertyId);

      if (isEditMode) {
        await updatePropertyBasic(data.propertyId!, basicPayload);
        await persistLocationForProperty(data.propertyId!);
        updateData(contextUpdate);
        if (nextPath) {
          navigate(nextPath);
        }
        return;
      }

      if (data.propertyId) {
        await updatePropertyBasic(data.propertyId, basicPayload);
        await persistLocationForProperty(data.propertyId);
        updateData(contextUpdate);
        if (nextPath) {
          navigate(nextPath);
        }
        return;
      }

      const result = await createProperty({
        propertyType: data.propertyType,
        listingType: mappedListingType,
      });

      updateData({
        ...contextUpdate,
        propertyId: result.propertyId,
        publishMode: "create",
      });

      await persistLocationForProperty(result.propertyId);

      if (nextPath) {
        navigate(nextPath);
      }
    } catch (error) {
      console.error("Create property failed", error);
      showToast(
        getApiErrorMessage(
          error,
          "No pudimos guardar la propiedad. Intentá de nuevo.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return { isSaving, saveStep1 };
}
