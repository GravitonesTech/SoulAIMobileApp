import { appConfig } from "@/utils/appConfig";
import { SessionCard, sessionTimes } from "@/components/therapist/UpcomingAppointments";
import { fetchUnreadCount, notificationEvents } from "@/utils/notificationEvents";
import { PersonalizeCard } from "@/components/home/PersonalizeCard";
import { Illustration } from "@/components/illustrations";
import { BreathRings, CompanionArt, MetaPill, MoodFace, SoundWave, TileBadge } from "@/components/soul/CardArt";
import { Card, GlowTile, LogoMark, PillButton, SText, Screen, SectionHeader, SosPill, Sparkle } from "@/components/soul";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, fgA } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { Appointment } from "@/types/therapist";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { haptics } from "@/utils/haptics";
import { setAppReady } from "@/utils/notificationService";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { therapyLabel } from "@/utils/therapyLabel";
import { QuestionCard } from "@/components/profile/QuestionCard";
import { QuestionCardData, profileFacts } from "@/utils/profileFacts";
import { syncUnsentCalls } from "@/utils/soulVoice";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

type MoodId = "great" | "good" | "okay" | "low" | "hard";

const MOODS: {
  id: MoodId;
  label: string;
  glow: string;
  suggestion: string;
  cta: string;
  route: string;
}[] = [
  {
    id: "great",
    label: "Great",
    glow: "#DBEF90",
    suggestion: "Love that. Want to note what went well today?",
    cta: "Reflect",
    route: "/talk",
  },
  {
    id: "good",
    label: "Good",
    glow: "#A8CF6A",
    suggestion: "Keep the momentum with a short breathing reset.",
    cta: "Breathe",
    route: "/breathing",
  },
  {
    id: "okay",
    label: "Okay",
    glow: "#E5D49A",
    suggestion: "A short chat can help you sort through your thoughts.",
    cta: "Talk",
    route: "/talk",
  },
  {
    id: "low",
    label: "Low",
    glow: "#A9B8D0",
    suggestion: "You don't have to carry it alone. Talk it through?",
    cta: "Talk",
    route: "/talk",
  },
  {
    id: "hard",
    label: "Hard",
    glow: "#F2A69C",
    suggestion: "Let's slow down together, or reach a real person now.",
    cta: "Support",
    route: "/human-therapists",
  },
];

interface LastSession {
  id: string;
  title: string;
  therapy: string;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const formatTherapy = (type?: string) => therapyLabel(type);

function sessionDateParts(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { day: "--", weekday: "" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    weekday: d.toLocaleDateString(undefined, { weekday: "short" }),
  };
}

export default function TodayScreen() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const firstName = user?.full_name?.split(" ")[0];

