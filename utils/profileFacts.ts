/** The user's profile, learned gradually (question cards + what Soul notices in chat). */
import { apiClient } from "@/utils/api";

export type FactType = "single" | "multi" | "text";
export type FactValue = string | string[];

export interface ProfileItem {
  key: string;
  label: string;
  question: string;
  why: string;
  type: FactType;
  options: string[];
  sensitivity: "normal" | "personal" | "sensitive";
  value: FactValue | null;
  source: "card" | "chat" | null;
  confirmed: boolean | null;
  updated_at: string | null;
}

export interface QuestionCardData extends ProfileItem {
  mode: "ask" | "confirm" | "refresh";
  prompt?: string;
}

export interface ProfileData {
  sensitive_opt_in: boolean;
  known: number;
  groups: { id: string; label: string; items: ProfileItem[] }[];
}

const base = "/users/wellness/profile";
const quiet = { showToastOnError: false };

export const profileFacts = {
  get: () => apiClient.get<ProfileData>(base, quiet),
  nextQuestion: (context: "today" | "after_chat" = "today") =>
    apiClient.get<QuestionCardData | null>(`${base}/next-question?context=${context}`, quiet),
  answer: (key: string, value: FactValue) => apiClient.put<ProfileItem>(`${base}/facts/${encodeURIComponent(key)}`, { value }, quiet),
  confirm: (key: string) => apiClient.post(`${base}/confirm/${encodeURIComponent(key)}`, {}, quiet),
  skip: (key: string) => apiClient.post(`${base}/skip/${encodeURIComponent(key)}`, {}, quiet),
  remove: (key: string) => apiClient.delete(`${base}/facts/${encodeURIComponent(key)}`, quiet),
  setSensitive: (on: boolean) => apiClient.put(`${base}/settings`, { sensitive_opt_in: on }, quiet),
};

export const showValue = (v: FactValue | null) => (v == null ? "" : Array.isArray(v) ? v.join(", ") : v);
