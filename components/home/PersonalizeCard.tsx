/**
 * Home card that invites (never forces) the user to personalise Soul, one quick question at a time.
 * Shows remaining steps with progress; disappears when everything is done.
 */
import { Card, SText } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Space, accentA } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { apiClient } from "@/utils/api";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, Layout } from "react-native-reanimated";

type Step = {
  key: string;
  label: string;
  time: string;
  icon: keyof typeof Feather.glyphMap;
  done: boolean;
  go: () => void;
};

export function PersonalizeCard() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [testDone, setTestDone] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      apiClient
        .get<{ submitted: boolean; is_onboarding?: boolean }[]>(ENDPOINTS.users.assessmentStatus, {
          showToastOnError: false,
        })
        .then((res) => {
          if (!alive || !res.success || !Array.isArray(res.data)) return;
          const onboarding = res.data.filter((f) => f.is_onboarding);
          setTestDone(onboarding.length === 0 || onboarding.every((f) => f.submitted));
        });
      return () => {
        alive = false;
      };
    }, []),
  );

  if (!user) return null;

  const steps: Step[] = [
    {
      key: "style",
      label: "How should Soul talk to you?",
      time: "5 sec",
      icon: "message-circle",
      done: (user.response_styles?.length ?? 0) > 0,
      go: () => router.push({ pathname: "/personalize", params: { q: "style" } } as any),
    },
    {
      key: "support",
      label: "What would you like help with?",
      time: "10 sec",
      icon: "life-buoy",
      done: (user.support_types?.length ?? 0) > 0,
      go: () => router.push({ pathname: "/personalize", params: { q: "support" } } as any),
    },
    {
      key: "experience",
      label: "Your experience with therapy",
      time: "5 sec",
      icon: "compass",
      done: !!user.experience,
      go: () => router.push({ pathname: "/personalize", params: { q: "experience" } } as any),
    },
    {
      key: "test",
      label: "Quick personality check-in",
      time: "2 min",
      icon: "star",
      done: testDone !== false, // hide until we know it's pending
      go: () => router.push("/personality-test"),
    },
  ];

  const remaining = steps.filter((s) => !s.done);
  if (remaining.length === 0) return null;
  const doneCount = steps.length - remaining.length;

  return (
    <Animated.View entering={FadeIn.duration(300)} layout={Layout.springify().damping(18)}>
      <Card style={{ gap: Space.md }}>
        <View style={styles.head}>
          <View style={{ flex: 1, gap: 2 }}>
            <SText variant="heading">Make Soul yours</SText>
            <SText variant="caption" color={Palette.textMuted}>
              A few quick taps help Soul support you better.
            </SText>
          </View>
          <Text style={styles.count}>
            {doneCount}/{steps.length}
          </Text>
        </View>

        <View style={styles.progress} accessibilityLabel={`${doneCount} of ${steps.length} done`}>
          {steps.map((s) => (
            <View key={s.key} style={[styles.seg, s.done && styles.segOn]} />
          ))}
        </View>

        <View>
          {remaining.slice(0, 3).map((s, i) => (
            <Pressable
              key={s.key}
              accessibilityRole="button"
              onPress={s.go}
              style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.icon}>
                <Feather name={s.icon} size={16} color={Palette.accentFg} />
              </View>
              <Text style={styles.rowText} numberOfLines={1}>
                {s.label}
              </Text>
              <Text style={styles.time}>{s.time}</Text>
              <Feather name="chevron-right" size={16} color={Palette.textMuted} />
            </Pressable>
          ))}
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "flex-start", gap: Space.md },
  count: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentFg },
  progress: { flexDirection: "row", gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Palette.surfaceRaised },
  segOn: { backgroundColor: Palette.accent },
  row: { flexDirection: "row", alignItems: "center", gap: Space.md, paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentA(0.10),
  },
  rowText: { flex: 1, fontFamily: FontFamily.medium, fontSize: 15, color: Palette.textSoft },
  time: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textSubtle },
});