  const [mood, setMood] = useState<MoodId | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastSession, setLastSession] = useState<LastSession | null>(null);
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    AuthService.checkAuth();
    setAppReady(true);
  }, []);

  const load = useCallback(async () => {
    const [sessions, appointments] = await Promise.all([
      apiClient.get<any[]>(ENDPOINTS.chat.sessions, { showToastOnError: false }),
      apiClient.get<{ upcoming: Appointment[] }>(ENDPOINTS.users.myAppointments, {
        showToastOnError: false,
      }),
    ]);

    if (sessions.success && Array.isArray(sessions.data)) {
      const latest = sessions.data
        .filter((s) => s.therapy_type !== "breathing_exercise")
        .sort(
          (a, b) =>
            new Date(b.updated_at || b.created_at).getTime() -
            new Date(a.updated_at || a.created_at).getTime(),
        )[0];
      setLastSession(
        latest
          ? {
              id: latest.session_id,
              title: latest.title || "New Chat",
              therapy: formatTherapy(latest.therapy_type),
            }
          : null,
      );
    }

    if (appointments.success && appointments.data?.upcoming?.length) {
      setNextAppointment(
        [...appointments.data.upcoming].sort(
          (a, b) => (sessionTimes(a)?.start.getTime() ?? Infinity) - (sessionTimes(b)?.start.getTime() ?? Infinity),
        )[0],
      );
    } else {
      setNextAppointment(null);
    }
  }, []);

  // Server decides if now is a good moment (max 1 a day, never after a low mood check).
  const [question, setQuestion] = useState<QuestionCardData | null>(null);
  const [checkupDue, setCheckupDue] = useState(false);
  const callUserKey = useAppSelector((st) => String(st.auth.user?.id ?? st.auth.user?.email ?? "me"));
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      if (appConfig.flag("question_cards")) {
        profileFacts.nextQuestion("today").then((res) => {
          if (alive && res.success) setQuestion(res.data ?? null);
        });
      } else {
        setQuestion(null);
      }
      syncUnsentCalls(callUserKey);
      apiClient.get<{ due: boolean }>("/users/wellness/checkups", { showToastOnError: false }).then((res) => {
        if (alive && res.success) setCheckupDue(!!res.data?.due && appConfig.flag("checkups"));
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      load();
      fetchUnreadCount().then(setUnreadCount);
    }, [load]),
  );
  useEffect(() => notificationEvents.subscribe(() => fetchUnreadCount().then(setUnreadCount)), []);

  const picked = MOODS.find((m) => m.id === mood);

  const resumeChat = () => {
    if (!lastSession) {
      router.push("/talk");
      return;
    }
    router.push({
      pathname: "/chat",
      params: { title: lastSession.title, therapy: lastSession.therapy, sessionId: lastSession.id },
    } as any);
  };

  return (
    <Screen glow withTabBar>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brand}>
          <LogoMark size={30} />
          <Text style={styles.brandText}>Soul AI</Text>
        </View>
        <View style={styles.headerRight}>
          <SosPill onPress={() => router.push("/sos")} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            onPress={() => router.push("/notifications" as any)}
            style={styles.bell}
            hitSlop={6}
          >
            <Feather name="bell" size={20} color={Palette.text} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profile"
            onPress={() => router.push("/profile")}
          >
            <UserAvatar size={44} />
          </Pressable>
        </View>
      </View>

      {/* Greeting */}
      <View style={{ gap: 4 }}>
        <SText variant="body" color={Palette.textMuted}>
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </SText>
        <SText variant="display">How are you{"\n"}feeling today?</SText>
      </View>

      {/* Your next session — the most time-sensitive thing, so it comes first */}
      {nextAppointment && (
        <SessionCard
          appointment={nextAppointment}
          onJoin={() =>
            router.push({
              pathname: "/call",
              params: {
                appointmentId: String(nextAppointment.id),
                peerName: nextAppointment.therapist_name,
                peerPhoto: nextAppointment.therapist_photo || "",
              },
            } as any)
          }
        />
      )}

      {/* Mood check-in */}
      <Card padding={Space.lg} style={{ gap: 14 }}>
        <Text style={styles.moodPrompt}>{picked ? "Thanks for checking in" : "Tap how you feel right now"}</Text>
        <View style={styles.moodRow}>
          {MOODS.map((m) => {
            const on = m.id === mood;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`I feel ${m.label}`}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptics.light();
                  setMood(m.id);
                }}
                style={[styles.moodItem, mood && !on && { opacity: 0.45 }]}
              >
                <MoodFace mood={m.id} color={m.glow} selected={on} size={44} />
                <Text style={[styles.moodLabel, on && styles.moodLabelOn]}>{m.label}</Text>
                <View style={[styles.moodDot, on && { backgroundColor: m.glow }]} />
              </Pressable>
            );
          })}
        </View>
        {picked && (
          <Animated.View entering={FadeIn.duration(250)} style={styles.suggestion}>
            <SText variant="bodySmall" color={Palette.textSoft} style={{ flex: 1 }}>
              {picked.suggestion}
            </SText>
            <View style={{ gap: 8 }}>
              <PillButton
                title={picked.cta}
                size="sm"
                onPress={() => router.push(picked.route as any)}
              />
              {picked.id === "hard" && (
                <PillButton title="SOS" variant="danger" size="sm" icon="phone" onPress={() => router.push("/sos")} />
              )}
            </View>
          </Animated.View>
        )}
      </Card>

      {/* Continue chat */}
      <Card tone="accent" padding={20} style={{ gap: 12 }}>
        <CompanionArt size={150} style={styles.cardOrb} />
        <View style={styles.eyebrow}>
          <Sparkle size={13} color={Palette.accentFg} />
          <SText variant="caption" color={Palette.accentFg}>
            {lastSession ? "Continue where you left off" : "Your AI companion"}
          </SText>
        </View>
        <SText variant="h2" numberOfLines={2} style={{ maxWidth: "80%" }}>
          {lastSession ? lastSession.title : "Start your first conversation"}
        </SText>
        <SText variant="bodySmall" color={Palette.textMuted} style={{ maxWidth: 240 }}>
          {lastSession
            ? lastSession.therapy
            : "Private and judgement-free. Talk about anything, any time."}
        </SText>
        <PillButton
          title={lastSession ? "Resume chat" : "Start talking"}
          variant="light"
          iconRight="arrow-right"
          onPress={resumeChat}
          style={{ alignSelf: "flex-start", marginTop: 2 }}
        />
      </Card>

      {/* One gentle "getting to know you" question, when it's a good moment */}
      {checkupDue ? (
        <Pressable
          onPress={() => router.push("/checkup" as any)}
          accessibilityRole="button"
          accessibilityLabel="Your 2-minute check-up is ready"
          style={({ pressed }) => [styles.checkupCard, pressed && { opacity: 0.88 }]}
        >
          <View style={styles.checkupIcon}>
            <Feather name="activity" size={18} color={Palette.accentInk} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.checkupTitle}>Your 2-minute check-up is ready</Text>
            <Text style={styles.checkupSub}>See how the last two weeks have really been</Text>
          </View>
          <Feather name="arrow-right" size={18} color={Palette.textMuted} />
        </Pressable>
      ) : question && (
        <QuestionCard
          key={question.key}
          item={question}
          onDone={() => setQuestion(null)}
        />
      )}

      {/* For you today */}
      <View style={{ gap: 12 }}>
        <SectionHeader
          title="For you today"
          actionLabel="See all"
          onAction={() => router.push("/heal")}
        />
        <View style={styles.tileRow}>
          <Pressable
            style={{ flex: 1 }}
            accessibilityRole="button"
            onPress={() => router.push("/breathing")}
          >
            <GlowTile tone="lime" style={styles.tile}>
              <View style={styles.tileTop}>
                <TileBadge>
                  <Feather name="wind" size={17} color={Palette.accentFg} />
                </TileBadge>
                <MetaPill label="Guided" />
              </View>
              <BreathRings size={84} style={styles.tileArt} />
              <View>
                <SText variant="heading" color={Palette.accentInk}>
                  Breathing
                </SText>
                <SText variant="caption" color="#1F2A00">
                  A few minutes of calm
                </SText>
              </View>
            </GlowTile>
          </Pressable>
          <Pressable
            style={{ flex: 1 }}
            accessibilityRole="button"
            onPress={() => router.push("/sound-healing-flow")}
          >
            <GlowTile tone="grey" style={styles.tile}>
              <View style={styles.tileTop}>
                <TileBadge tone="light">
                  <Feather name="headphones" size={16} color={Palette.ink} />
                </TileBadge>
                <MetaPill label="Soundscapes" />
              </View>
              <SoundWave height={52} color="rgba(10,10,10,0.72)" style={styles.tileArt} />
              <View>
                <SText variant="heading" color={Palette.ink}>
                  Sound healing
                </SText>
                <SText variant="caption" color="#26262A">
                  Wind down with sound
                </SText>
              </View>
            </GlowTile>
          </Pressable>
        </View>
      </View>

      {/* Gentle, optional personalisation */}
      <PersonalizeCard />

      {/* No session booked: gently introduce human therapists */}
      {!nextAppointment && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Meet a licensed therapist"
          onPress={() => router.push("/human-therapists")}
          style={({ pressed }) => pressed && { opacity: 0.9 }}
        >
          <Card style={styles.therapistPromo}>
            <Illustration name="therapist" size={112} glow={false} />
            <View style={{ flex: 1, gap: 4 }}>
              <SText variant="heading">Talk to a real therapist</SText>
              <SText variant="caption" color={Palette.textMuted}>
                Licensed professionals, private video sessions.
              </SText>
              <View style={styles.promoLink}>
                <SText variant="label" color={Palette.accentFg}>
                  Browse therapists
                </SText>
                <Feather name="arrow-right" size={14} color={Palette.accentFg} />
              </View>
            </View>
          </Card>
        </Pressable>
      )}

    </Screen>
  );
}

