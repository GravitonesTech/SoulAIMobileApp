/**
 * Local copy of the user's chats (SQLite on the phone). The server stays the source of truth;
 * this makes chats open instantly, keeps them readable offline, and holds messages typed with no
 * connection (the outbox) until they can be sent.
 *
 *  - chat_list:      the conversation list, as last fetched
 *  - chat_messages:  each conversation's messages, as last shown
 *  - chat_outbox:    messages waiting to be sent (oldest first)
 */
import * as SQLite from "expo-sqlite";

export type OutboxItem = { id: number; sessionId: string; text: string; therapy: string; createdAt: number };

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const d = await SQLite.openDatabaseAsync("soul_chats.db");
      await d.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS chat_list (
          user_key TEXT PRIMARY KEY,
          sessions TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS chat_messages (
          session_id TEXT PRIMARY KEY,
          user_key TEXT NOT NULL,
          messages TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS chat_outbox (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_key TEXT NOT NULL,
          session_id TEXT NOT NULL,
          text TEXT NOT NULL,
          therapy TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        );
      `);
      return d;
    })();
  }
  return dbPromise;
}

/** Keep only what's needed to redraw a chat (no animation flags). */
function slim(messages: any[]) {
  return messages
    .filter((m) => m && m.id !== "greeting-typing" && (m.text || m.recommendedSound || m.therapistMatches?.length))
    .slice(-200)
    .map((m) => ({ ...m, shouldAnimate: false }));
}

export const chatCache = {
  async getList(userKey: string): Promise<any[] | null> {
    try {
      const d = await db();
      const row = await d.getFirstAsync<{ sessions: string }>("SELECT sessions FROM chat_list WHERE user_key = ?", userKey);
      return row ? JSON.parse(row.sessions) : null;
    } catch {
      return null;
    }
  },

  async saveList(userKey: string, sessions: any[]) {
    try {
      const d = await db();
      await d.runAsync(
        `INSERT INTO chat_list (user_key, sessions, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_key) DO UPDATE SET sessions = excluded.sessions, updated_at = excluded.updated_at`,
        userKey,
        JSON.stringify(sessions.slice(0, 200)),
        Date.now(),
      );
    } catch {}
  },

  async getMessages(sessionId: string): Promise<any[] | null> {
    try {
      const d = await db();
      const row = await d.getFirstAsync<{ messages: string }>("SELECT messages FROM chat_messages WHERE session_id = ?", sessionId);
      return row ? JSON.parse(row.messages) : null;
    } catch {
      return null;
    }
  },

  async saveMessages(userKey: string, sessionId: string, messages: any[]) {
    if (!sessionId) return;
    try {
      const d = await db();
      await d.runAsync(
        `INSERT INTO chat_messages (session_id, user_key, messages, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET messages = excluded.messages, updated_at = excluded.updated_at`,
        sessionId,
        userKey,
        JSON.stringify(slim(messages)),
        Date.now(),
      );
    } catch {}
  },

  async removeSession(sessionId: string) {
    try {
      const d = await db();
      await d.runAsync("DELETE FROM chat_messages WHERE session_id = ?", sessionId);
      await d.runAsync("DELETE FROM chat_outbox WHERE session_id = ?", sessionId);
    } catch {}
  },

  async clearUser(userKey: string) {
    try {
      const d = await db();
      await d.runAsync("DELETE FROM chat_messages WHERE user_key = ?", userKey);
      await d.runAsync("DELETE FROM chat_list WHERE user_key = ?", userKey);
      await d.runAsync("DELETE FROM chat_outbox WHERE user_key = ?", userKey);
    } catch {}
  },

  // ── Outbox ──────────────────────────────────────────────────────────────
  async queue(userKey: string, sessionId: string, text: string, therapy: string) {
    const d = await db();
    await d.runAsync(
      "INSERT INTO chat_outbox (user_key, session_id, text, therapy, created_at) VALUES (?, ?, ?, ?, ?)",
      userKey,
      sessionId,
      text,
      therapy,
      Date.now(),
    );
  },

  async pending(userKey: string, sessionId?: string): Promise<OutboxItem[]> {
    try {
      const d = await db();
      const rows = await d.getAllAsync<{ id: number; session_id: string; text: string; therapy: string; created_at: number }>(
        sessionId
          ? "SELECT * FROM chat_outbox WHERE user_key = ? AND session_id = ? ORDER BY id"
          : "SELECT * FROM chat_outbox WHERE user_key = ? ORDER BY id",
        ...(sessionId ? [userKey, sessionId] : [userKey]),
      );
      return rows.map((r) => ({ id: r.id, sessionId: r.session_id, text: r.text, therapy: r.therapy, createdAt: r.created_at }));
    } catch {
      return [];
    }
  },

  async done(id: number) {
    try {
      const d = await db();
      await d.runAsync("DELETE FROM chat_outbox WHERE id = ?", id);
    } catch {}
  },
};
