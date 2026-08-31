import { useEffect, useState } from "react";

import {
  getNotifications,
  type NotificationItem,
} from "../services/notifications.service";
import { excludePropertyConversationNotifications } from "../utils/notification-filters";

export function useNotificationBellPreview(userId: string | undefined, open: boolean) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !userId) {
      return;
    }

    let cancelled = false;

    async function loadPreview() {
      setLoading(true);

      try {
        const response = await getNotifications({
          limit: 5,
          unreadOnly: true,
        });

        if (!cancelled) {
          setItems(excludePropertyConversationNotifications(response.items));
        }
      } catch {
        if (!cancelled) {
          setItems([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  return { items, loading };
}
