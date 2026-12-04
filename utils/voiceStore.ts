/**
 * Local database (SQLite, on the phone) for voice calls with Soul.
 *
 *  - voice_context: the latest "ABOUT THIS PERSON" block and voice instructions from the server, so
 *    a call can start with full context even if the context request is slow or fails.
 *  - voice_calls: a short record of recent calls (what the person said), so Soul remembers the last
 *    few calls. Kept on the device only; the oldest calls are pruned.
 */
import * as SQLite from "expo-sqlite";

export type VoiceLine = { who: "user" | "soul"; text: string };
export type VoiceCallRecord = { id: number; callId: string; startedAt: string; durationSec: number; lines: VoiceLine[]; sent: boolean };

const KEEP_CALLS = 10;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const d = await SQLite.openDatabaseAsync("soul_voice.db");
      await d.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS voice_context (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          user_key TEXT NOT NULL,
          context TEXT NOT NULL,
          instructions TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS voice_calls (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_key TEXT NOT NULL,
          started_at TEXT NOT NULL,
          duration_sec INTEGER NOT NULL,
          lines TEXT NOT NULL
        );
      `);
      // Added later: a stable call id (to save during the call) and whether the server has it.
      for (const sql of [
        "ALTER TABLE voice_calls ADD COLUMN call_id TEXT",
        "ALTER TABLE voice_calls ADD COLUMN sent INTEGER NOT NULL DEFAULT 0",
      ]) {
        try {
          await d.execAsync(sql);
        } catch {}
      }
      await d.execAsync("CREATE UNIQUE INDEX IF NOT EXISTS ix_voice_calls_call_id ON voice_calls(call_id)");
      return d;
    })();
  }
  return dbPromise;
}

export const voiceStore = {
  async saveContext(userKey: string, context: string, instructions: string) {
    const d = await db();
    await d.runAsync(
      `INSERT INTO voice_context (id, user_key, context, instructions, updated_at) VALUES (1, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET user_key = excluded.user_key, context = excluded.context,
         instructions = excluded.instructions, updated_at = excluded.updated_at`,
      userKey,
      context,
      instructions,
      new Date().toISOString(),
    );
  },

  async getContext(userKey: string): Promise<{ context: string; instructions: string } | null> {
    const d = await db();
    const row = await d.getFirstAsync<{ context: string; instructions: string }>(
      "SELECT context, instructions FROM voice_context WHERE id = 1 AND user_key = ?",
      userKey,
    );
    return row ?? null;
  },

  /** Save (or update) a call; called every minute during the call and once at the end. */
  async saveCall(userKey: string, callId: string, startedAt: Date, durationSec: number, lines: VoiceLine[]) {
    const kept = lines.filter((l) => l.text.trim()).slice(-40);
    if (!kept.length) return;
    const d = await db();
    await d.runAsync(
      `INSERT INTO voice_calls (user_key, call_id, started_at, duration_sec, lines, sent) VALUES (?, ?, ?, ?, ?, 0)
       ON CONFLICT(call_id) DO UPDATE SET duration_sec = excluded.duration_sec, lines = excluded.lines`,
      userKey,
      callId,
      startedAt.toISOString(),
      Math.round(durationSec),
      JSON.stringify(kept),
    );
    await d.runAsync(
      `DELETE FROM voice_calls WHERE user_key = ? AND id NOT IN
        (SELECT id FROM voice_calls WHERE user_key = ? ORDER BY id DESC LIMIT ?)`,
      userKey,
      userKey,
      KEEP_CALLS,
    );
  },

  async recentCalls(userKey: string, limit = 3): Promise<VoiceCallRecord[]> {
    const d = await db();
    const rows = await d.getAllAsync<{ id: number; call_id: string | null; started_at: string; duration_sec: number; lines: string; sent: number }>(
      "SELECT id, call_id, started_at, duration_sec, lines, sent FROM voice_calls WHERE user_key = ? ORDER BY id DESC LIMIT ?",
      userKey,
      limit,
    );
    return rows.map((r) => {
      let lines: VoiceLine[] = [];
      try {
        lines = JSON.parse(r.lines);
      } catch {}
      return { id: r.id, callId: r.call_id || String(r.id), startedAt: r.started_at, durationSec: r.duration_sec, lines, sent: !!r.sent };
    });
  },

  async markSent(callId: string) {
    const d = await db();
    await d.runAsync("UPDATE voice_calls SET sent = 1 WHERE call_id = ?", callId);
  },

  async deleteCall(callId: string) {
    const d = await db();
    await d.runAsync("DELETE FROM voice_calls WHERE call_id = ?", callId);
  },

  /** A few lines about recent calls for Soul's instructions (what the person said, newest first). */
  async recentCallNotes(userKey: string): Promise<string> {
    const calls = await this.recentCalls(userKey, 3);
    if (!calls.length) return "";
    const notes = calls.map((c) => {
      const d = new Date(c.startedAt);
      const said = c.lines
        .filter((l) => l.who === "user")
        .map((l) => l.text.trim())
        .join(" ")
        .slice(0, 400);
      return `- Call on ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}: they said "${said}"`;
    });
    return `RECENT VOICE CALLS WITH YOU (from this phone)\n${notes.join("\n")}`;
  },

  async clear() {
    const d = await db();
    await d.execAsync("DELETE FROM voice_calls; DELETE FROM voice_context;");
  },
};
