/**
 * What Soul may send you, and when. The notification engine reads these on the server:
 * switch a kind off, set quiet hours, choose your morning and evening time and the language.
 */
import { Illustration } from "@/components/illustrations";
import { IconButton, PillButton, SText } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { NotificationService } from "@/utils/notificationService";
import { toast } from "@/utils/toast";
import DateTimePicker from "@react-native-community/datetimepicker";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Prefs {
  enabled: boolean;
  cats: Record<string, boolean>;
  quiet_start: string;
  quiet_end: string;
  morning_time: string;
  evening_time: string;
  lang: string;
}

const KINDS: { key: string; title: string; hint: string }[] = [
  { key: "daily", title: "Daily rhythm", hint: "A good morning, an evening wind-down, a bedtime nudge" },
  { key: "care", title: "Care and check-ins", hint: "Gentle follow-ups, checking in when you've been away" },
  { key: "progress", title: "Progress", hint: "Streaks, wins, your week in review, check-ups" },
  { key: "tips", title: "Tips and questions", hint: "A small tip or question now and then" },
];
const LANGS = [
  { key: "auto", label: "Match my chats" },
  { key: "en", label: "English" },
  { key: "hinglish", label: "Hinglish" },
  { key: "hi", label: "हिन्दी" },
];

const toDate = (hhmm: string) => {
  const [h, m] = (hhmm || "08:00").split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const pretty = (hhmm: string) => toDate(hhmm).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function TimeRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.timeRow} accessibilityRole="button" accessibilityLabel={`${label}, ${pretty(value)}`}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.timeValue}>{pretty(value)}</Text>
      </Pressable>
      {open && (
        <DateTimePicker
          value={toDate(value)}
          mode="time"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          themeVariant="dark"
          onChange={(_e, d) => {
            if (Platform.OS === "android") setOpen(false);
            if (d) onChange(toHHMM(d));
          }}
        />
      )}
    </View>
  );
}

