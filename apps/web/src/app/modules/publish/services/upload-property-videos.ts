import { uploadMultipart } from "../../../../lib/api";
import type { RawMediaSource } from "../../../../lib/media/media-asset";

export async function uploadPropertyVideos(
  propertyId: string,
  files: File[],
): Promise<{ videos: RawMediaSource["videos"] }> {
  const formData = new FormData();

  for (const file of files) {
    formData.append("files", file);
  }

  return uploadMultipart<{ videos: RawMediaSource["videos"] }>(
    `/properties/${propertyId}/videos`,
    formData,
  );
}
