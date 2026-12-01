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
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingTwoScreen() {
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
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View style={styles.content}>
              {/* Header Section */}
              <Animated.View entering={EntryAnimations.header} style={styles.headerContainer}>
                <View style={styles.hero}>
                  <Illustration name="personalize" size={normalize(280)} animated />
                </View>
                <View style={styles.dots} accessibilityLabel="Step 2 of 3">
                  {[1, 2, 3].map((i) => (
                    <View key={i} style={[styles.dot, i === 2 && styles.dotActive]} />
                  ))}
                </View>
                <Text style={styles.title}>Every Person is Unique</Text>
                <Text style={styles.subtitle}>Personalise your therapy{"\n"}experience</Text>
              </Animated.View>

              {/* Bottom Section */}
              <Animated.View
                entering={EntryAnimations.formContainer}
                style={styles.bottomContainer}
              >
                <AppButton
                  title="Customize Soul AI"
                  onPress={() => navigateWithFade("/experience")}
                  style={styles.button}
                />

                <Text style={styles.footerText}>
                  All the data shared with Soul AI is protected and secured only within the
                  application.
                </Text>
              </Animated.View>
            </View>
          </KeyboardAvoidingView>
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
    paddingTop: Platform.OS === "android" ? normalize(40) : 0,
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: moderateScale(30),
    paddingBottom: moderateScale(40),
  },
  headerContainer: {
    alignItems: "center",
    marginTop: hp(8),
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
    marginBottom: hp(2.5),
    marginTop: "auto",
    gap: normalize(20),
  },
  button: {
    width: "100%",
  },
  footerText: {
    textAlign: "center",
    paddingHorizontal: moderateScale(20),
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(12),
    lineHeight: normalize(18),
    color: Palette.textSubtle,
  },
});
