/**
 * Alarm-style popup for a reminder that arrives while the app is open: a soft chime, a vibration
 * pattern, and three clear actions: Done, Snooze 10 min, or Stop this reminder.
 * Mounted once at the root; opened by reminderAlarm.show() from the notification handler.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, accentA, isDark } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, Vibration, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export type AlarmPayload = { reminderId?: string; title: string; body: string };

type Listener = (p: AlarmPayload) => void;
let listener: Listener | null = null;

export const reminderAlarm = {
  show(p: AlarmPayload) {
    listener?.(p);
  },
};

const PATTERN = [0, 500, 300, 500, 300, 500];

export function ReminderAlarm() {
  const [alarm, setAlarm] = useState<AlarmPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const player = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const ring = useSharedValue(0);

  useEffect(() => {
    listener = (p) => setAlarm(p);
    return () => {
      listener = null;
    };
  }, []);

  useEffect(() => {
    if (!alarm) return;
    // Chime (also on silent mode) + vibration, then a gentle repeat after a few seconds.
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    try {
      player.current?.remove();
      player.current = createAudioPlayer(require("@/assets/sounds/reminder-chime.wav"));
      player.current.play();
    } catch {}
    Vibration.vibrate(PATTERN);
    const again = setTimeout(() => {
      try {
        player.current?.seekTo(0);
        player.current?.play();
      } catch {}
      Vibration.vibrate(PATTERN);
    }, 6000);
    ring.value = withRepeat(
      withSequence(
        withTiming(-12, { duration: 90, easing: Easing.linear }),
        withTiming(12, { duration: 180, easing: Easing.linear }),
        withTiming(0, { duration: 90, easing: Easing.linear }),
        withTiming(0, { duration: 900 }),
      ),
      -1,
    );
    return () => {
      clearTimeout(again);
      Vibration.cancel();
      try {
        player.current?.pause();
      } catch {}
    };
  }, [alarm]);

  const bell = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring.value}deg` }] }));

  const close = () => {
    Vibration.cancel();
    try {
      player.current?.pause();
    } catch {}
    setAlarm(null);
    setBusy(false);
  };

  const done = () => {
    haptics.success();
    toast.success("Nice 🙂", "Good job looking after yourself.");
    close();
  };

  const snooze = async () => {
    if (!alarm) return;
    setBusy(true);
    const res = await apiClient.post(
      ENDPOINTS.users.soulReminders,
      { text: alarm.body.slice(0, 140), kind: "once", in_minutes: 10 },
      { showToastOnError: false },
    );
    if (res.success) toast.success("Snoozed", "I'll remind you again in 10 minutes.");
    else toast.error("Couldn’t snooze", "Please try again.");
    close();
  };

  const stop = async () => {
    if (!alarm?.reminderId) return close();
    setBusy(true);
    const res = await apiClient.delete(ENDPOINTS.users.soulReminder(Number(alarm.reminderId)), { showToastOnError: false });
    if (res.success) toast.success("Stopped", "You won’t get this reminder anymore.");
    else toast.error("Couldn’t stop it", "You can stop it in Settings → Reminders.");
    close();
  };

  return (
    <Modal transparent visible={!!alarm} animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeIn.duration(250)} style={styles.card}>
          <Animated.View style={[styles.bell, bell]}>
            <Feather name="bell" size={34} color={Palette.accentInk} />
          </Animated.View>
          <Text style={styles.kicker}>{alarm?.title || "A little reminder from Soul"}</Text>
          <Text style={styles.body}>{alarm?.body}</Text>
          <Text style={styles.time}>{new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</Text>

          <Pressable onPress={done} disabled={busy} style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Feather name="check" size={18} color={Palette.accentInk} />
            <Text style={styles.primaryText}>Done</Text>
          </Pressable>
          <View style={styles.row}>
            <Pressable onPress={snooze} disabled={busy} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.8 }]} accessibilityRole="button">
              <Feather name="clock" size={16} color={Palette.text} />
              <Text style={styles.secondaryText}>Snooze 10 min</Text>
            </Pressable>
            {!!alarm?.reminderId && (
              <Pressable onPress={stop} disabled={busy} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                <Feather name="bell-off" size={16} color={Palette.text} />
                <Text style={styles.secondaryText}>Stop reminder</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: isDark ? "rgba(0,0,0,0.78)" : "rgba(10,10,10,0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 380,
    padding: 24,
    gap: 12,
    alignItems: "center",
    borderRadius: 28,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.35),
  },
  bell: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  kicker: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted, textAlign: "center" },
  body: { fontFamily: FontFamily.semibold, fontSize: 22, lineHeight: 29, color: Palette.text, textAlign: "center" },
  time: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textSubtle, marginBottom: 8 },
  primary: {
    alignSelf: "stretch",
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Palette.accent,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.accentInk },
  row: { flexDirection: "row", gap: 10, alignSelf: "stretch" },
  secondary: {
    flex: 1,
    height: 46,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.text },
});
