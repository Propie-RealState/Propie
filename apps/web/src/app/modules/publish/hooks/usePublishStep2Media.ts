import type { DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { uploadPropertyImages } from "../services/upload-property-images";
import { uploadPropertyVideos } from "../services/upload-property-videos";
import { updatePropertyImageCover } from "../services/update-property-image-cover";
import { updatePropertyMediaOrder } from "../services/update-property-media-order";
import { deletePropertyImage } from "../services/delete-property-image";
import { deletePropertyVideo } from "../services/delete-property-video";
import { usePropertyMediaAssets } from "./usePropertyMediaAssets";
import { useMediaUploadQueue } from "../../../../lib/media/use-media-upload-queue";
import { showToast } from "../../../../lib/toast";
import { getApiErrorMessage } from "../../../../lib/api-error-message";

export function usePublishStep2Media(propertyId: string | null) {
  const {
    media: mediaItems,
    setMedia: setMediaItems,
    appendFromUpload,
    isLoading,
  } = usePropertyMediaAssets(propertyId);

  const {
    pending: pendingUploads,
    isUploading,
    enqueueFiles,
    retryUpload,
    dismissFailed,
  } = useMediaUploadQueue({
    propertyId,
    onUploaded: appendFromUpload,
    uploadImages: uploadPropertyImages,
    uploadVideos: uploadPropertyVideos,
  });

  const handleFileSelect = (
    files: FileList | null,
    type: "image" | "video",
  ) => {
    if (!files || !propertyId) {
      return;
    }

    enqueueFiles(Array.from(files), type);
  };

  const handleRemove = async (id: string) => {
    if (isUploading) {
      return;
    }

    const itemToRemove = mediaItems.find((item) => item.id === id);

    if (!itemToRemove || !propertyId) {
      return;
    }

    const previousItems = mediaItems;
    const updatedItems = mediaItems.filter((item) => item.id !== id);

    // Optimistically remove; revert only if the server rejects the delete.
    setMediaItems(updatedItems);

    try {
      if (itemToRemove.type === "image") {
        await deletePropertyImage(propertyId, id);
      } else {
        await deletePropertyVideo(propertyId, id);
      }

      // Deleting keeps the remaining display_order values (with a harmless gap),
      // so no full re-order request is needed here — only cover reassignment.
      if (itemToRemove.isCover && itemToRemove.type === "image") {
        const nextCover = updatedItems.find((item) => item.type === "image");

        if (nextCover?.id) {
          await updatePropertyImageCover(propertyId, nextCover.id);

          setMediaItems((prev) =>
            prev.map((item) => ({
              ...item,
              isCover: item.id === nextCover.id,
            })),
          );
        }
      }
    } catch (error) {
      console.error("Remove media failed", error);
      setMediaItems(previousItems);
      showToast(
        getApiErrorMessage(
          error,
          "No pudimos eliminar el archivo. Intentá de nuevo.",
        ),
      );
    }
  };

  const handleSetCover = async (imageId: string) => {
    if (isUploading || !propertyId) {
      return;
    }

    const previousItems = mediaItems;

    setMediaItems((prev) =>
      prev.map((item) => ({
        ...item,
        isCover: item.id === imageId,
      })),
    );

    try {
      await updatePropertyImageCover(propertyId, imageId);
    } catch (error) {
      console.error("Update cover failed", error);
      setMediaItems(previousItems);
      showToast(
        getApiErrorMessage(
          error,
          "No pudimos actualizar la portada. Intentá de nuevo.",
        ),
      );
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    if (isUploading) {
      return;
    }

    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = mediaItems.findIndex((item) => item.id === active.id);
    const newIndex = mediaItems.findIndex((item) => item.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const reordered = arrayMove(mediaItems, oldIndex, newIndex);
    const previousItems = mediaItems;

    setMediaItems(reordered);

    if (!propertyId) {
      return;
    }

    try {
      await updatePropertyMediaOrder(
        propertyId,
        reordered
          .filter((item) => item.id)
          .map((item) => ({
            id: item.id!,
            type: item.type,
          })),
      );
    } catch (error) {
      console.error("Update media order failed", error);
      setMediaItems(previousItems);
      showToast(
        getApiErrorMessage(
          error,
          "No pudimos reordenar los archivos. Intentá de nuevo.",
        ),
      );
    }
  };

  return {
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
  };
}
