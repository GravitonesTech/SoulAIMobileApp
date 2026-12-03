/**
 * Reminders Soul set for the user (water, breaks, sleep…), pushed by the server.
 *  - ReminderSetCard: shown in chat right after Soul sets one, with a "Stop" link.
 *  - SoulRemindersList: all active ones, on the Reminders screen, each removable.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

export type SoulReminder = { id: number; text: string; kind: string; schedule: string; active?: boolean };

const quiet = { showToastOnError: false };

export function ReminderSetCard({ reminder }: { reminder: SoulReminder }) {
  const [stopped, setStopped] = useState(reminder.active === false);
  const stop = async () => {
    haptics.selection();
    const res = await apiClient.delete(ENDPOINTS.users.soulReminder(reminder.id), quiet);
    if (res.success) setStopped(true);
    else toast.error("Couldn’t stop it", "Please try again.");
  };
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={styles.card}>
      <View style={styles.icon}>
        <Feather name={stopped ? "bell-off" : "bell"} size={16} color={Palette.accentInk} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title} numberOfLines={2}>
          {reminder.text}
        </Text>
        <Text style={styles.sub}>{stopped ? "Stopped" : reminder.schedule}</Text>
      </View>
      {!stopped && (
        <Pressable onPress={stop} hitSlop={8} accessibilityRole="button" accessibilityLabel="Stop this reminder">
          <Text style={styles.stop}>Stop</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

export function SoulRemindersList() {
  const [items, setItems] = useState<SoulReminder[] | null>(null);
  const load = useCallback(async () => {
    const res = await apiClient.get<SoulReminder[]>(ENDPOINTS.users.soulReminders, quiet);
    setItems(res.success && res.data ? res.data : []);
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  const remove = async (r: SoulReminder) => {
    haptics.selection();
    setItems((prev) => prev?.filter((x) => x.id !== r.id) ?? prev);
    const res = await apiClient.delete(ENDPOINTS.users.soulReminder(r.id), quiet);
    if (!res.success) {
      toast.error("Couldn’t remove it", "Please try again.");
      load();
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.section}>Reminders from Soul</Text>
      {items === null ? null : items.length === 0 ? (
        <Text style={styles.empty}>
          None yet. Ask Soul in chat, like “remind me to drink water every 2 hours”.
        </Text>
      ) : (
        items.map((r) => (
          <View key={r.id} style={[styles.card, styles.listCard]}>
            <View style={styles.icon}>
              <Feather name="bell" size={16} color={Palette.accentInk} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title} numberOfLines={2}>
                {r.text}
              </Text>
              <Text style={styles.sub}>{r.schedule}</Text>
            </View>
            <Pressable onPress={() => remove(r)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove reminder: ${r.text}`}>
              <Feather name="trash-2" size={17} color={Palette.textMuted} />
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    marginLeft: 36,
    marginBottom: 14,
    borderRadius: Radius.md,
    backgroundColor: accentA(0.08),
    borderWidth: 1,
    borderColor: accentA(0.3),
  },
  listCard: { marginLeft: 0, marginBottom: 0, backgroundColor: Palette.surface, borderColor: Palette.border },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  sub: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  stop: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.textSoft, textDecorationLine: "underline" },
  section: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  empty: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
});
