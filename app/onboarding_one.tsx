import { Illustration } from "@/components/illustrations";
import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { Palette, fgA } from "@/constants/theme";
import { EntryAnimations } from "@/constants/Animations";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingOneScreen() {
  const router = useRouter();
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  useEffect(() => {
    const backAction = () => {
      BackHandler.exitApp();
      return true;
    };

    const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);

    return () => backHandler.remove();
  }, []);

  return (
    <View style={styles.container}>
      <TopGlow height={360} />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            {/* Header Section */}
            <Animated.View entering={EntryAnimations.header} style={styles.headerContainer}>
              <View style={styles.hero}>
                <Illustration name="welcome" size={normalize(280)} animated />
              </View>
              <View style={styles.dots} accessibilityLabel="Step 1 of 3">
                {[1, 2, 3].map((i) => (
                  <View key={i} style={[styles.dot, i === 1 && styles.dotActive]} />
                ))}
              </View>
              <Text style={styles.title}>Hey, I&apos;m Soul AI</Text>
              <Text style={styles.subtitle}>A personalized therapy{"\n"}AI Companion</Text>
            </Animated.View>

            {/* Bottom Section */}
            <Animated.View entering={EntryAnimations.formContainer} style={styles.bottomContainer}>
              <AppButton
                title="Continue"
                onPress={() => navigateWithFade("/welcome")}
                style={styles.button}
                textStyle={styles.buttonText}
              />

              <Text style={styles.termsText}>
                By tapping Continue or logging into an existing Soul account, you agree to our{" "}
                <Text style={styles.linkText} onPress={() => navigateWithFade("/terms")}>
                  Terms
                </Text>{" "}
                and acknowledge that you have read our{" "}
                <Text style={styles.linkText} onPress={() => navigateWithFade("/privacy-policy")}>
                  Privacy Policy
                </Text>
                , which explains how to opt out of offers and promos.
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
    justifyContent: "space-evenly",
    alignItems: "center",
  },
  headerContainer: {
    alignItems: "center",
    gap: hp(2.5),
  },
  title: {
    textAlign: "center",
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(32),
    lineHeight: normalize(38),
    letterSpacing: -0.5,
    color: Palette.text,
    marginBottom: hp(1.5),
  },
  subtitle: {
    textAlign: "center",
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(16),
    lineHeight: normalize(22),
    color: Palette.textMuted,
  },
  bottomContainer: {
    width: "100%",
    alignItems: "center",
  },
  button: {
    width: "100%",
    marginBottom: hp(3),
  },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: Typography.fonts.semibold,
  },
  termsText: {
    textAlign: "center",
    paddingHorizontal: moderateScale(15),
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(12),
    lineHeight: normalize(17),
    color: Palette.textSubtle,
  },
  linkText: {
    color: Palette.accentFg,
    fontFamily: Typography.fonts.semibold,
  },
});
