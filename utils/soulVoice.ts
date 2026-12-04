/**
 * A voice call with Soul over xAI's realtime voice API (Grok).
 *
 * 1. Our backend mints a short-lived client secret and returns Soul's voice instructions and the
 *    user's context. Both are cached in the local database (voiceStore) together with notes from
 *    recent calls, so Soul starts every call knowing the person.
 * 2. The phone opens the WebSocket to xAI with that secret (the xAI key never leaves the server),
 *    streams 16 kHz PCM from the mic (echo-cancelled by expo-two-way-audio) and plays Soul's audio.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/utils/api";
import { voiceStore, VoiceLine } from "@/utils/voiceStore";
import {
  addExpoTwoWayAudioEventListener,
  initialize,
  playPCMData,
  requestMicrophonePermissionsAsync,
  tearDown,
  toggleRecording,
} from "@speechmatics/expo-two-way-audio";

export type VoiceStatus = "connecting" | "listening" | "speaking" | "ended" | "error";

type SessionData = {
  client_secret: string;
  url: string;
  voice: string;
  instructions: string;
  user_context: string;
  tools?: any[];
};

/** Cards a tool asked to show on the call screen. */
export type VoiceDisplay = {
  therapist_matches: any[];
  reminders_set: any[];
  sessions_shown: any[];
  sound: any | null;
};

type Callbacks = {
  onStatus: (s: VoiceStatus) => void;
  onLines: (lines: VoiceLine[]) => void;
  onError: (message: string) => void;
  onDisplay?: (d: VoiceDisplay) => void;
};

const SAMPLE_RATE = 16000;

function toBase64(bytes: Uint8Array) {
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + step)));
  }
  return btoa(bin);
}

