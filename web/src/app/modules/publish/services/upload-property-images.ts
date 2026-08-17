import { uploadMultipart } from "../../../../lib/api";
import type { RawMediaSource } from "../../../../lib/media/media-asset";

export async function uploadPropertyImages(
  propertyId: string,
  files: File[],
): Promise<{ images: RawMediaSource["images"] }> {
  const formData = new FormData();

  for (const file of files) {
    formData.append("files", file);
  }

  return uploadMultipart<{ images: RawMediaSource["images"] }>(
    `/properties/${propertyId}/images`,
    formData,
  );
}
