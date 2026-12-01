import { SocialButtons } from "@/components/auth/SocialButtons";
import { GlowOrb, LogoMark, TopGlow } from "@/components/soul";
import { SplashOverlay } from "@/components/splash/SplashOverlay";
import { AppButton } from "@/components/ui/AppButton";
import { CallIcon } from "@/components/ui/Icons";
import { EntryAnimations } from "@/constants/Animations";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { AuthService } from "@/utils/auth";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AuthOptionsScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const isFromLogout = from === "logout";
  const [showSplash, setShowSplash] = useState(!isFromLogout);
  const [isSplashReady, setIsSplashReady] = useState(false);
  const [authedUser, setAuthedUser] = useState<any>(null);

  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const { isAuthenticated, user } = await AuthService.checkAuth();
        if (isAuthenticated && user) {
          setAuthedUser(user);
        }
      } catch (error) {
        console.error("Auth check error:", error);
      } finally {
        setIsSplashReady(true);
      }
    };

    checkUserSession();
  }, []);

  const navigation = useNavigation();
  const pendingRedirect = useRef(false);

  const handleSplashFinish = () => {
    if (authedUser) {
      // If a link or notification opened a screen on top of the splash (e.g. a call),
      // don't wipe it — redirect only once the splash is the visible screen again.
      if (navigation.isFocused()) AuthService.navigateToCorrectScreen(authedUser);
      else pendingRedirect.current = true;
    } else {
      setShowSplash(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (pendingRedirect.current && authedUser) {
        pendingRedirect.current = false;
        AuthService.navigateToCorrectScreen(authedUser);
      }
    }, [authedUser]),
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.container}>
        {!showSplash && <TopGlow height={380} />}
        {!showSplash && (
          <Animated.View style={[{ flex: 1 }, animatedStyle]}>
            <SafeAreaView style={styles.safeArea}>
              <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
                {/* Header (same as first screen) */}
                <Animated.View entering={EntryAnimations.header} style={styles.header}>
                  <View style={styles.brandMark}>
                    <GlowOrb
                      size={normalize(150)}
                      intensity={0.45}
                      pulse
                      style={styles.brandGlow}
                    />
                    <LogoMark size={normalize(64)} />
                  </View>
                  <Text style={styles.titleText}>Welcome to Soul AI</Text>
                </Animated.View>

                {/* Buttons (acts like formContainer) */}
                <Animated.View
                  entering={EntryAnimations.formContainer}
                  style={styles.formContainer}
                >
                  <Text style={[styles.subtitleText, { marginBottom: hp(3.5) }]}>
                    Sign in to Personalize your{"\n"}Therapy AI Companion
                  </Text>

                  <Text style={styles.continueWithText}>Continue with</Text>

                  <AppButton
                    title="Phone Number"
                    variant="social"
                    icon={<CallIcon size={normalize(22)} color={Palette.ink} />}
                    style={styles.inputMargin}
                    onPress={() => navigateWithFade("/sendotp")}
                  />

                  <AppButton
                    title="Email"
                    variant="social"
                    icon={<Feather name="mail" size={normalize(20)} color={Palette.ink} />}
                    style={styles.inputMargin}
                    onPress={() => navigateWithFade("/login")}
                  />

                  <SocialButtons />
                </Animated.View>

                {/* Divider (same position as first screen) */}
                <Animated.View
                  entering={EntryAnimations.formContainer}
                  style={styles.dividerContainer}
                >
                  <Text style={styles.termsText}>
                    By tapping Continue or logging into an existing Soul account, you agree to our{" "}
                    <Text style={styles.linkText} onPress={() => router.push("/terms" as any)}>
                      Terms
                    </Text>{" "}
                    and acknowledge that you have read our{" "}
                    <Text style={styles.linkText} onPress={() => router.push("/privacy-policy")}>
                      Privacy Policy
                    </Text>
                    , which explains how to opt out of our offers and promos.
                  </Text>
                </Animated.View>

                {/* Bottom Link (same as first screen) */}
                <Animated.View
                  entering={EntryAnimations.formContainer}
                  style={styles.bottomLinkContainer}
                >
                  <TouchableOpacity onPress={() => navigateWithFade("/signup")}>
                    <Text style={styles.bottomLinkText}>
                      Don{"'"}t have an account? <Text style={styles.boldText}>Create one</Text>
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        )}
      </View>

      {/* Premium Custom Splash Overlay Component */}
      {showSplash && <SplashOverlay isReady={isSplashReady} onFinish={handleSplashFinish} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },

  scrollContainer: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: moderateScale(24),
    paddingTop: moderateScale(32),
    paddingBottom: moderateScale(12),
  },
  safeArea: {
    flex: 1,
  },

  header: { marginTop: hp(4), alignItems: "center", marginBottom: hp(3) },

  brandMark: {
    width: normalize(96),
    height: normalize(96),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: hp(2.5),
  },

  brandGlow: {
    position: "absolute",
  },

  titleText: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(32),
    lineHeight: normalize(38),
    letterSpacing: -0.5,
    color: Palette.text,
    textAlign: "center",
  },

  subtitleText: {
    fontFamily: Typography.fonts.regular,
    fontSize: Typography.sizes.subtitle,
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: normalize(22),
  },

  continueWithText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(14),
    color: Palette.textSubtle,
    marginTop: hp(2),
    marginBottom: hp(2),
    textAlign: "center",
  },

  formContainer: {
    width: "100%",
    alignItems: "center",
  },

  inputMargin: {
    marginBottom: hp(1.2),
  },

  dividerContainer: {
    marginTop: normalize(8),
    paddingHorizontal: moderateScale(10),
    alignItems: "center",
  },

  termsText: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(11),
    color: Palette.textSubtle,
    textAlign: "center",
    lineHeight: normalize(16),
  },

  linkText: {
    color: Palette.accentFg,
    fontFamily: Typography.fonts.semibold,
  },

  bottomLinkContainer: {
    marginTop: hp(4),
    alignItems: "center",
  },

  bottomLinkText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(15),
    color: Palette.textMuted,
    paddingVertical: normalize(12),
  },

  boldText: {
    fontFamily: Typography.fonts.semibold,
    color: Palette.accentFg,
  },
});
