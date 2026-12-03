import { Skeleton } from "@/components/illustrations";
import { CompanionArt } from "@/components/soul/CardArt";
import { Card, CrisisBanner, IconButton, SText, Screen, SectionHeader, Sparkle } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { CHAT_PROMPTS } from "@/constants/StaticData";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { useKeyboardVisibility } from "@/hooks/useKeyboardVisibility";
import { Therapy } from "@/types/therapy";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { haptics } from "@/utils/haptics";
import { setAppReady } from "@/utils/notificationService";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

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

  const starters = [
    ...CHAT_PROMPTS,
    "I'm feeling anxious",
    "I can't sleep",
    "I need to vent",
  ];

  return (
    <Screen withTabBar glow>
      {/* Header */}
      <View style={styles.header}>
        <SText variant="display">Talk</SText>
        <View style={styles.headerActions}>
          <IconButton icon="clock" accessibilityLabel="Your conversations" onPress={() => router.push("/conversations")} />
          <IconButton icon="users" accessibilityLabel="Group chats" onPress={() => router.push("/group-chat")} />
        </View>
      </View>

      {/* Hero with an inline composer — nothing floats over the page */}
      <Card tone="accent" padding={20} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={styles.eyebrow}>
              <Sparkle size={12} color={Palette.accentFg} />
              <SText variant="caption" color={Palette.accentFg}>
                Your AI companion
              </SText>
            </View>
            <SText variant="title">What&apos;s on your mind?</SText>
            <SText variant="bodySmall" color={Palette.textMuted}>
              Private, judgement-free, any time of day.
            </SText>
          </View>
          <CompanionArt size={96} />
        </View>

        <View style={styles.composer}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type how you feel…"
            placeholderTextColor={Palette.textSubtle}
            style={styles.composerInput}
            multiline
            maxLength={2000}
            editable={!isStartingSession}
            accessibilityLabel="Message Soul"
          />
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || isStartingSession}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={({ pressed }) => [
              styles.sendBtn,
              (!inputText.trim() || isStartingSession) && { opacity: 0.4 },
              pressed && { opacity: 0.8 },
            ]}
          >
            {isStartingSession ? (
              <ActivityIndicator size="small" color={Palette.accentInk} />
            ) : (
              <Feather name="arrow-up" size={20} color={Palette.accentInk} />
            )}
          </Pressable>
        </View>
      </Card>

      {/* Starters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.starters}
        style={styles.startersScroll}
      >
        {starters.map((p) => (
          <Pressable
            key={p}
            accessibilityRole="button"
            disabled={isStartingSession}
            onPress={() => handlePromptPress(p)}
            style={({ pressed }) => [styles.starter, pressed && { opacity: 0.75 }]}
          >
            <Text style={styles.starterText}>{p}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Voice call */}
      <Pressable
        onPress={() => router.push("/voice-call" as any)}
        accessibilityRole="button"
        accessibilityLabel="Call Soul. Talk out loud, in your language"
        style={({ pressed }) => [styles.callCard, pressed && { opacity: 0.88 }]}
      >
        <View style={styles.callIcon}>
          <Feather name="phone" size={20} color={Palette.accentInk} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.callTitle}>Call Soul</Text>
          <Text style={styles.callSub}>Just talk, in Hindi, English or Hinglish</Text>
        </View>
        <Feather name="arrow-right" size={18} color={Palette.textMuted} />
      </Pressable>

      {/* Approaches */}
      {isLoadingTherapies ? (
        <View style={styles.grid}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width="48%" height={118} radius={20} />
          ))}
        </View>
      ) : therapies.length > 0 ? (
        <View style={{ gap: 12 }}>
          <SectionHeader title="Choose an approach" />
          <View style={styles.grid}>
            {therapies.map((t) => (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={`Start ${t.name}`}
                disabled={isStartingSession}
                onPress={() => handleStartTherapy(t)}
                style={({ pressed }) => [styles.approach, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.approachTop}>
                  <View style={styles.approachIcon}>
                    <Feather name={approachIcon(t.short_name)} size={18} color={Palette.accentFg} />
                  </View>
                  <Text style={styles.approachShort}>{t.short_name}</Text>
                </View>
                <Text style={styles.approachName} numberOfLines={2}>
                  {t.name}
                </Text>
                {!!t.description && (
                  <Text style={styles.approachDesc} numberOfLines={2}>
                    {t.description}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Recent */}
      {recent.length > 0 && (
        <View style={{ gap: 12 }}>
          <SectionHeader title="Recent" actionLabel="See all" onAction={() => router.push("/conversations")} />
          <View style={styles.recentCard}>
            {recent.map((c, i) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                onPress={() => openChat(c)}
                style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.rowIcon}>
                  <Feather name="message-circle" size={16} color={Palette.accentFg} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {c.therapy} · {c.when}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={Palette.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <CrisisBanner onPress={() => router.push("/sos")} />
    </Screen>
  );
}

type FeatherName = keyof typeof Feather.glyphMap;
/** Icon per therapy approach (by short name); unknown approaches get a gentle default. */
function approachIcon(short?: string): FeatherName {
  const k = (short || "").toUpperCase();
  const map: Record<string, FeatherName> = {
    CBT: "refresh-cw",
    DBT: "sliders",
    MBT: "wind",
    ACT: "compass",
    PDT: "layers",
    IPT: "users",
    SFBT: "target",
    FCT: "home",
    SUPPORTIVE: "heart",
  };
  return map[k] || "feather";
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  hero: {
    gap: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 6,
    paddingLeft: 16,
    borderRadius: 26,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingTop: 10,
    paddingBottom: 10,
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: Palette.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  callCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 20,
  },
  callIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  callTitle: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  callSub: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  startersScroll: {
    marginHorizontal: -20,
  },
  starters: {
    gap: 8,
    paddingHorizontal: 20,
  },
  starter: {
    paddingHorizontal: 16,
    height: 40,
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  starterText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textSoft,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  approach: {
    width: "48%",
    minHeight: 118,
    padding: 14,
    gap: 6,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  approachTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  approachIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentA(0.12),
  },
  approachShort: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: Palette.textSubtle,
  },
  approachName: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    lineHeight: 19,
    color: Palette.text,
  },
  approachDesc: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: Palette.textMuted,
  },
  recentCard: {
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentA(0.12),
  },
  rowTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.text,
  },
  rowSub: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
  },
});
