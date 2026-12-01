import { ChatInput } from "@/components/chat/ChatInput";
import {
  Chip,
  CrisisBanner,
  GlowOrb,
  LogoMark,
  PillButton,
  SText,
  Screen,
  SectionHeader,
} from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { CHAT_PROMPTS } from "@/constants/StaticData";
import { FontFamily, Gradients, Palette, Radius, accentA, fgA } from "@/constants/theme";
import { useKeyboardVisibility } from "@/hooks/useKeyboardVisibility";
import { Therapy } from "@/types/therapy";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { haptics } from "@/utils/haptics";
import { setAppReady } from "@/utils/notificationService";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";

interface RecentChat {
  id: string;
  title: string;
  therapy: string;
  when: string;
}

function formatTherapy(type?: string) {
  if (!type) return "Supportive Therapy";
  return (
    type
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") + " Therapy"
  );
}

function formatWhen(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  const y = new Date();
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function TalkScreen() {
  const router = useRouter();
  const [inputText, setInputText] = useState("");
  const [therapies, setTherapies] = useState<Therapy[]>([]);
  const [isLoadingTherapies, setIsLoadingTherapies] = useState(true);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const isKeyboardVisible = useKeyboardVisibility();

  const [recent, setRecent] = useState<RecentChat[]>([]);

  const fetchRecent = async () => {
    const response = await apiClient.get<any[]>(ENDPOINTS.chat.sessions, {
      showToastOnError: false,
    });
    if (response.success && Array.isArray(response.data)) {
      setRecent(
        response.data
          .filter((s) => s.therapy_type !== "breathing_exercise")
          .sort(
            (a, b) =>
              new Date(b.updated_at || b.created_at).getTime() -
              new Date(a.updated_at || a.created_at).getTime(),
          )
          .slice(0, 3)
          .map((s) => ({
            id: s.session_id,
            title: s.title || "New Chat",
            therapy: formatTherapy(s.therapy_type),
            when: formatWhen(s.updated_at || s.created_at),
          })),
      );
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchRecent();
    }, []),
  );

  React.useEffect(() => {
    AuthService.checkAuth();
    fetchTherapies();
    setAppReady(true);
  }, []);

  const fetchTherapies = async () => {
    try {
      const response = await apiClient.get(ENDPOINTS.master.therapies);
      if (response.success && response.data) {
        setTherapies(response.data);
      }
    } catch (error) {
      console.error("[ChatStarter] Error fetching therapies:", error);
    } finally {
      setIsLoadingTherapies(false);
    }
  };

  const handleStartTherapy = async (item: Therapy) => {
    haptics.light();
    if (isStartingSession) return;
    setIsStartingSession(true);
    try {
      const response = await apiClient.post(ENDPOINTS.chat.sessions, {
        therapy_type: item.short_name?.toLowerCase() || "supportive",
        title: "New Chat",
      });
      if (response.success && response.data?.session_id) {
        router.push({
          pathname: "/chat",
          params: {
            therapy: item.name,
            sessionId: response.data.session_id,
            selected_therapy: item.short_name,
            greetingMessage: response.data.greeting_message || "",
            isNewSession: "true",
          },
        } as any);
      }
    } catch (e) {
      console.error("[ChatStarter] Error starting session for therapy:", e);
    } finally {
      setIsStartingSession(false);
    }
  };

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || isStartingSession) return;
    setIsStartingSession(true);
    try {
      const response = await apiClient.post(ENDPOINTS.chat.sessions, {
        // therapy_type: "supportive",
        title: text.length > 25 ? text.substring(0, 25) + "..." : text,
      });
      if (response.success && response.data?.session_id) {
        const therapyType = response.data.therapy_type;
        router.push({
          pathname: "/chat",
          params: {
            initialMessage: text,
            sessionId: response.data.session_id,
            selected_therapy: therapyType,
            showNewChatButton: "true",
          },
        } as any);
        setInputText("");
      }
    } catch (e) {
      console.error("[ChatStarter] Error starting session:", e);
    } finally {
      setIsStartingSession(false);
    }
  };

  const handlePromptPress = async (prompt: string) => {
    if (isStartingSession) return;
    setIsStartingSession(true);
    try {
      const response = await apiClient.post(ENDPOINTS.chat.sessions, {
        title: prompt,
      });
      if (response.success && response.data?.session_id) {
        // const therapyType = response.data.therapy_type;
        router.push({
          pathname: "/chat",
          params: {
            initialMessage: prompt,
            sessionId: response.data.session_id,
            // selected_therapy: therapyType,
            showNewChatButton: "true",
          },
        } as any);
      }
    } catch (e) {
      console.error("[ChatStarter] Error starting session with prompt:", e);
    } finally {
      setIsStartingSession(false);
    }
  };

  const openChat = (c: RecentChat) =>
    router.push({
      pathname: "/chat",
      params: { title: c.title, therapy: c.therapy, sessionId: c.id },
    } as any);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Palette.black }}
      behavior={Platform.OS === "ios" ? "padding" : isKeyboardVisible ? "height" : undefined}
    >
      <Screen contentStyle={{ paddingBottom: isKeyboardVisible ? 24 : 190 }}>
        <View style={styles.header}>
          <SText variant="display">Talk</SText>
          <PillButton
            title="Groups"
            variant="ghost"
            size="sm"
            icon="users"
            onPress={() => router.push("/group-chat")}
          />
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <LinearGradient
            colors={Gradients.accentHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.orbWrap}>
            <GlowOrb size={160} pulse />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <View style={styles.orbCenter}>
                <LogoMark size={52} color={Palette.accentInk} />
              </View>
            </View>
          </View>
          <View style={{ alignItems: "center", gap: 6 }}>
            <SText variant="title" style={{ textAlign: "center" }}>
              What&apos;s on your mind?
            </SText>
            <SText variant="bodySmall" color={Palette.textMuted} style={{ textAlign: "center" }}>
              Private, judgement-free, any time of day.
            </SText>
          </View>

          <View style={styles.promptRow}>
            {CHAT_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                accessibilityRole="button"
                disabled={isStartingSession}
                onPress={() => handlePromptPress(prompt)}
                style={({ pressed }) => [styles.prompt, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.promptText}>{prompt}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Approaches */}
        {!isLoadingTherapies && therapies.length > 0 && (
          <View style={{ gap: 12 }}>
            <SectionHeader title="Choose an approach" />
            <View style={styles.chips}>
              {therapies.map((t) => (
                <Chip key={t.id} label={t.name} onPress={() => handleStartTherapy(t)} />
              ))}
            </View>
          </View>
        )}

        {/* Recent */}
        {recent.length > 0 && (
          <View style={{ gap: 12 }}>
            <SectionHeader
              title="Recent"
              actionLabel="View all"
              onAction={() => router.push("/conversations")}
            />
            {recent.map((c, i) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                onPress={() => openChat(c)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
              >
                <View style={[styles.rowIcon, i === 0 && styles.rowIconActive]}>
                  <Feather
                    name="message-circle"
                    size={18}
                    color={i === 0 ? Palette.accentInk : Palette.textSoft}
                  />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {c.therapy}
                  </Text>
                </View>
                <Text style={styles.rowWhen}>{c.when}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <CrisisBanner onPress={() => router.push("/sos")} />
      </Screen>

      {/* Composer */}
      <View style={[styles.composer, !isKeyboardVisible && styles.composerAboveTabs]}>
        <ChatInput
          value={inputText}
          onChangeText={setInputText}
          onSend={handleSend}
          disabled={isStartingSession}
          placeholder="Type how you feel…"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hero: {
    borderRadius: Radius.xl,
    overflow: "hidden",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 16,
    borderWidth: 1,
    borderColor: accentA(0.14),
  },
  orbWrap: {
    alignSelf: "center",
    width: 160,
    height: 160,
  },
  orbCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  promptRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  prompt: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: fgA(0.04),
    justifyContent: "center",
  },
  promptText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textSoft,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 24,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  rowIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconActive: {
    backgroundColor: Palette.accent,
  },
  rowTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  rowSub: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
  },
  rowWhen: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textSubtle,
  },
  composer: {
    backgroundColor: Palette.black,
  },
  composerAboveTabs: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 88,
    paddingTop: 10,
    backgroundColor: Palette.black,
  },
});