const styles = StyleSheet.create({
  checkupCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  checkupIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  checkupTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  checkupSub: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Palette.black,
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Palette.accentInk,
  },
  therapistPromo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingLeft: Space.sm,
  },
  promoLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandText: {
    fontFamily: FontFamily.semibold,
    fontSize: 20,
    color: Palette.text,
    letterSpacing: -0.2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  moodPrompt: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textMuted,
  },
  moodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  moodItem: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  moodLabelOn: {
    color: Palette.text,
    fontFamily: FontFamily.bold,
  },
  moodDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "transparent",
  },
  moodOrb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  moodLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textSoft,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Palette.surfaceRaised,
  },
  cardOrb: {
    position: "absolute",
    right: 4,
    top: 22,
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tileArt: {
    alignSelf: "center",
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tileRow: {
    flexDirection: "row",
    gap: 12,
  },
  tile: {
    height: 196,
    padding: 14,
    justifyContent: "space-between",
  },
  session: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  dateBox: {
    width: 54,
    height: 58,
    borderRadius: 18,
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  dateWeekday: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  dateDay: {
    fontFamily: FontFamily.medium,
    fontSize: 24,
    lineHeight: 26,
    color: Palette.ink,
  },
  sessionArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.ink,
    alignItems: "center",
    justifyContent: "center",
  },
});
