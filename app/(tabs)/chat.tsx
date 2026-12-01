import { ChatBubble } from "@/components/chat/ChatBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatQuickActions } from "@/components/chat/ChatQuickActions";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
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
import React, { useEffect, useRef, useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";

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
};

export default function ChatScreen() {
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
  const [isSoundHealingLoading, setIsSoundHealingLoading] = useState(false);
  const isKeyboardVisible = useKeyboardVisibility();
  const scrollViewRef = useRef<ScrollView>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isNewSessionRef = useRef(false);
  const prevSessionIdRef = useRef<string | undefined>(undefined);

  const isStale = sessionId !== prevSessionIdRef.current;

  const fetchChatHistory = async (id: string) => {
    setIsHistoryLoading(true);
    try {
      const response = await apiClient.get<any>(ENDPOINTS.chat.sessionDetails(id));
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
          });
        }

        history.forEach((item: any, index: number) => {
          if (item.user_input) {
            mappedMessages.push({
              id: `hist-u-${index}`,
              role: "user",
              text: item.user_input,
              shouldAnimate: false,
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
              recommendedSound: recommendedSound,
              isHuman: isHuman,
            });
          }
        });

        setMessages(mappedMessages);
      }
    } catch (error) {
      console.error("[Chat] Error fetching chat history:", error);
      toast.error("Error", "Failed to load chat history");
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
    };

    setMessages((prev) => [...prev, userMessage]);
    if (typeof textOverride !== "string") {
      setInputText("");
    }
    setIsLoading(true);

    const requestBody = {
      session_id: sessionId || "",
      user_input: trimmed,
      selected_model: "claude",
      selected_therapy: selected_therapy?.toLowerCase() || "",
    };

    // ── 1. Stream the reply word-by-word ────────────────────────────────────
    // Falls back to the regular request below if streaming isn't available
    // (older server, expired token) or fails before any text arrived.
    const streamId = `m-${Date.now()}-a`;
    let streamedAny = false;
    try {
      const final = await streamChat(requestBody, {
        signal: controller.signal,
        onDelta: (chunk) => {
          if (controller.signal.aborted) return;
          if (!streamedAny) {
            streamedAny = true;
            haptics.light();
            setIsLoading(false); // hide the typing dots once words start arriving
            setMessages((prev) => [
              ...prev,
              { id: streamId, role: "assistant", text: chunk, shouldAnimate: false },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamId ? { ...m, text: m.text + chunk } : m)),
            );
          }
        },
      });
      if (controller.signal.aborted) return;
      const finalMessage: ChatMessage = {
        id: streamId,
        role: "assistant",
        text: final?.response || "",
        shouldAnimate: false,
        recommendedSound: final?.recommended_sound || null,
        isHuman: final?.is_human || false,
      };
      setMessages((prev) =>
        streamedAny
          ? prev.map((m) => (m.id === streamId ? finalMessage : m))
          : [...prev, finalMessage],
      );
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
      return;
    } catch (streamError) {
      if (controller.signal.aborted || (streamError as any)?.name === "AbortError") return;
      if (streamedAny) {
        // The reply was partly shown; keep it rather than sending the message twice.
        console.warn("[Chat] Stream interrupted:", streamError);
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

  const handleNewChatPress = async () => {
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
        therapy_type: "supportive",
        title: "New Chat",
      });
      if (response.success && response.data?.session_id) {
        router.setParams({
          sessionId: response.data.session_id,
          greetingMessage: response.data.greeting_message || "",
          isNewSession: "true",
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

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex1}
          behavior={Platform.OS === "ios" ? "padding" : isKeyboardVisible ? "height" : undefined}
        >
          <Animated.View style={styles.flex1} entering={FadeIn.duration(200)}>
            {/* Header */}
            <AppHeader
              onLeftPress={() =>
                router.canGoBack() ? router.back() : router.replace("/today" as any)
              }
              title={showNewChatButton !== "true" ? (therapy ? therapy : undefined) : undefined}
              showBadge={showNewChatButton !== "true" ? true : false}
              onNewChatPress={showNewChatButton === "true" ? handleNewChatPress : undefined}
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
                  <Illustration name="chat" size={200} animated />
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
                </View>
              ) : (
                messages.map((m, index) => (
                  <ChatBubble
                    key={m.id}
                    role={m.role}
                    text={m.text}
                    shouldAnimate={m.shouldAnimate}
                    recommendedSound={m.recommendedSound}
                    isHuman={m.isHuman}
                    sessionId={sessionId}
                    therapy={therapy}
                    selected_therapy={selected_therapy}
                    showNewChatButton={showNewChatButton}
                    onAnimationComplete={
                      index === messages.length - 1 ? () => setIsAnimating(false) : undefined
                    }
                  />
                ))
              )}

              {isLoading && <TypingIndicator />}
            </ScrollView>

            {/* Quick Actions Bar */}
            {!isKeyboardVisible && (
              <ChatQuickActions
                onSoundHealingPress={handleSoundHealing}
                onBreathingPress={() => {
                  router.push("/(tabs)/breathing" as any);
                }}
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
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
const styles = StyleSheet.create({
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
