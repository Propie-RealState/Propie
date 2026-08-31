import { uploadMultipart } from "../../../../lib/api";

/**
 * Upload an avatar file to the backend via multipart.
 * The backend processes it with sharp (256×256 WebP) and stores it in Supabase.
 * Returns the new public URL stored in profiles.avatar_url.
 */
export async function uploadAvatar(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const data = await uploadMultipart<{ success: boolean; avatarUrl: string }>(
    "/profile/me/avatar",
    formData,
  );

  return data.avatarUrl;
}
