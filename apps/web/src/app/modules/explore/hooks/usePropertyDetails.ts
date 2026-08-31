import { useEffect, useState } from "react";
import { getPropertyById } from "../services/property-details.service";
import type { MappedPropertyDetails } from "../mappers/property-details.mapper";

export function usePropertyDetails(propertyId: string | undefined) {
  const [property, setProperty] = useState<MappedPropertyDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProperty() {
      if (!propertyId) {
        return;
      }

      setIsLoading(true);
      try {
        const data = await getPropertyById(propertyId);
        setProperty(data);
      } catch (error) {
        console.error("Error loading property:", error);
        setProperty(null);
      } finally {
        setIsLoading(false);
      }
    }

    void loadProperty();
  }, [propertyId]);

  return { property, isLoading };
}
