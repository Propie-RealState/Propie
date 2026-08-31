import { useCallback } from "react";

import { usePropertyPublish } from "../app/modules/publish/context/PropertyPublishContext";

/** Resets publish wizard to a fresh create session (footer / my-properties entry). */
export function useStartCreatePublish() {
  const { startCreatePublish } = usePropertyPublish();

  return useCallback(() => {
    startCreatePublish();
  }, [startCreatePublish]);
}
