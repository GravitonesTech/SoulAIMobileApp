import { appConfig } from "@/utils/appConfig";
import { TherapistMatch, TherapistMatches } from "@/components/chat/TherapistMatches";
import { ApproachPicker } from "@/components/chat/ApproachPicker";
import { chatCache } from "@/utils/chatCache";
import NetInfo from "@react-native-community/netinfo";
import { approachName } from "@/utils/therapyLabel";
import { SessionCard } from "@/components/therapist/UpcomingAppointments";
import { Therapy } from "@/types/therapy";
import { ReminderSetCard, SoulReminder } from "@/components/chat/SoulReminders";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatQuickActions } from "@/components/chat/ChatQuickActions";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { CheckInOffer } from "@/components/chat/CheckInOffer";
import { ExerciseCard } from "@/components/chat/ExerciseCard";
import { MoodAfterSheet, MoodScale } from "@/components/chat/MoodCheck";
import { ShareSummarySheet } from "@/components/chat/ShareSummarySheet";
import { SuggestionChips } from "@/components/chat/SuggestionChips";
import { ExerciseKind, soulChat } from "@/utils/soulChat";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette } from "@/constants/theme";
import { Illustration } from "@/components/illustrations";
import { useKeyboardVisibility } from "@/hooks/useKeyboardVisibility";
import { useAppSelector } from "@/store/hooks";
import { apiClient } from "@/utils/api";
import { normalize } from "@/utils/responsive";
import { StreamUnavailableError, streamChat } from "@/utils/chatStream";
import { haptics } from "@/utils/haptics";
import { toast } from "@/utils/toast";
import { isCancel } from "axios";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

const CHAT_STARTERS = [
  "I'm feeling anxious today",
  "I can't sleep",
  "I need to vent",
  "Help me calm down",
];

type RecommendedSound = {
  id: number;
  sound: string;
  short_name: string;
  description: string;
  image: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  shouldAnimate?: boolean;
  recommendedSound?: RecommendedSound | null;
  isHuman?: boolean;
  turnIndex?: number;
  rating?: "up" | "down" | null;
  suggestions?: string[];
  exercise?: ExerciseKind | null;
  offerCheckin?: boolean;
  therapistMatches?: TherapistMatch[];
  remindersSet?: SoulReminder[];
  /** Their upcoming therapy sessions, when Soul shows them. */
  sessionsShown?: any[];
  /** When it was sent (ms). Shown WhatsApp-style; drives the date separators. */
  at?: number;
  /** Typed while offline: waiting in the outbox to be sent. */
  pending?: boolean;
};

/** Extra fields the chat API returns with each reply. */
const extrasFrom = (d: any) => ({
  turnIndex: typeof d?.turn_index === "number" ? d.turn_index : undefined,
  suggestions: Array.isArray(d?.suggested_replies) ? d.suggested_replies : [],
  exercise: d?.exercise === "grounding" || d?.exercise === "breathing" ? d.exercise : null,
  offerCheckin: !!d?.offer_checkin,
  therapistMatches: Array.isArray(d?.therapist_matches) ? (d.therapist_matches as TherapistMatch[]) : [],
  remindersSet: Array.isArray(d?.reminders_set) ? (d.reminders_set as SoulReminder[]) : [],
  sessionsShown: Array.isArray(d?.sessions_shown) ? d.sessions_shown : [],
});

/** Server times are UTC; strings without an offset get one. */
const parseServerTime = (s?: string | null): number | undefined => {
  if (!s) return undefined;
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
  return isNaN(t) ? undefined : t;
};

/** Message time from its own stamp, or from an id like m-<ms>-a / sh-<ms>. */
const timeOf = (m: { at?: number; id: string }) => {
  if (m.at) return m.at;
  const n = Number(m.id.match(/(\d{12,})/)?.[1]);
  return n || undefined;
};

const clock = (t: number) =>
  new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s?([ap])\.?m\.?/i, (_, x) => ` ${x.toUpperCase()}M`);