function fromBase64(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export class SoulVoiceCall {
  private ws: WebSocket | null = null;
  private subs: { remove: () => void }[] = [];
  private lines: VoiceLine[] = [];
  private muted = false;
  private ended = false;
  private dropAudio = false;
  private startedAt = new Date();
  private callId = String(this.startedAt.getTime());
  private saveTimer: ReturnType<typeof setInterval> | null = null;
  private status: VoiceStatus = "connecting";

  constructor(private userKey: string, private cb: Callbacks) {}

  async start() {
    this.setStatus("connecting");
    const perm = await requestMicrophonePermissionsAsync();
    if (!perm.granted) {
      this.fail("Soul needs the microphone for a voice call. You can allow it in Settings.");
      return;
    }

    // Context: fresh from the server when possible, else the copy in the local database.
    let session: SessionData | null = null;
    const res = await apiClient.post<SessionData>(ENDPOINTS.chat.voiceSession, {
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (res.success && res.data?.client_secret) {
      session = res.data;
      voiceStore.saveContext(this.userKey, session.user_context || "", session.instructions).catch(() => {});
    }
    if (!session) {
      this.fail(res.message || "Couldn't reach Soul. Please check your connection and try again.");
      return;
    }
    if (this.ended) return;

    const cached = !session.user_context ? await voiceStore.getContext(this.userKey) : null;
    const context = session.user_context || cached?.context || "";
    const callNotes = await voiceStore.recentCallNotes(this.userKey).catch(() => "");
    const instructions = [session.instructions, context, callNotes].filter(Boolean).join("\n\n");

    await initialize();
    // Save the call every minute, so it isn't lost if the app is closed mid-call.
    this.saveTimer = setInterval(() => {
      const secs = (Date.now() - this.startedAt.getTime()) / 1000;
      voiceStore.saveCall(this.userKey, this.callId, this.startedAt, secs, this.lines).catch(() => {});
    }, 60_000);
    this.subs.push(
      addExpoTwoWayAudioEventListener("onMicrophoneData", (ev) => {
        if (this.muted || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
        this.ws.send(JSON.stringify({ type: "input_audio_buffer.append", audio: toBase64(ev.data) }));
      }),
    );

    // React Native's WebSocket takes protocols as the second argument; xAI reads the secret from it.
    const ws = new WebSocket(session.url, [`xai-client-secret.${session.client_secret}`]);
    this.ws = ws;
    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: "session.update",
          session: {
            instructions,
            voice: session!.voice,
            turn_detection: { type: "server_vad" },
            tools: session!.tools ?? [],
            audio: {
              input: { format: { type: "audio/pcm", rate: SAMPLE_RATE } },
              output: { format: { type: "audio/pcm", rate: SAMPLE_RATE } },
            },
          },
        }),
      );
    };
    ws.onmessage = (e) => this.handle(e.data);
    ws.onerror = () => {
      if (!this.ended) this.fail("The call dropped. Please try again.");
    };
    ws.onclose = () => {
      if (!this.ended) this.end();
    };
  }

  private handle(raw: unknown) {
    if (typeof raw !== "string") return;
    let ev: any;
    try {
      ev = JSON.parse(raw);
    } catch {
      return;
    }
    switch (ev.type) {
      case "session.updated":
        if (this.status === "connecting") {
          toggleRecording(true);
          this.setStatus("listening");
          // Soul says hello first.
          this.ws?.send(JSON.stringify({ type: "response.create" }));
          // Ask for a transcript of what they say (for captions and memory). Sent on its own so a
          // rejected option can't break the main session settings.
          this.ws?.send(
            JSON.stringify({
              type: "session.update",
              session: { audio: { input: { transcription: { model: "grok-transcribe" } } } },
            }),
          );
        }
        break;
      case "response.created":
        this.dropAudio = false;
        this.responseActive = true;
        break;
      case "response.function_call_arguments.done":
        this.runTool(ev.name, ev.call_id, ev.arguments);
        break;
      case "response.output_audio.delta":
      case "response.audio.delta":
        if (!this.dropAudio && ev.delta) {
          playPCMData(fromBase64(ev.delta));
          this.setStatus("speaking");
        }
        break;
      case "response.output_audio_transcript.delta":
      case "response.audio_transcript.delta":
        if (ev.delta) this.appendSoul(ev.delta);
        break;
      case "response.done":
        this.responseActive = false;
        this.closeSoulLine();
        this.setStatus("listening");
        this.maybeContinue();
        break;
      case "input_audio_buffer.speech_started":
        // They started talking over Soul: stop what's playing and skip the rest of that reply.
        if (this.status === "speaking") {
          this.dropAudio = true;
          this.resetPlayer();
        }
        this.setStatus("listening");
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (ev.transcript?.trim()) this.addLine({ who: "user", text: ev.transcript.trim() });
        break;
      case "error":
        console.warn("[voice] server error", ev.error ?? ev);
        break;
    }
  }

  // Tool calls: run each through our backend, hand the result back to Grok, then let it answer.
  private responseActive = false;
  private pendingTools = 0;
  private toolsDone = false;

  private async runTool(name: string, callId: string, args: unknown) {
    if (!name || !callId) return;
    this.pendingTools++;
    let output = JSON.stringify({ error: "tool failed" });
    try {
      const res = await apiClient.post<{ output: string; display: VoiceDisplay }>(
        ENDPOINTS.chat.voiceTool,
        { name, arguments: args ?? {} },
        { showToastOnError: false },
      );
      if (res.success && res.data) {
        output = res.data.output;
        const d = res.data.display;
        if (d && (d.therapist_matches?.length || d.reminders_set?.length || d.sessions_shown?.length || d.sound)) {
          this.cb.onDisplay?.(d);
        }
      }
    } catch {}
    if (!this.ended && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output } }));
    }
    this.pendingTools--;
    this.toolsDone = true;
    this.maybeContinue();
  }

  private maybeContinue() {
    if (this.toolsDone && this.pendingTools === 0 && !this.responseActive && !this.ended) {
      this.toolsDone = false;
      this.ws?.send(JSON.stringify({ type: "response.create" }));
    }
  }

  private soulOpen = false;
  private appendSoul(text: string) {
    const last = this.lines[this.lines.length - 1];
    if (this.soulOpen && last?.who === "soul") {
      last.text += text;
      this.cb.onLines([...this.lines]);
    } else {
      this.soulOpen = true;
      this.addLine({ who: "soul", text });
    }
  }
  private closeSoulLine() {
    this.soulOpen = false;
  }
  private addLine(l: VoiceLine) {
    if (l.who === "user") this.soulOpen = false;
    this.lines.push(l);
    this.cb.onLines([...this.lines]);
  }

  private async resetPlayer() {
    try {
      tearDown();
      await initialize();
      if (!this.muted && !this.ended) toggleRecording(true);
    } catch {}
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      toggleRecording(!m);
    } catch {}
  }

  private setStatus(s: VoiceStatus) {
    if (this.status === s || this.ended) return;
    this.status = s;
    this.cb.onStatus(s);
  }

  private fail(message: string) {
    this.cb.onError(message);
    this.status = "error";
    this.cb.onStatus("error");
    this.cleanup();
  }

  async end() {
    if (this.ended) return;
    const duration = (Date.now() - this.startedAt.getTime()) / 1000;
    this.cleanup();
    this.cb.onStatus("ended");
    await voiceStore.saveCall(this.userKey, this.callId, this.startedAt, duration, this.lines).catch(() => {});
    await sendCallToMemory(this.callId, this.lines);
  }

  private cleanup() {
    this.ended = true;
    if (this.saveTimer) clearInterval(this.saveTimer);
    this.saveTimer = null;
    this.subs.forEach((s) => s.remove());
    this.subs = [];
    try {
      this.ws?.close();
    } catch {}
    this.ws = null;
    try {
      toggleRecording(false);
      tearDown();
    } catch {}
  }
}


/** Let Soul remember a call in chat too (the server keeps notes and a summary, not the transcript). */
async function sendCallToMemory(callId: string, lines: VoiceLine[]) {
  if (lines.filter((l) => l.who === "user").length < 2) {
    await voiceStore.markSent(callId).catch(() => {});
    return;
  }
  const res = await apiClient
    .post(ENDPOINTS.chat.voiceTranscript, { call_id: callId, lines: lines.slice(-80) }, { showToastOnError: false })
    .catch(() => null);
  if (res?.success) await voiceStore.markSent(callId).catch(() => {});
}

/** Send calls that never reached the server (app closed mid-call, or offline). Safe to call often. */
export async function syncUnsentCalls(userKey: string) {
  try {
    const calls = await voiceStore.recentCalls(userKey, 10);
    for (const c of calls) {
      if (!c.sent) await sendCallToMemory(c.callId, c.lines);
    }
  } catch {}
}
