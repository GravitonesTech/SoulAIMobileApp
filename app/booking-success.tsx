import { PillButton, TopGlow } from "@/components/soul";
import { FontFamily, Palette, TextStyles } from "@/constants/theme";
import { useRouter } from "expo-router";
import { Illustration } from "@/components/illustrations";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BookingSuccessScreen() {
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);
  const router = useRouter();

  const handleContinue = () => {
    // Navigate back to human therapists screen (where the appointments list is housed)
    router.replace("/(tabs)/human-therapists");
  };

  return (
    <View style={styles.root}>
      <TopGlow />
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.content}>
          <Illustration name="calendar" size={260} animated />

          {/* Confirmed Details */}
          <View style={styles.textContainer}>
            <Text style={styles.title} accessibilityRole="header">
              Session confirmed
            </Text>
            <Text style={styles.subtitle}>
              {"Payment received. You'll find this session under Upcoming on the Therapists tab — join from there when it's time."}
            </Text>
          </View>

          {/* Continue Button */}
          <PillButton title="Continue" size="lg" fullWidth onPress={handleContinue} />
        </View>

        {/* Footer Policy Text */}
        <Text style={styles.footerText}>
          By tapping Continue or logging into an existing Soul account, you agree to our{" "}
          <Text style={styles.linkText} onPress={() => router.push("/terms")}>
            Terms
          </Text>{" "}
          and acknowledge that you have read our{" "}
          <Text style={styles.linkText} onPress={() => router.push("/privacy-policy")}>
            Privacy Policy
          </Text>
          , which explains how to opt out of offers and promos.
        </Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  orbWrap: {
    width: 200,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  checkCircle: {
    position: "absolute",
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    alignItems: "center",
    marginBottom: 40,
    gap: 10,
  },
  title: {
    ...TextStyles.display,
    color: Palette.text,
    textAlign: "center",
  },
  subtitle: {
    ...TextStyles.body,
    color: Palette.textMuted,
    textAlign: "center",
    paddingHorizontal: 12,
  },
  footerText: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.textSubtle,
    textAlign: "center",
    paddingHorizontal: 32,
    paddingBottom: 16,
  },
  linkText: {
    fontFamily: FontFamily.semibold,
    textDecorationLine: "underline",
    color: Palette.textSoft,
  },
});
