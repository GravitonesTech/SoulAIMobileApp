import { ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/utils/api";

/** Tiny pub/sub so screens (e.g. the Home bell badge) refresh when a push arrives in the foreground. */
type Listener = () => void;
const listeners = new Set<Listener>();

export const notificationEvents = {
  emit() {
    listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/** Unread count for the Home bell badge (personal notifications + admin broadcasts). */
export async function fetchUnreadCount(): Promise<number> {
  const res = await apiClient.get<{ unread_count: number }>(ENDPOINTS.users.notifications, {
    showToastOnError: false,
  });
  return res.success && res.data ? (res.data.unread_count ?? 0) : 0;
}
