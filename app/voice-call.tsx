/**
 * Voice call with Soul. Talk naturally; Soul answers in your language. Captions show the last few
 * lines. Recent calls are remembered on this phone (local database) so Soul can follow up.
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { SoulVoiceCall, VoiceDisplay, VoiceStatus } from "@/utils/soulVoice";
import { TherapistMatches } from "@/components/chat/TherapistMatches";
import { ReminderSetCard } from "@/components/chat/SoulReminders";
import { SessionCard } from "@/components/therapist/UpcomingAppointments";
import { router } from "expo-router";
import { VoiceLine } from "@/utils/voiceStore";
import { Feather } from "@expo/vector-icons";
import { useKeepAwake } from "expo-keep-awake";
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const STATUS_TEXT: Record<VoiceStatus, string> = {
  connecting: "Connecting to Soul…",
  listening: "Listening",
  speaking: "Soul is speaking",
  ended: "Call ended",
  error: "Couldn’t connect",
};

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function VoiceCallScreen() {
  useKeepAwake();
  const user = useAppSelector((s) => s.auth.user);
  const userKey = String(user?.id ?? user?.email ?? "me");
  const [status, setStatus] = useState<VoiceStatus>("connecting");
  const [lines, setLines] = useState<VoiceLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [display, setDisplay] = useState<VoiceDisplay | null>(null);
  const callRef = useRef<SoulVoiceCall | null>(null);

  useEffect(() => {
    const call = new SoulVoiceCall(userKey, { onStatus: setStatus, onLines: setLines, onError: setError, onDisplay: setDisplay });
    callRef.current = call;
    call.start();
    return () => {
      call.end();
    };
  }, [userKey]);

  useEffect(() => {
    if (status === "connecting" || status === "ended" || status === "error") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  // Breathing ring: slow while listening, livelier while Soul speaks.
  const pulse = useSharedValue(0);
  useEffect(() => {
    const dur = status === "speaking" ? 700 : 1800;
    pulse.value = 0;
    pulse.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [status, pulse]);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * (status === "speaking" ? 0.16 : 0.08) }],
    opacity: 0.35 + pulse.value * 0.4,
  }));

  const hangUp = async () => {
    haptics.selection();
    await callRef.current?.end();
    goBack("/(tabs)/talk");
  };

  const toggleMute = () => {
    haptics.selection();
    const next = !muted;
    setMuted(next);
    callRef.current?.setMuted(next);
  };

  const captions = lines.slice(display ? -1 : -3);

  const playAfterCall = async (s: any) => {
    haptics.selection();
    await callRef.current?.end();
    router.replace({
      pathname: "/sound-healing-flow/now-playing",
      params: { id: String(s.id), url: s.sound, title: s.short_name, artist: "Soul", image: s.image || "" },
    } as any);
  };
  const done = status === "ended" || status === "error";

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.top}>
          <Text style={styles.title}>Voice call with Soul</Text>
          <Text style={styles.timer}>{status === "connecting" ? " " : fmt(seconds)}</Text>
        </View>

        <View style={styles.center}>
          <View style={styles.orbWrap}>
            <Animated.View style={[styles.ring, ringStyle]} />
            <View style={styles.orb}>
              <Image source={require("@/assets/images/logo-mark.png")} style={styles.logo} resizeMode="contain" />
            </View>
          </View>
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {muted && !done ? "You’re muted" : STATUS_TEXT[status]}
          </Text>
          {!!error && <Text style={styles.error}>{error}</Text>}
        </View>

        {display && (
          <ScrollView style={styles.cards} contentContainerStyle={{ gap: 10, paddingBottom: 6 }}>
            {!!display.therapist_matches.length && <TherapistMatches matches={display.therapist_matches} />}
            {display.reminders_set.map((r: any) => (
              <ReminderSetCard key={r.id} reminder={r} />
            ))}
            {display.sessions_shown.map((a: any) => (
              <SessionCard
                key={a.id}
                appointment={a}
                onJoin={async () => {
                  await callRef.current?.end();
                  router.replace({ pathname: "/call", params: { appointmentId: String(a.id), peerName: a.therapist_name, peerPhoto: a.therapist_photo || "" } } as any);
                }}
              />
            ))}
            {display.sound && (
              <Pressable onPress={() => playAfterCall(display.sound)} style={styles.sound} accessibilityRole="button" accessibilityLabel={`Play ${display.sound.short_name} after the call`}>
                <View style={styles.soundIcon}>
                  <Feather name="music" size={18} color={Palette.accentInk} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.soundTitle} numberOfLines={1}>{display.sound.short_name}</Text>
                  <Text style={styles.soundSub}>Tap to end the call and play</Text>
                </View>
                <Feather name="play" size={18} color={Palette.text} />
              </Pressable>
            )}
          </ScrollView>
        )}

        <View style={[styles.captions, display && { minHeight: 60 }]}>
          {captions.map((l, i) => (
            <Animated.Text
              key={`${lines.length - captions.length + i}`}
              entering={FadeIn.duration(200)}
              style={[styles.caption, l.who === "user" && styles.captionUser, i < captions.length - 1 && { opacity: 0.55 }]}
              numberOfLines={3}
            >
              {l.text}
            </Animated.Text>
          ))}
        </View>

        <View style={styles.controls}>
          {!done && (
            <Pressable
              onPress={toggleMute}
              accessibilityRole="button"
              accessibilityLabel={muted ? "Unmute" : "Mute"}
              style={({ pressed }) => [styles.ctrl, muted && styles.ctrlOn, pressed && { opacity: 0.8 }]}
            >
              <Feather name={muted ? "mic-off" : "mic"} size={24} color={muted ? Palette.accentInk : Palette.text} />
            </Pressable>
          )}
          <Pressable
            onPress={hangUp}
            accessibilityRole="button"
            accessibilityLabel={done ? "Close" : "End call"}
            style={({ pressed }) => [styles.ctrl, styles.end, pressed && { opacity: 0.85 }]}
          >
            <Feather name={done ? "x" : "phone-off"} size={26} color="#fff" />
          </Pressable>
        </View>
        <Text style={styles.note}>Soul is an AI companion. In an emergency, call 112.</Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  safe: { flex: 1, paddingHorizontal: 24 },
  top: { alignItems: "center", paddingTop: 16, gap: 4 },
  title: { fontFamily: FontFamily.medium, fontSize: 15, color: Palette.textMuted },
  timer: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text, fontVariant: ["tabular-nums"] },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 22 },
  orbWrap: { width: 220, height: 220, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 220, height: 220, borderRadius: 110, backgroundColor: accentA(0.22) },
  orb: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: accentA(0.4),
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 70, height: 76 },
  status: { fontFamily: FontFamily.semibold, fontSize: 20, color: Palette.text },
  error: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 21, color: Palette.textMuted, textAlign: "center" },
  cards: { maxHeight: 300, marginBottom: 8 },
  sound: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.35),
  },
  soundIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  soundTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  soundSub: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  captions: { minHeight: 150, justifyContent: "flex-end", gap: 10, paddingBottom: 18 },
  caption: { fontFamily: FontFamily.regular, fontSize: 17, lineHeight: 24, color: Palette.text, textAlign: "center" },
  captionUser: { color: Palette.accentFg },
  controls: { flexDirection: "row", justifyContent: "center", gap: 28, paddingBottom: 14 },
  ctrl: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  ctrlOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  end: { backgroundColor: "#E5484D", borderColor: "#E5484D" },
  note: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle, textAlign: "center", paddingBottom: 8 },
});
