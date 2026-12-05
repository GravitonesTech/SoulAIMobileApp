/**
 * Tells the server when the app is in front and when a notification was tapped.
 * The notification engine uses this to stay quiet while someone is already here, to back off when pushes
 * are ignored, and to report open rates. Everything here is best effort and never shows an error.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/utils/api";
import { storage } from "@/utils/storage";
import { AppState } from "react-native";

let lastOpenPing = 0;
const PING_EVERY_MS = 5 * 60 * 1000;

const deviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
};

export async function reportOpen(force = false) {
  if (!force && Date.now() - lastOpenPing < PING_EVERY_MS) return;
  try {
    if (!(await storage.getAccessToken())) return;
    lastOpenPing = Date.now();
    await apiClient.post(ENDPOINTS.users.notifOpen, { tz: deviceTimezone() });
  } catch {
    /* best effort */
  }
}

/** Call with a notification's data payload. Only pushes from the engine carry a log_id. */
export function reportNotifEvent(data: any, event: "opened" | "acted" | "dismissed") {
  const id = Number(data?.log_id);
  if (!id) return;
  apiClient.post(ENDPOINTS.users.notifEvent, { log_id: id, event }).catch(() => {});
}

/** Ping when the app starts and each time it comes back to the front. Returns a stop function. */
export function startOpenTracking() {
  reportOpen(true);
  const sub = AppState.addEventListener("change", (s) => {
    if (s === "active") reportOpen();
  });
  return () => sub.remove();
}
