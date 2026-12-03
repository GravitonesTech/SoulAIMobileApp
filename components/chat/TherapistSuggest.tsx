/** When Soul suggests talking to a person: two well-rated therapists with a direct way to book. */
import { UserAvatarImage } from "@/components/chat/UserAvatarImage";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Therapist } from "@/types/therapist";
import { apiClient } from "@/utils/api";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

let cache: Therapist[] | null = null;

export function TherapistSuggest() {
  const [list, setList] = useState<Therapist[] | null>(cache);

  useEffect(() => {
    if (cache) return;
    apiClient.get<Therapist[]>(ENDPOINTS.users.topRatedTherapists, { showToastOnError: false }).then((res) => {
      cache = (res.data ?? []).filter((t) => t.is_approved !== false).slice(0, 2);
      setList(cache);
    });
  }, []);

  const open = (t: Therapist) =>
    router.push({ pathname: "/therapist-details", params: { id: String(t.id), therapistJson: JSON.stringify(t) } } as any);

  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.wrap}>
      <Text style={styles.title}>Talk to a therapist</Text>
      {(list ?? []).map((t) => (
        <Pressable key={t.id} onPress={() => open(t)} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
          <UserAvatarImage uri={t.profile_photo} name={t.full_name} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {t.full_name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {[(t.specialization || []).slice(0, 2).join(" · "), t.session_cost ? `₹${Math.round(t.session_cost)}` : null]
                .filter(Boolean)
                .join("  ·  ")}
            </Text>
          </View>
          <View style={styles.book}>
            <Text style={styles.bookText}>Book</Text>
          </View>
        </Pressable>
      ))}
      <Pressable onPress={() => router.push("/(tabs)/human-therapists" as any)} accessibilityRole="button" style={styles.all}>
        <Text style={styles.allText}>See all therapists</Text>
        <Feather name="arrow-right" size={14} color={Palette.accentFg} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    padding: 12,
    gap: 8,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  title: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  meta: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  book: { paddingHorizontal: 14, height: 32, borderRadius: Radius.pill, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  bookText: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.accentInk },
  all: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingTop: 2 },
  allText: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.accentFg },
});
