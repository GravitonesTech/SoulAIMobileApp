/**
 * "Life right now": the big moments a user is going through (new city, breakup, new parent…).
 * Saved on the profile so Soul keeps it in mind and brings it up only when it's relevant.
 */
import { IconButton, PillButton, SText } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type Moment = { id: string; title: string; hint: string; icon: keyof typeof Feather.glyphMap };

export const LIFE_MOMENTS: Moment[] = [
  { id: "new_city", title: "New city", hint: "Loneliness, routines, finding your people", icon: "map-pin" },
  { id: "first_job", title: "New or first job", hint: "Imposter feelings, managers, boundaries", icon: "briefcase" },
  { id: "breakup", title: "Breakup", hint: "Grief, sleep, the urge to text back", icon: "heart" },
  { id: "new_parent", title: "New parent", hint: "Exhaustion, identity, asking for help", icon: "sun" },
  { id: "loss", title: "Losing someone", hint: "Grief, one day at a time", icon: "cloud" },
  { id: "wedding", title: "Wedding season", hint: "Family expectations and pressure", icon: "star" },
  { id: "exams", title: "Exams", hint: "Boards, JEE, NEET, UPSC, semesters", icon: "book-open" },
  { id: "job_search", title: "Looking for a job", hint: "Rejections, waiting, self-doubt", icon: "search" },
];

const MAX = 4;

export default function LifeMomentsScreen() {
  const dispatch = useAppDispatch();
  const saved: string[] = useAppSelector((s) => s.auth.user?.life_moments) ?? [];
  const [picked, setPicked] = useState<string[]>(saved);
  const [saving, setSaving] = useState(false);

  const toggle = (id: string) => {
    haptics.selection();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]));
  };

  const save = async () => {
    setSaving(true);
    const res = await apiClient.patch(ENDPOINTS.users.me, { life_moments: picked });
    setSaving(false);
    if (res.success && res.data) {
      dispatch(updateUser(res.data));
      haptics.success();
      toast.success("Saved", picked.length ? "Soul will keep this in mind." : "Cleared.");
      goBack("/profile");
    } else {
      toast.error("Couldn’t save", res.message || "Please try again.");
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack("/profile")} />
          <SText variant="heading">Life right now</SText>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.lead}>
            Going through something big? Pick up to {MAX}. Soul will keep it in mind and bring it up only when it helps.
          </Text>
          <View style={styles.grid}>
            {LIFE_MOMENTS.map((m, i) => {
              const on = picked.includes(m.id);
              return (
                <Animated.View key={m.id} entering={FadeInDown.delay(i * 30).duration(220)} style={styles.cell}>
                  <Pressable
                    onPress={() => toggle(m.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${m.title}. ${m.hint}`}
                    style={({ pressed }) => [styles.card, on && styles.cardOn, pressed && { opacity: 0.85 }]}
                  >
                    <View style={styles.cardTop}>
                      <View style={[styles.icon, on && { backgroundColor: Palette.accent }]}>
                        <Feather name={m.icon} size={18} color={on ? Palette.accentInk : Palette.accentFg} />
                      </View>
                      {on && <Feather name="check-circle" size={20} color={Palette.accentFg} />}
                    </View>
                    <Text style={styles.title}>{m.title}</Text>
                    <Text style={styles.hint}>{m.hint}</Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
          <Text style={styles.privacy}>
            <Feather name="lock" size={12} color={Palette.textSubtle} /> Private to you and Soul. Change or clear it any time.
          </Text>
        </ScrollView>
        <View style={styles.footer}>
          <PillButton
            title={picked.length ? "Save" : saved.length ? "Clear and save" : "Save"}
            size="lg"
            fullWidth
            loading={saving}
            disabled={saving || (picked.length === 0 && saved.length === 0)}
            onPress={save}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  scroll: { padding: Space.screen, gap: Space.lg, paddingBottom: 40 },
  lead: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22, color: Palette.textMuted },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  cell: { width: "50%", padding: 6 },
  card: {
    minHeight: 136,
    padding: 14,
    gap: 6,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardOn: { borderColor: Palette.accent, backgroundColor: accentA(0.08) },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: accentA(0.14) },
  title: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  hint: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
  privacy: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle, textAlign: "center" },
  footer: { paddingHorizontal: Space.screen, paddingTop: 8, paddingBottom: 8 },
});
