/**
 * Client for the Soul chat extras: feedback, saved notes, mood before/after,
 * "check on me later" and sharing a chat summary with a therapist.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/utils/api";

const quiet = { showToastOnError: false };

export type ExerciseKind = "grounding" | "breathing";

export interface SavedNote {
  id: number;
  text: string;
  session_id?: string | null;
  created_at: string;
}

export interface SoulMemoryData {
  enabled: boolean;
  profile: string;
  updated_at: string | null;
  summaries: { session_id: string; kind: "chat" | "voice"; summary: string; updated_at: string }[];
}

export interface ReviewNotice {
  version: string;
  decided: boolean;
  allowed: boolean | null;
  decided_at: string | null;
  retention_days: number;
}

export const soulChat = {
  getReviewNotice() {
    return apiClient.get<ReviewNotice>(ENDPOINTS.chat.reviewNotice, quiet);
  },
  setReviewAllowed(allowed: boolean) {
    return apiClient.put<ReviewNotice>(ENDPOINTS.chat.reviewNotice, { allowed }, quiet);
  },
  /** Fire-and-forget: Soul updates what it remembers from this chat (server ignores tiny chats). */
  refreshMemory(sessionId: string) {
    return apiClient.post(ENDPOINTS.chat.memoryRefresh, { session_id: sessionId }, quiet);
  },
  getMemory() {
    return apiClient.get<SoulMemoryData>(ENDPOINTS.chat.memory, quiet);
  },
  updateMemory(body: { profile?: string; enabled?: boolean }) {
    return apiClient.put<SoulMemoryData>(ENDPOINTS.chat.memory, body, quiet);
  },
  forgetAll() {
    return apiClient.delete<SoulMemoryData>(ENDPOINTS.chat.memory, quiet);
  },
  forgetConversation(sessionId: string) {
    return apiClient.delete<SoulMemoryData>(ENDPOINTS.chat.memoryConversation(sessionId), quiet);
  },
  feedback(sessionId: string, turnIndex: number, rating: "up" | "down", reason?: string) {
    return apiClient.post(ENDPOINTS.chat.feedback, { session_id: sessionId, turn_index: turnIndex, rating, reason }, quiet);
  },

  saveNote(text: string, sessionId?: string) {
    return apiClient.post<SavedNote>(ENDPOINTS.users.savedNotes, { text, session_id: sessionId || null }, quiet);
  },
  listNotes() {
    return apiClient.get<SavedNote[]>(ENDPOINTS.users.savedNotes, quiet);
  },
  deleteNote(id: number) {
    return apiClient.delete(ENDPOINTS.users.savedNote(id), quiet);
  },

  saveMood(score: number, stage: "before" | "after", sessionId?: string) {
    return apiClient.post(ENDPOINTS.users.moodChecks, { score, stage, session_id: sessionId || null }, quiet);
  },
  async moodForSession(sessionId: string): Promise<{ before?: number; after?: number }> {
    const res = await apiClient.get<{ score: number; stage: string | null }[]>(
      `${ENDPOINTS.users.moodChecks}?session_id=${encodeURIComponent(sessionId)}`,
      quiet,
    );
    const out: { before?: number; after?: number } = {};
    (res.data ?? []).forEach((m) => {
      if (m.stage === "before" && out.before === undefined) out.before = m.score;
      if (m.stage === "after" && out.after === undefined) out.after = m.score;
    });
    return out;
  },

  /** time = "HH:MM" local, or inMinutes. Returns the server's friendly label, e.g. "9:00 PM". */
  async scheduleCheckin(opts: { time?: string; inMinutes?: number; sessionId?: string }) {
    let timezone = "Asia/Kolkata";
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || timezone;
    } catch {}
    return apiClient.post<{ local_label: string }>(
      ENDPOINTS.users.checkins,
      { time: opts.time, in_minutes: opts.inMinutes, timezone, session_id: opts.sessionId || null },
      quiet,
    );
  },

  summary(sessionId: string) {
    return apiClient.post<{ summary: string }>(ENDPOINTS.chat.summary(sessionId), {}, quiet);
  },
  addToSession(appointmentId: number, text: string) {
    return apiClient.post(ENDPOINTS.users.clientNote(appointmentId), { text }, quiet);
  },
};
