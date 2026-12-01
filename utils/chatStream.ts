import { API_BASE_URL } from "@/constants/Config";
import { storage } from "@/utils/storage";
import { fetch as expoFetch } from "expo/fetch";

/** Thrown when streaming can't be used, so the caller should fall back to the regular POST /chat. */
export class StreamUnavailableError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "StreamUnavailableError";
  }
}

export interface ChatStreamBody {
  session_id: string;
  user_input: string;
  selected_model?: string;
  selected_therapy?: string;
}

/**
 * POST /chat/chat/stream — the AI reply arrives as Server-Sent Events.
 * Calls `onDelta` with each visible chunk and resolves with the final ChatResponse
 * (the same shape POST /chat returns). Control tags are filtered server-side.
 */
export async function streamChat(
  body: ChatStreamBody,
  { onDelta, signal }: { onDelta: (text: string) => void; signal?: AbortSignal },
): Promise<any> {
  const token = await storage.getAccessToken();
  const res = await expoFetch(`${API_BASE_URL}/chat/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    // 401 (token refresh), 404 (older server) etc. are handled by the regular axios path.
    throw new StreamUnavailableError(`stream HTTP ${res.status}`, res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const line = raw.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;

      let event: any;
      try {
        event = JSON.parse(line.slice(6));
      } catch {
        continue;
      }
      if (event.type === "delta" && event.text) onDelta(event.text);
      else if (event.type === "done") return event.data;
      else if (event.type === "error") throw new Error(event.message || "Stream error");
    }
  }
  throw new Error("Stream ended unexpectedly");
}
