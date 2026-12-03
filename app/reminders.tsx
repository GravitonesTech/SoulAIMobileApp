/**
 * Opt-in daily check-in reminder. The server sends one gentle push a day at the chosen
 * local time (see user-service cron `send_wellness_reminders`).
 */
import { Illustration } from "@/components/illustrations";
import { IconButton, PillButton, SText } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles } from "@/constants/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { NotificationService } from "@/utils/notificationService";
import { toast } from "@/utils/toast";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";
import { SoulRemindersList } from "@/components/chat/SoulReminders";

const PRESETS = [
  { label: "Morning", time: "08:00" },
  { label: "Afternoon", time: "13:00" },
  { label: "Evening", time: "20:00" },
  { label: "Night", time: "22:00" },
];

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const pretty = (hhmm: string) => toDate(hhmm).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export default function RemindersScreen() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user) as any;

  const [enabled, setEnabled] = useState<boolean>(!!user?.reminder_enabled);
  const [time, setTime] = useState<string>(user?.reminder_time || "20:00");
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const timezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    } catch {
      return "Asia/Kolkata";
    }
  }, []);

  const dirty = enabled !== !!user?.reminder_enabled || (enabled && time !== (user?.reminder_time || ""));

  const save = async () => {
    setSaving(true);
    if (enabled) {
      const granted = await NotificationService.checkPermission().catch(() => false);
      if (!granted) {
        setSaving(false);
        toast.error("Notifications are off", "Allow notifications for Soul AI in your phone's Settings to get reminders.");
        return;
      }
    }
    const res = await apiClient.patch(ENDPOINTS.users.me, {
      reminder_enabled: enabled,
      ...(enabled ? { reminder_time: time, reminder_timezone: timezone } : {}),
    });
    setSaving(false);
    if (res.success && res.data) {
      dispatch(updateUser(res.data));
      haptics.success();
      toast.success(enabled ? "Reminder set" : "Reminder off", enabled ? `We'll check in daily at ${pretty(time)}.` : "You won't get daily check-ins.");
      router.canGoBack() ? goBack() : router.replace("/today");
    } else {
      toast.error("Couldn't save", res.message || "Please try again.");
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack()} />
          <SText variant="heading">Daily check-in</SText>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={{ alignItems: "center" }}>
            <Illustration name="bell" size={180} animated />
            <Text style={styles.title}>A gentle nudge, once a day</Text>
            <Text style={styles.subtitle}>
              A short reminder to pause, breathe or check in with how you feel. No streaks, no pressure.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Daily reminder</Text>
                <Text style={styles.rowHint}>{enabled ? `Every day at ${pretty(time)}` : "Off"}</Text>
              </View>
              <Switch
                value={enabled}
                onValueChange={(v) => {
                  haptics.selection();
                  setEnabled(v);
                }}
                trackColor={{ false: Palette.surfaceRaised, true: Palette.accentMid }}
                thumbColor={enabled ? Palette.accent : "#f4f4f5"}
                ios_backgroundColor={Palette.surfaceRaised}
                accessibilityLabel="Daily reminder"
              />
            </View>

            {enabled && (
              <>
                <View style={styles.presets}>
                  {PRESETS.map((p) => {
                    const on = p.time === time;
                    return (
                      <Pressable
                        key={p.time}
                        onPress={() => {
                          haptics.selection();
                          setTime(p.time);
                          setShowPicker(false);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        style={[styles.preset, on && styles.presetOn]}
                      >
                        <Text style={[styles.presetLabel, on && { color: Palette.accentInk }]}>{p.label}</Text>
                        <Text style={[styles.presetTime, on && { color: Palette.accentText }]}>{pretty(p.time)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable onPress={() => setShowPicker((v) => !v)} style={styles.custom} accessibilityRole="button">
                  <Text style={styles.customText}>
                    {PRESETS.some((p) => p.time === time) ? "Choose another time" : `Custom: ${pretty(time)}`}
                  </Text>
                </Pressable>
                {showPicker && (
                  <DateTimePicker
                    value={toDate(time)}
                    mode="time"
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    themeVariant="dark"
                    onChange={(e, d) => {
                      if (Platform.OS === "android") setShowPicker(false);
                      if (d) setTime(toHHMM(d));
                    }}
                  />
                )}
              </>
            )}
          </View>

          <SoulRemindersList />

          <Text style={styles.note}>Times follow your phone&apos;s timezone ({timezone}).</Text>
        </ScrollView>

        <View style={styles.footer}>
          <PillButton title="Save" size="lg" fullWidth loading={saving} disabled={!dirty} onPress={save} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.screen,
    paddingVertical: Space.sm,
  },
  scroll: { padding: Space.screen, gap: Space.xl },
  title: { ...TextStyles.title, color: Palette.text, textAlign: "center", marginTop: Space.sm },
  subtitle: { ...TextStyles.bodySmall, color: Palette.textMuted, textAlign: "center", marginTop: 6, maxWidth: 320 },
  card: {
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    gap: Space.lg,
  },
  switchRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  rowTitle: { ...TextStyles.heading, color: Palette.text },
  rowHint: { ...TextStyles.caption, color: Palette.textMuted, marginTop: 2 },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: Space.sm },
  preset: {
    flexGrow: 1,
    flexBasis: "45%",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.sm + 4,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  presetOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  presetLabel: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  presetTime: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted, marginTop: 2 },
  custom: { alignSelf: "center", paddingVertical: 4 },
  customText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentFg },
  note: { ...TextStyles.caption, color: Palette.textSubtle, textAlign: "center" },
  footer: { paddingHorizontal: Space.screen, paddingTop: Space.sm },
});
