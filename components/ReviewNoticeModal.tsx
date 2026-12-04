/**
 * One-time notice: the Soul team may review chats and calls to keep Soul safe and make it better.
 * Shown once per notice version after sign-in. "Got it" allows it; "Don't allow" keeps everything
 * out of review. The choice can be changed any time in Profile → What Soul remembers.
 */
import { FontFamily, Palette, Radius, accentA, isDark } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { haptics } from "@/utils/haptics";
import { soulChat } from "@/utils/soulChat";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

export function ReviewNoticeModal() {
  const signedIn = useAppSelector((s) => !!s.auth.user);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    soulChat.getReviewNotice().then((res) => {
      if (alive && res.success && res.data && !res.data.decided) setShow(true);
    });
    return () => {
      alive = false;
    };
  }, [signedIn]);

  const answer = async (allowed: boolean) => {
    haptics.selection();
    setBusy(true);
    const res = await soulChat.setReviewAllowed(allowed);
    setBusy(false);
    // If it couldn't be saved, it simply asks again next time rather than assuming an answer.
    void res;
    setShow(false);
  };

  return (
    <Modal transparent visible={show} animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeInDown.duration(260)} style={styles.card}>
          <View style={styles.icon}>
            <Feather name="shield" size={22} color={Palette.accentInk} />
          </View>
          <Text style={styles.title}>Helping Soul get better</Text>
          <Text style={styles.body}>
            To keep Soul safe and make it better, our team may read your chats and calls with Soul.
          </Text>
          <View style={styles.points}>
            <Point text="Only authorised team members can see them, and every time is recorded." />
            <Point text="Call transcripts are deleted after 30 days." />
            <Point text="They are never shared with employers, advertisers or anyone else." />
            <Point text="You can change this any time in Profile → What Soul remembers." />
          </View>
          <Pressable onPress={() => router.push("/privacy-policy" as any)} accessibilityRole="link" hitSlop={8}>
            <Text style={styles.link}>Read the privacy policy</Text>
          </Pressable>

          <Pressable onPress={() => answer(true)} disabled={busy} style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            {busy ? <ActivityIndicator color={Palette.accentInk} /> : <Text style={styles.primaryText}>Got it</Text>}
          </Pressable>
          <Pressable onPress={() => answer(false)} disabled={busy} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <Text style={styles.secondaryText}>Don’t allow</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Point({ text }: { text: string }) {
  return (
    <View style={styles.point}>
      <Feather name="check" size={15} color={Palette.accentFg} style={{ marginTop: 3 }} />
      <Text style={styles.pointText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 22, backgroundColor: isDark ? "rgba(0,0,0,0.8)" : "rgba(10,10,10,0.55)" },
  card: {
    width: "100%",
    maxWidth: 400,
    padding: 22,
    gap: 12,
    borderRadius: 28,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.35),
  },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: FontFamily.bold, fontSize: 22, color: Palette.text },
  body: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22, color: Palette.textSoft },
  points: { gap: 8 },
  point: { flexDirection: "row", gap: 10 },
  pointText: { flex: 1, fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textSoft },
  link: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.accentFg, textDecorationLine: "underline" },
  primary: { height: 50, borderRadius: Radius.pill, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center", marginTop: 4 },
  primaryText: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.accentInk },
  secondary: { height: 46, borderRadius: Radius.pill, borderWidth: 1, borderColor: Palette.borderStrong, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontFamily: FontFamily.medium, fontSize: 15, color: Palette.text },
});
