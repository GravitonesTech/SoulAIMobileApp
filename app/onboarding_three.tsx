import { Illustration } from "@/components/illustrations";
import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { Palette, fgA } from "@/constants/theme";
import { EntryAnimations } from "@/constants/Animations";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingThreeScreen() {
  const router = useRouter();
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  return (
    <View style={styles.container}>
      <TopGlow height={360} />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            {/* Header */}
            <Animated.View entering={EntryAnimations.header} style={styles.header}>
              <View style={styles.hero}>
                <Illustration name="journey" size={normalize(280)} animated />
              </View>
              <View style={styles.dots} accessibilityLabel="Step 3 of 3">
                {[1, 2, 3].map((i) => (
                  <View key={i} style={[styles.dot, i === 3 && styles.dotActive]} />
                ))}
              </View>
              <Text style={styles.title}>Welcome to Soul AI</Text>
              <Text style={styles.subtitle}>
                Take a personality test to further{"\n"}improve your experience.
              </Text>
            </Animated.View>

            {/* Buttons at bottom */}
            <Animated.View entering={EntryAnimations.formContainer} style={styles.footer}>
              <AppButton
                title="Let's Talk"
                onPress={() => navigateWithFade("/today", { clearStack: true })}
                style={styles.primaryButton}
              />

              <TouchableOpacity
                style={styles.secondaryButton}
                activeOpacity={0.7}
                onPress={() => navigateWithFade("/personality-test")}
              >
                <Text style={styles.secondaryButtonText}>Take a Personality Test</Text>
              </TouchableOpacity>

              <Text style={styles.footerText}>
                Take the WORLD HEALTH ORGANIZATION recommended assessment to improve the application
                experience.
              </Text>
            </Animated.View>
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: normalize(6),
  },
  dot: {
    width: normalize(6),
    height: normalize(6),
    borderRadius: normalize(3),
    backgroundColor: fgA(0.2),
  },
  dotActive: {
    width: normalize(22),
    backgroundColor: Palette.accent,
  },
  hero: {
    alignItems: "center",
    justifyContent: "center",
  },
  heroGlow: {
    position: "absolute",
  },
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: moderateScale(28),
    justifyContent: "space-between",
    paddingTop: hp(8),
    paddingBottom: hp(4),
  },
  header: {
    alignItems: "center",
    gap: hp(2.5),
  },
  title: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(32),
    lineHeight: normalize(38),
    letterSpacing: -0.5,
    color: Palette.text,
    marginBottom: hp(1.5),
    textAlign: "center",
  },
  subtitle: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(16),
    lineHeight: normalize(22),
    color: Palette.textMuted,
    textAlign: "center",
  },
  footer: {
    width: "100%",
    alignItems: "center",
  },
  primaryButton: {
    marginBottom: hp(2),
  },
  secondaryButton: {
    width: "100%",
    height: normalize(52),
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: hp(2.5),
    backgroundColor: Palette.surface,
    borderColor: Palette.borderStrong,
    borderRadius: 999,
  },
  secondaryButtonText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(16),
    color: Palette.text,
  },
  footerText: {
    textAlign: "center",
    paddingHorizontal: moderateScale(10),
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(12),
    lineHeight: normalize(17),
    color: Palette.textSubtle,
  },
});