/** "Today", "Yesterday", a weekday within the last week, else "12 Nov 2026". */
const dayLabel = (t: number) => {
  const d = new Date(t);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(d)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Timing that feels like a person on the other end:
 *  - readDelay: Soul "reads" your message first (then it shows as Seen and typing starts).
 *  - typingTime: a quick thumb-typist, ~10 characters a second, with natural variation, capped so
 *    nobody waits too long.
 */
const readDelay = (userText: string) => Math.min(2600, 700 + userText.length * 12) * (0.8 + Math.random() * 0.4);
const typingTime = (text: string) => {
  const jitter = 0.85 + Math.random() * 0.3;
  return Math.min(9000, Math.max(1600, (500 + text.length * 95) * jitter));
};

/**
 * Reveal a reply bubble by bubble after Soul has "read" the message. Typing shows while each
 * bubble is written, with a short pause in long ones, and a beat between bubbles.
 */
async function revealLikeTyping(
  parts: string[],
  readUntil: number,
  controller: AbortController,
  setTyping: (on: boolean) => void,
  show: (shownText: string, isLast: boolean) => void,
) {
  if (!parts.length) {
    show("", true);
    return;
  }
  const startTyping = Math.max(readUntil, Date.now());
  for (let i = 0; i < parts.length; i++) {
    const typeFor = typingTime(parts[i]);
    // First bubble: typing began when reading ended (the server time counts as typing time).
    const due = (i === 0 ? startTyping : Date.now()) + typeFor;
    if (i > 0) {
      setTyping(false);
      await wait(500 + Math.random() * 700); // a beat before the next text
      setTyping(true);
    }
    if (typeFor > 5000 && Math.random() < 0.5) {
      // People pause while typing a longer message.
      await wait(Math.max(0, due - Date.now()) * 0.5);
      setTyping(false);
      await wait(700 + Math.random() * 600);
      setTyping(true);
    }
    const left = due - Date.now();
    if (left > 0) await wait(left);
    if (controller.signal.aborted) return;
    setTyping(false);
    haptics.light();
    show(parts.slice(0, i + 1).join("\n\n"), i === parts.length - 1);
  }
}

/** embedded: rendered by the Talk tab, which always opens straight into a fresh chat. */
export default function ChatScreen({ embedded = false }: { embedded?: boolean } = {}) {
  const router = useRouter();
  const hasToneSet = useAppSelector((st) => (st.auth.user?.response_styles?.length ?? 0) > 0);
  const {
    therapy,
    initialMessage,
    sessionId,
    selected_therapy,
    showNewChatButton,
    greetingMessage,
    isNewSession,
  } = useLocalSearchParams<{
    therapy?: string;
    initialMessage?: string;
    sessionId?: string;
    selected_therapy?: string;
    showNewChatButton?: string;
    greetingMessage?: string;
    isNewSession?: string;
  }>();

  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  // Human feel: the typing dots appear only after Soul has "read" the message; "Seen" marks it.
  const [typingVisible, setTypingVisible] = useState(false);
  const [seenId, setSeenId] = useState<string | null>(null);
  const [isSoundHealingLoading, setIsSoundHealingLoading] = useState(false);
  // Mood before / after this chat, and the share sheet
  const [mood, setMood] = useState<{ before?: number; after?: number }>({});
  const [moodSkipped, setMoodSkipped] = useState(false);
  const [afterSheet, setAfterSheet] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const isRealSession = !!sessionId && isNaN(Number(sessionId));
  const cacheUserKey = useAppSelector((st) => String(st.auth.user?.id ?? st.auth.user?.email ?? "me"));
  // Approach switched mid-chat (kept locally so the conversation isn't reloaded).
  const [approach, setApproach] = useState<{ name: string; short: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const activeTherapyShort = (approach?.short ?? selected_therapy ?? "").toLowerCase();
  const activeTherapyName = approach?.name ?? approachName(selected_therapy, therapy);
  const isKeyboardVisible = useKeyboardVisibility();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isNewSessionRef = useRef(false);
  const prevSessionIdRef = useRef<string | undefined>(undefined);

  const isStale = sessionId !== prevSessionIdRef.current;

  const fetchChatHistory = async (id: string) => {
    // Show the copy on this phone straight away, then refresh from the server.
    const cached = await chatCache.getMessages(id);
    const queued = await chatCache.pending(cacheUserKey, id);
    const queuedMsgs: ChatMessage[] = queued.map((q) => ({ id: `q-${q.id}`, role: "user", text: q.text, at: q.createdAt, pending: true }));
    if (cached?.length) setMessages([...cached, ...queuedMsgs]);
    else setIsHistoryLoading(true);
    try {
      const response = await apiClient.get<any>(ENDPOINTS.chat.sessionDetails(id), { showToastOnError: !cached?.length });
      if (response.success && response.data) {
        const history = response.data.history || [];
        const mappedMessages: ChatMessage[] = [];

        const greeting = response.data.greeting_message || response.data.greeting;
        if (greeting) {
          console.log("[ChatScreen] Found greeting message in history details:", greeting);
          mappedMessages.push({
            id: "greeting",
            role: "assistant",
            text: greeting,
            shouldAnimate: false,
            at: parseServerTime(response.data.created_at) ?? parseServerTime(history[0]?.timestamp),
          });
        }

        history.forEach((item: any, index: number) => {
          if (item.user_input) {
            mappedMessages.push({
              id: `hist-u-${index}`,
              role: "user",
              text: item.user_input,
              shouldAnimate: false,
              at: parseServerTime(item.timestamp),
            });
          }

          const responseText = item.ai_response || "";

          const recommendedSound =
            item.recommended_sound || item.responses?.recommended_sound || null;

          const isHuman = item.is_human || item.responses?.is_human || false;

          if (responseText || recommendedSound) {
            mappedMessages.push({
              id: `hist-a-${index}`,
              role: "assistant",
              text: responseText || "",
              shouldAnimate: false,
              at: parseServerTime(item.timestamp),
              recommendedSound: recommendedSound,
              isHuman: isHuman,
              turnIndex: index,
              rating: item.feedback?.rating ?? null,
              therapistMatches: Array.isArray(item.therapist_matches) ? item.therapist_matches : [],
              remindersSet: Array.isArray(item.reminders_set) ? item.reminders_set : [],
            });
          }
        });

        setMessages([...mappedMessages, ...queuedMsgs]);
        chatCache.saveMessages(cacheUserKey, id, mappedMessages);
      }
    } catch (error) {
      console.error("[Chat] Error fetching chat history:", error);
      if (!cached?.length) toast.error("Error", "Failed to load chat history");
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    // Only reset state if we are actually switching to a different session
    if (sessionId !== prevSessionIdRef.current) {
      setMessages([]);
      setIsLoading(false);
      setIsHistoryLoading(false);
      setIsAnimating(false);
      setInputText("");
      isNewSessionRef.current = false;
      prevSessionIdRef.current = sessionId;
      setApproach(null);
      setMood({});
      setMoodSkipped(false);
      if (sessionId && isNaN(Number(sessionId))) {
        soulChat.moodForSession(sessionId).then(setMood).catch(() => {});
      }
    }

    if (isNewSession === "true") {
      isNewSessionRef.current = true;
    }

    if (greetingMessage) {
      console.log("[ChatScreen] Received greetingMessage parameter:", greetingMessage);
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          text: String(greetingMessage),
          shouldAnimate: true,
        },
      ]);
      setIsAnimating(true);
      router.setParams({ greetingMessage: "", isNewSession: "" });
    }

    if (sessionId && isNaN(Number(sessionId)) && !initialMessage && !isNewSessionRef.current) {
      fetchChatHistory(sessionId);
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [sessionId, therapy, selected_therapy, greetingMessage, isNewSession]);

  useEffect(() => {
    if (initialMessage) {
      console.log("Initial message:", initialMessage);
      handleSend(initialMessage);
      router.setParams({ initialMessage: "" });
    }
  }, [initialMessage, sessionId]);

  const handleSend = async (textOverride?: string | any) => {
    const trimmed = typeof textOverride === "string" ? textOverride : inputText.trim();
    const isProgrammatic = typeof textOverride === "string";
    if (!trimmed) return;

    // Programmatic sends (like initialMessage) shouldn't be blocked by stale loading/animating states
    if (!isProgrammatic && (isLoading || isAnimating)) return;

    // Never send into a missing session (it wouldn't be saved): start one first.
    let sid = sessionId && isNaN(Number(sessionId)) ? sessionId : "";
    if (!sid) {
      const created = await apiClient.post<any>(
        ENDPOINTS.chat.sessions,
        { therapy_type: activeTherapyShort || "default", title: "New Chat" },
        { showToastOnError: false },
      );
      sid = created.success ? created.data?.session_id || "" : "";
      if (!sid) {
        toast.error("Couldn’t start the chat", "Please check your connection and try again.");
        return;
      }
      // Adopt it without resetting the screen or reloading history mid-send.
      prevSessionIdRef.current = sid;
      isNewSessionRef.current = true;
      router.setParams({ sessionId: sid, selected_therapy: activeTherapyShort || "default" });
      if (embedded) openRef.current = { sessionId: sid, selected_therapy: activeTherapyShort || "default" };
    }

    // Cancel any previous ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMessage: ChatMessage = {
      id: `m-${Date.now()}-u`,
      role: "user",
      text: trimmed,
      at: Date.now(),
    };

    // No connection: keep it on the phone and send it as soon as we're back online.
    const net = await NetInfo.fetch().catch(() => null);
    if (net && net.isConnected === false) {
      if (sessionId && isNaN(Number(sessionId))) {
        await chatCache.queue(cacheUserKey, sessionId, trimmed, activeTherapyShort);
        setMessages((prev) => [...prev, { ...userMessage, pending: true }]);
        if (typeof textOverride !== "string") setInputText("");
        toast.info?.("You're offline", "I'll send this as soon as you're back online.");
      } else {
        toast.error("You're offline", "Connect to the internet to start a new chat.");
      }
      return;
    }

    setMessages((prev) => [...prev, userMessage]);
    if (typeof textOverride !== "string") {
      setInputText("");
    }
    setIsLoading(true);
    setTypingVisible(false);
    const readMs = readDelay(trimmed);
    const readUntil = Date.now() + readMs;
    setTimeout(() => {
      if (controller.signal.aborted) return;
      setSeenId(userMessage.id);
      setTypingVisible(true);
    }, readMs);

    const requestBody = {
      session_id: sid,
      user_input: trimmed,
      selected_model: "claude",
      selected_therapy: activeTherapyShort,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    // ── 1. Get the reply (streamed), then reveal it like a person texting ──
    // The words arrive in the background while "typing…" shows. Each thought (separated by a
    // blank line) is sent as its own bubble after a short, length-based pause.
    // Falls back to the regular request below if streaming isn't available
    // (older server, expired token) or fails before any text arrived.
    const streamId = `m-${Date.now()}-a`;
    let streamedAny = false;
    let buffered = "";
    try {
      const final = await streamChat(requestBody, {
        signal: controller.signal,
        onDelta: (chunk) => {
          if (controller.signal.aborted) return;
          streamedAny = true;
          buffered += chunk;
        },
      });
      if (controller.signal.aborted) return;
      const fullText = final?.response || buffered;
      const parts = fullText
        .split(/\n\s*\n/)
        .map((p: string) => p.trim())
        .filter(Boolean);
      await revealLikeTyping(parts, readUntil, controller, setTypingVisible, (shownText, isLast) => {
        const msg: ChatMessage = isLast
          ? {
              id: streamId,
              role: "assistant",
              text: fullText,
              shouldAnimate: false,
              at: Date.now(),
              recommendedSound: final?.recommended_sound || null,
              isHuman: final?.is_human || false,
              ...extrasFrom(final),
            }
          : { id: streamId, role: "assistant", text: shownText, shouldAnimate: false, at: Date.now() };
        setMessages((prev) =>
          prev.some((m) => m.id === streamId)
            ? prev.map((m) => (m.id === streamId ? msg : m))
            : [...prev, msg],
        );
      });
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
      return;
    } catch (streamError) {
      if (controller.signal.aborted || (streamError as any)?.name === "AbortError") return;
      if (streamedAny) {
        // Part of the reply arrived; show it rather than sending the message twice.
        console.warn("[Chat] Stream interrupted:", streamError);
        if (buffered.trim()) {
          setMessages((prev) => [...prev, { id: streamId, role: "assistant", text: buffered, shouldAnimate: false }]);
        }
        toast.error("Connection interrupted", "The reply may be incomplete. Please try again.");
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
        return;
      }
      if (!(streamError instanceof StreamUnavailableError)) {
        console.warn("[Chat] Streaming failed, falling back:", streamError);
      }
    }

    // ── 2. Fallback: regular request/response ───────────────────────────────
    try {
      const response = await apiClient.post(ENDPOINTS.chat.send, requestBody, {
        signal: controller.signal,
      });

      // Guard against updating state after request is aborted
      if (controller.signal.aborted) {
        return;
      }

      if (response.success && response.data) {
        const aiResponse = response.data.response;
        const recommendedSound = response.data.recommended_sound || null;
        const isHuman = response.data.is_human || false;
        const assistantMessage: ChatMessage = {
          id: `m-${Date.now()}-a`,
          role: "assistant",
          text: aiResponse || "",
          shouldAnimate: true,
          recommendedSound: recommendedSound,
          isHuman: isHuman,
          ...extrasFrom(response.data),
        };
        setIsAnimating(true);
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        toast.error("Error", response.message || "Failed to get response from AI");
      }
    } catch (error) {
      if (
        isCancel(error) ||
        controller.signal.aborted ||
        (error as any)?.name === "AbortError" ||
        (error as any)?.message === "canceled"
      ) {
        console.log("[Chat] Request cancelled:", error);
        return;
      }
      console.error("[Chat] Error sending message:", error);
      toast.error("Error", "A network error occurred. Please try again.");
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setIsAnimating(false);
    setMessages((prev) =>
      prev.map((msg, index) =>
        index === prev.length - 1 ? { ...msg, shouldAnimate: false } : msg,
      ),
    );
  };

  // Keep this phone's copy of the chat up to date (after each reply settles).
  useEffect(() => {
    if (!isRealSession || !sessionId || isLoading || isAnimating || !messages.length) return;
    const t = setTimeout(() => {
      chatCache.saveMessages(cacheUserKey, sessionId, messages.filter((m) => !m.pending));
    }, 600);
    return () => clearTimeout(t);
  }, [messages, isLoading, isAnimating, sessionId]);

  // Send anything typed while offline, oldest first, as soon as the connection is back.
  const flushingRef = useRef(false);
  const flushOutbox = useCallback(async () => {
    if (flushingRef.current) return;
    flushingRef.current = true;
    try {
      const items = await chatCache.pending(cacheUserKey);
      for (const q of items) {
        const net = await NetInfo.fetch().catch(() => null);
        if (net && net.isConnected === false) break;
        const res = await apiClient.post<any>(
          ENDPOINTS.chat.send,
          {
            session_id: q.sessionId,
            user_input: q.text,
            selected_model: "claude",
            selected_therapy: q.therapy,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
          { showToastOnError: false },
        );
        if (!res.success) break;
        await chatCache.done(q.id);
        if (q.sessionId === sessionId && res.data) {
          setMessages((prev) => [
            ...prev.map((m) => (m.id === `q-${q.id}` || (m.pending && m.text === q.text) ? { ...m, pending: false } : m)),
            {
              id: `m-${Date.now()}-a`,
              role: "assistant",
              text: res.data.response || "",
              shouldAnimate: false,
              at: Date.now(),
              recommendedSound: res.data.recommended_sound || null,
              isHuman: res.data.is_human || false,
              ...extrasFrom(res.data),
            },
          ]);
        }
      }
    } finally {
      flushingRef.current = false;
    }
  }, [sessionId]);
  useEffect(() => {
    flushOutbox();
    const unsub = NetInfo.addEventListener((st) => {
      if (st.isConnected) flushOutbox();
    });
    return () => unsub();
  }, [flushOutbox]);

  const handleNewChatPress = () => startSession();

  // Talk tab: pick up the open (or latest saved) conversation; a new one only if there's none.
  // "New chat" starts a fresh one any time. If the tab's params get cleared (switching tabs), the
  // conversation that was open is restored rather than lost.
  const openRef = useRef<{ sessionId: string; selected_therapy?: string; therapy?: string } | null>(null);
  useEffect(() => {
    if (embedded && sessionId && isNaN(Number(sessionId))) {
      openRef.current = { sessionId, selected_therapy: selected_therapy || undefined, therapy: therapy || undefined };
    }
  }, [embedded, sessionId, selected_therapy, therapy]);
  const resumingRef = useRef(false);
  useEffect(() => {
    if (!embedded || sessionId || resumingRef.current) return;
    if (openRef.current) {
      router.setParams(openRef.current);
      return;
    }
    resumingRef.current = true;
    (async () => {
      const res = await apiClient.get<any[]>(ENDPOINTS.chat.sessions, { showToastOnError: false });
      const latest = res.success && Array.isArray(res.data) ? res.data.find((s) => s.therapy_type !== "breathing_exercise") : null;
      if (latest?.session_id) {
        router.setParams({
          sessionId: latest.session_id,
          selected_therapy: latest.therapy_type || "default",
          therapy: approachName(latest.therapy_type),
        });
      } else {
        await startSession();
      }
      resumingRef.current = false;
    })();
  }, [embedded, sessionId]);

  const pickApproach = (t: Therapy) => {
    setPickerOpen(false);
    const short = (t.short_name || "supportive").toLowerCase();
    if (short === activeTherapyShort) return;
    if (!messages.some((m) => m.role === "user")) {
      startSession(short, t.name); // nothing said yet: start fresh with the new greeting
    } else {
      setApproach({ name: t.name, short });
      toast.success(`Switched to ${t.name}`, "Soul will carry on in this style.");
    }
  };

  /** Start a fresh chat in place (Talk tab, "New chat", or picking an approach before talking). */
  const startSession = async (therapyShort = "default", therapyName = "Default") => {
    if (isRealSession && sessionId && messages.some((m) => m.role === "user")) {
      soulChat.refreshMemory(sessionId).catch(() => {});
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    isNewSessionRef.current = false;
    setMessages([]);
    setIsLoading(true);
    setIsAnimating(false);
    setInputText("");

    try {
      const response = await apiClient.post(ENDPOINTS.chat.sessions, {
        therapy_type: therapyShort,
        title: "New Chat",
      });
      if (response.success && response.data?.session_id) {
        router.setParams({
          sessionId: response.data.session_id,
          greetingMessage: response.data.greeting_message || "",
          isNewSession: "true",
          selected_therapy: therapyShort,
          therapy: therapyName,
        });
      } else {
        router.setParams({
          sessionId: Date.now().toString(),
          greetingMessage: "",
          isNewSession: "",
        });
      }
    } catch (error) {
      console.error("[Chat] Error creating new session:", error);
      router.setParams({ sessionId: Date.now().toString() });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSoundHealing = async () => {
    if (!sessionId || isNaN(Number(sessionId)) === false) {
      toast.error("Error", "Please start a conversation first.");
      return;
    }
    setIsSoundHealingLoading(true);
    try {
      const response = await apiClient.post<any>(ENDPOINTS.chat.soundHealing, {
        session_id: sessionId,
      });
      if (response.success && response.data) {
        const data = response.data;
        const newMsg: ChatMessage = {
          id: `sh-${Date.now()}`,
          role: "assistant",
          text: data.response || "Here is a recommended sound healing session for you:",
          shouldAnimate: true,
          recommendedSound: data.recommended_sound || null,
          isHuman: data.is_human || false,
        };
        setMessages((prev) => [...prev, newMsg]);
      } else {
        toast.error("Error", response.message || "Failed to fetch sound healing session.");
      }
    } catch (error) {
      console.error("[Chat] Error fetching sound healing:", error);
      toast.error("Error", "Failed to retrieve sound healing recommendation.");
    } finally {
      setIsSoundHealingLoading(false);
    }
  };

  const userTurns = messages.filter((m) => m.role === "user").length;

  const leave = () => {
    if (isRealSession && sessionId && userTurns >= 2) soulChat.refreshMemory(sessionId).catch(() => {});
    return router.canGoBack() ? goBack() : router.replace("/today" as any);
  };

  /** Ask "how are you now?" once when leaving a chat that started with a mood rating. */
  const handleBack = () => {
    if (isRealSession && mood.before !== undefined && mood.after === undefined && userTurns >= 2) {
      setAfterSheet(true);
      return;
    }
    leave();
  };

  const pickMoodBefore = (n: number) => {
    setMood((m) => ({ ...m, before: n }));
    if (isRealSession) soulChat.saveMood(n, "before", sessionId);
  };

  const lastAssistantIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === "assistant") return i;
    return -1;
  })();
  const idle = !isLoading && !isAnimating;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={embedded ? ["top", "left", "right"] : undefined}>
        <KeyboardAvoidingView
          style={styles.flex1}
          behavior={Platform.OS === "ios" ? "padding" : isKeyboardVisible ? "height" : undefined}
        >
          <Animated.View style={styles.flex1} entering={FadeIn.duration(200)}>
            {/* Header */}
            <AppHeader
              leftIcon={embedded ? "clock" : "arrow-left"}
              onLeftPress={embedded ? () => router.push("/conversations" as any) : handleBack}
              title={embedded || approach ? activeTherapyName.replace(/\s*therapy$/i, "") : showNewChatButton !== "true" ? (therapy ? therapy : undefined) : undefined}
              showBadge={embedded || approach ? true : showNewChatButton !== "true"}
              onTitlePress={() => setPickerOpen(true)}
              onNewChatPress={embedded || showNewChatButton === "true" ? handleNewChatPress : undefined}
              // isNewChatDisabled={isAnimating || isLoading}
              animateTitle={true}
            />

            {/* Messages */}
            <ScrollView
              ref={scrollViewRef}
              style={styles.flex1}
              contentContainerStyle={[
                styles.messagesContent,
                messages.length === 0 && { flexGrow: 1 },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
            >
              {isHistoryLoading || isStale ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={Palette.accentFg} />
                </View>
              ) : messages.length === 0 ? (
                <View style={styles.emptyStateContainer}>
                  <Illustration name="chat" size={embedded ? 140 : 200} animated />
                  <Text style={styles.emptyStateTitle}>I&apos;m here for you</Text>
                  <Text style={styles.emptyStateText}>
                    Say anything that&apos;s on your mind — or start with one of these.
                  </Text>
                  {!hasToneSet && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: "/personalize", params: { q: "style" } } as any)}
                      style={({ pressed }) => [styles.toneLink, pressed && { opacity: 0.7 }]}
                    >
                      <Text style={styles.toneLinkText}>✦ Choose how I talk to you</Text>
                    </Pressable>
                  )}
                  <View style={styles.starters}>
                    {CHAT_STARTERS.map((s) => (
                      <Pressable
                        key={s}
                        accessibilityRole="button"
                        onPress={() => handleSend(s)}
                        style={({ pressed }) => [styles.starter, pressed && { opacity: 0.7 }]}
                      >
                        <Text style={styles.starterText}>{s}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {isRealSession && mood.before === undefined && !moodSkipped && (
                    <MoodScale onPick={pickMoodBefore} onSkip={() => setMoodSkipped(true)} />
                  )}
                </View>
              ) : (
                messages.map((m, index) => {
                  const t = timeOf(m);
                  const prevT = index > 0 ? timeOf(messages[index - 1]) : undefined;
                  const newDay = !!t && (!prevT || !sameDay(t, prevT));
                  return (
                  <React.Fragment key={m.id}>
                  {newDay && (
                    <View style={styles.dayChipRow}>
                      <Text style={styles.dayChip}>{dayLabel(t!)}</Text>
                    </View>
                  )}
                  <ChatBubble
                    role={m.role}
                    text={m.text}
                    time={m.pending ? "Waiting to send…" : t ? clock(t) : undefined}
                    shouldAnimate={m.shouldAnimate}
                    recommendedSound={m.recommendedSound}
                    isHuman={m.isHuman && !m.therapistMatches?.length}
                    sessionId={sessionId}
                    therapy={therapy}
                    selected_therapy={activeTherapyShort || selected_therapy}
                    showNewChatButton={showNewChatButton}
                    onAnimationComplete={
                      index === messages.length - 1 ? () => setIsAnimating(false) : undefined
                    }
                    actions={
                      // Icons under every message look mechanical: only on Soul's latest reply.
                      m.role === "assistant" && m.id !== "greeting" && isRealSession && index === lastAssistantIdx && idle
                        ? { id: m.id, turnIndex: m.turnIndex, rating: m.rating }
                        : undefined
                    }
                  />
                  {m.role === "user" && m.id === seenId && index === messages.length - 1 && (
                    <Animated.Text entering={FadeIn.duration(250)} style={styles.seen}>
                      Seen
                    </Animated.Text>
                  )}
                  {m.role === "assistant" &&
                    m.remindersSet?.map((r) => <ReminderSetCard key={r.id} reminder={r} />)}
                  {m.role === "assistant" && !!m.sessionsShown?.length && (
                    <View style={styles.sessionCards}>
                      {m.sessionsShown.map((a: any) => (
                        <SessionCard
                          key={a.id}
                          appointment={a}
                          onJoin={() =>
                            router.push({
                              pathname: "/call",
                              params: { appointmentId: String(a.id), peerName: a.therapist_name, peerPhoto: a.therapist_photo || "" },
                            } as any)
                          }
                        />
                      ))}
                    </View>
                  )}
                  {m.role === "assistant" && !!m.therapistMatches?.length && (
                    <TherapistMatches matches={m.therapistMatches} />
                  )}
                  {m.role === "assistant" && m.exercise && (
                    <ExerciseCard kind={m.exercise} onDone={idle ? (t) => handleSend(t) : undefined} />
                  )}
                  {m.role === "assistant" && m.offerCheckin && isRealSession && <CheckInOffer sessionId={sessionId} />}
                  {index === lastAssistantIdx && index === messages.length - 1 && idle && !inputText.trim() && !!m.suggestions?.length && (
                    <SuggestionChips items={m.suggestions} onPick={(t) => handleSend(t)} />
                  )}
                  </React.Fragment>
                  );
                })
              )}

              {isLoading && typingVisible && <TypingIndicator />}
            </ScrollView>

            {/* Quick Actions Bar */}
            {!isKeyboardVisible && (
              <ChatQuickActions
                onSoundHealingPress={handleSoundHealing}
                onBreathingPress={() => {
                  router.push("/(tabs)/breathing" as any);
                }}
                onVoicePress={() => (appConfig.flag("voice_calls") ? router.push("/voice-call" as any) : toast.info("Calls are paused", "Voice calls are switched off for now. Chatting still works."))}
                onTherapistPress={() => {
                  router.push({
                    pathname: "/(tabs)/human-therapists",
                    params: {
                      from: "chat",
                      sessionId: sessionId || "",
                      therapy: therapy || "",
                      selected_therapy: selected_therapy || "",
                      showNewChatButton: showNewChatButton || "",
                    },
                  } as any);
                }}
                onSharePress={isRealSession && userTurns >= 1 ? () => setShareOpen(true) : undefined}
                isSoundHealingLoading={isSoundHealingLoading}
                disabled={isLoading || isAnimating || isHistoryLoading || isStale}
              />
            )}

            {/* Input Bar */}
            <ChatInput
              value={inputText}
              onChangeText={setInputText}
              onSend={handleSend}
              isAnimating={isLoading || isAnimating}
              onStop={handleStop}
              disabled={isHistoryLoading || isSoundHealingLoading || isStale}
            />
            {/* Talk tab: leave room for the floating tab bar (it hides while typing) */}
            {embedded && !isKeyboardVisible && <View style={{ height: 64 + Math.max(insets.bottom - 8, 14) - 10 }} />}
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ApproachPicker
        visible={pickerOpen}
        current={activeTherapyShort || "supportive"}
        onPick={pickApproach}
        onClose={() => setPickerOpen(false)}
      />
      <MoodAfterSheet
        visible={afterSheet}
        before={mood.before}
        onSubmit={(n) => {
          setMood((m) => ({ ...m, after: n }));
          if (isRealSession) soulChat.saveMood(n, "after", sessionId);
        }}
        onSkip={() => {
          setAfterSheet(false);
          setMood((m) => ({ ...m, after: m.after ?? -1 }));
          leave();
        }}
        onClose={() => {
          setAfterSheet(false);
          leave();
        }}
      />
      <ShareSummarySheet visible={shareOpen} sessionId={sessionId} onClose={() => setShareOpen(false)} />
    </View>
  );
}
const styles = StyleSheet.create({
  sessionCards: { gap: 10, marginLeft: 36, marginBottom: 14 },
  dayChipRow: { alignItems: "center", marginVertical: 10 },
  dayChip: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textMuted,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  seen: {
    alignSelf: "flex-end",
    marginTop: -6,
    marginBottom: 10,
    marginRight: 4,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: Palette.textSubtle,
  },
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: normalize(20),
    paddingTop: normalize(12),
    paddingBottom: normalize(16),
  },
  toneLink: {
    marginTop: 14,
    paddingVertical: 6,
  },
  toneLinkText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentFg,
  },
  starters: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
  },
  starter: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  starterText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textSoft,
  },
  emptyStateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  emptyMark: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  emptyStateTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 18,
    color: Palette.text,
  },
  emptyStateText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: normalize(40),
  },
});