export default function NotificationSettingsScreen() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [orig, setOrig] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient.get<Prefs>(ENDPOINTS.users.notifPrefs).then((res) => {
      if (res.success && res.data) {
        setPrefs(res.data);
        setOrig(JSON.stringify(res.data));
      } else {
        setFailed(true);
      }
    });
  }, []);

  const set = (patch: Partial<Prefs>) => prefs && setPrefs({ ...prefs, ...patch });
  const dirty = !!prefs && JSON.stringify(prefs) !== orig;

  const save = async () => {
    if (!prefs) return;
    setSaving(true);
    if (prefs.enabled) {
      const granted = await NotificationService.checkPermission().catch(() => false);
      if (!granted) {
        toast.error("Notifications are off", "Allow notifications for Soul AI in your phone's Settings to hear from Soul.");
      }
    }
    const res = await apiClient.put<Prefs>(ENDPOINTS.users.notifPrefs, {
      enabled: prefs.enabled,
      cats: prefs.cats,
      quiet_start: prefs.quiet_start,
      quiet_end: prefs.quiet_end,
      morning_time: prefs.morning_time,
      evening_time: prefs.evening_time,
      lang: prefs.lang,
    });
    setSaving(false);
    if (res.success && res.data) {
      setPrefs(res.data);
      setOrig(JSON.stringify(res.data));
      haptics.success();
      toast.success("Saved", "Soul will follow these from now on.");
    } else {
      toast.error("Couldn't save", res.message || "Please try again.");
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack()} />
          <SText variant="heading">Soul&apos;s notifications</SText>
          <View style={{ width: 44 }} />
        </View>

        {!prefs ? (
          <View style={styles.center}>{failed ? <Text style={styles.rowHint}>Couldn&apos;t load your settings. Please try again later.</Text> : <ActivityIndicator color={Palette.accent} />}</View>
        ) : (
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={{ alignItems: "center" }}>
              <Illustration name="bell" size={150} animated />
              <Text style={styles.title}>Cozy nudges, on your terms</Text>
              <Text style={styles.subtitle}>Soul may say good morning, check in after a long day, or cheer a small win. Choose what you want to hear.</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Messages from Soul</Text>
                  <Text style={styles.rowHint}>{prefs.enabled ? "On" : "Off. Reminders you set yourself still arrive."}</Text>
                </View>
                <Switch
                  value={prefs.enabled}
                  onValueChange={(v) => {
                    haptics.selection();
                    set({ enabled: v });
                  }}
                  trackColor={{ false: Palette.surfaceRaised, true: Palette.accentMid }}
                  thumbColor={prefs.enabled ? Palette.accent : "#f4f4f5"}
                  ios_backgroundColor={Palette.surfaceRaised}
                  accessibilityLabel="Messages from Soul"
                />
              </View>
            </View>

            {prefs.enabled && (
              <>
                <View style={styles.card}>
                  {KINDS.map((k) => (
                    <View key={k.key} style={styles.switchRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowTitle}>{k.title}</Text>
                        <Text style={styles.rowHint}>{k.hint}</Text>
                      </View>
                      <Switch
                        value={!!prefs.cats[k.key]}
                        onValueChange={(v) => {
                          haptics.selection();
                          set({ cats: { ...prefs.cats, [k.key]: v } });
                        }}
                        trackColor={{ false: Palette.surfaceRaised, true: Palette.accentMid }}
                        thumbColor={prefs.cats[k.key] ? Palette.accent : "#f4f4f5"}
                        ios_backgroundColor={Palette.surfaceRaised}
                        accessibilityLabel={k.title}
                      />
                    </View>
                  ))}
                </View>

                <View style={styles.card}>
                  <TimeRow label="Good morning at" value={prefs.morning_time} onChange={(v) => set({ morning_time: v })} />
                  <TimeRow label="Evening check-in at" value={prefs.evening_time} onChange={(v) => set({ evening_time: v })} />
                </View>

                <View style={styles.card}>
                  <Text style={styles.rowTitle}>Quiet hours</Text>
                  <Text style={styles.rowHint}>Soul stays silent between these times.</Text>
                  <TimeRow label="From" value={prefs.quiet_start} onChange={(v) => set({ quiet_start: v })} />
                  <TimeRow label="Until" value={prefs.quiet_end} onChange={(v) => set({ quiet_end: v })} />
                </View>

                <View style={styles.card}>
                  <Text style={styles.rowTitle}>Language</Text>
                  <View style={styles.chips}>
                    {LANGS.map((l) => {
                      const on = prefs.lang === l.key;
                      return (
                        <Pressable
                          key={l.key}
                          onPress={() => {
                            haptics.selection();
                            set({ lang: l.key });
                          }}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: on }}
                          style={[styles.chip, on && styles.chipOn]}
                        >
                          <Text style={[styles.chipText, on && { color: Palette.accentInk }]}>{l.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            )}
            <Text style={styles.note}>Times follow your phone&apos;s clock and timezone.</Text>
          </ScrollView>
        )}

        {prefs && (
          <View style={styles.footer}>
            <PillButton title="Save" size="lg" fullWidth loading={saving} disabled={!dirty} onPress={save} />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: Space.screen },
  scroll: { padding: Space.screen, gap: Space.lg },
  title: { ...TextStyles.title, color: Palette.text, textAlign: "center", marginTop: Space.sm },
  subtitle: { ...TextStyles.bodySmall, color: Palette.textMuted, textAlign: "center", marginTop: 6, maxWidth: 320 },
  card: { borderRadius: Radius.lg, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, padding: Space.lg, gap: Space.lg },
  switchRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  rowTitle: { ...TextStyles.heading, color: Palette.text },
  rowHint: { ...TextStyles.caption, color: Palette.textMuted, marginTop: 2 },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  timeValue: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.accentFg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Space.sm },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: Radius.sm + 4, backgroundColor: Palette.surfaceRaised, borderWidth: 1, borderColor: Palette.border },
  chipOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  chipText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  note: { ...TextStyles.caption, color: Palette.textSubtle, textAlign: "center" },
  footer: { paddingHorizontal: Space.screen, paddingTop: Space.sm },
});
