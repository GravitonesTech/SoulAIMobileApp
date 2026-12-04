/**
 * Settings the team controls from the admin panel (GET /users/app-config): feature switches, the
 * minimum app version, maintenance mode and an announcement. If the request fails everything
 * stays ON, so a server hiccup never locks anyone out.
 */
import { apiClient } from "@/utils/api";
import Constants from "expo-constants";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

export type AppConfig = {
  feature_flags?: Record<string, boolean> | null;
  app_versions?: { ios_min?: string; ios_latest?: string; android_min?: string; android_latest?: string; ios_url?: string; android_url?: string } | null;
  maintenance?: { on?: boolean; message?: string } | null;
  announcement?: { active?: boolean; id?: string; title?: string; body?: string } | null;
};

let config: AppConfig = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const appConfig = {
  get: () => config,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  async refresh() {
    const res = await apiClient.get<AppConfig>("/users/app-config", { showToastOnError: false });
    if (res.success && res.data) {
      config = res.data;
      emit();
    }
  },
  /** True unless the team switched this feature off. */
  flag(name: string): boolean {
    return config.feature_flags?.[name] !== false;
  },
};

export function useAppConfig(): AppConfig {
  return useSyncExternalStore(appConfig.subscribe, appConfig.get, appConfig.get);
}

/** -1, 0 or 1 comparing dotted versions like "1.0.10" and "1.1". */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

export const installedVersion = (): string => Constants.expoConfig?.version ?? "0.0.0";

export function updateInfo(c: AppConfig): { required: boolean; url?: string } {
  const v = c.app_versions;
  if (!v) return { required: false };
  const min = Platform.OS === "ios" ? v.ios_min : v.android_min;
  const url = Platform.OS === "ios" ? v.ios_url : v.android_url;
  return { required: !!min && compareVersions(installedVersion(), min) < 0, url };
}
