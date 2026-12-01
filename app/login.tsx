import { SocialButtons } from "@/components/auth/SocialButtons";
import { LogoFull, TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { EntryAnimations } from "@/constants/Animations";
import { ENDPOINTS } from "@/constants/endpoints";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { storage } from "@/utils/storage";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      toast.error("Error", "Please enter both email and password.");
      return;
    }

    setIsLoading(true);

    const result = await apiClient.post(ENDPOINTS.auth.login, {
      email: email.trim(),
      password: password,
    });

    if (result.success && result.data) {
      await storage.setAccessToken(result.data.access_token);
      if (result.data.refresh_token) {
        await storage.setRefreshToken(result.data.refresh_token);
      }

      const { isAuthenticated, user } = await AuthService.checkAuth();
      if (isAuthenticated && user) {
        dispatch(setCredentials({ user }));
        AuthService.navigateToCorrectScreen(user);
      } else {
        router.replace("/welcome");
      }
    } else {
      toast.error("Error", result.message);
    }

    setIsLoading(false);
  };

  return (
    <View style={styles.container}>
      <TopGlow />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
              {/* Header */}
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <LogoFull width={normalize(78)} style={styles.brandRow} />
                <Text style={styles.subtitleText}>Sign in to your Soul AI account</Text>
              </Animated.View>

              {/* Form */}
              <Animated.View entering={EntryAnimations.formContainer} style={styles.formContainer}>
                <AppInput
                  iconName="user"
                  placeholder="Email*"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.inputMargin}
                />

                <AppInput
                  iconName="lock"
                  placeholder="Password*"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  style={styles.inputMargin}
                  rightIcon={
                    <TouchableOpacity hitSlop={12} onPress={() => setShowPassword(!showPassword)}>
                      <Feather
                        name={showPassword ? "eye" : "eye-off"}
                        size={normalize(20)}
                        color={Palette.textMuted}
                      />
                    </TouchableOpacity>
                  }
                />

                <AppButton
                  title={isLoading ? "" : "Sign In"}
                  style={styles.signInBtnMargin}
                  onPress={handleLogin}
                  disabled={isLoading}
                  icon={isLoading ? <ActivityIndicator color={Palette.ink} /> : undefined}
                />

                <View style={styles.forgotPasswordContainer}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => navigateWithFade("/forgot-password")}
                  >
                    <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* Social Divider */}
              <Animated.View
                entering={EntryAnimations.formContainer}
                style={styles.dividerContainer}
              >
                <Text style={styles.dividerText}>Or sign in with</Text>
              </Animated.View>

              {/* Social Buttons */}
              <Animated.View
                entering={EntryAnimations.formContainer}
                style={styles.socialContainer}
              >
                <SocialButtons style={{ width: "100%" }} />
              </Animated.View>

              {/* Bottom Link */}
              <Animated.View
                entering={EntryAnimations.formContainer}
                style={styles.bottomLinkContainer}
              >
                <TouchableOpacity activeOpacity={0.7} onPress={() => navigateWithFade("/signup")}>
                  <Text style={styles.bottomLinkText}>Don&apos;t have an account? Create one</Text>
                </TouchableOpacity>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: normalize(10),
    marginBottom: hp(1.5),
  },
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  scrollContainer: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: moderateScale(28),
    paddingTop: moderateScale(48),
    paddingBottom: moderateScale(12),
  },
  safeArea: {
    flex: 1,
  },
  header: { marginTop: hp(6), alignItems: "center", marginBottom: hp(6) },
  titleText: {
    marginBottom: hp(1),
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(32),
    lineHeight: normalize(38),
    letterSpacing: -0.5,
    color: Palette.text,
    textAlign: "center",
  },
  subtitleText: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(16),
    lineHeight: normalize(22),
    color: Palette.textMuted,
    textAlign: "center",
  },
  formContainer: {
    width: "100%",
    alignItems: "center",
  },
  inputMargin: {
    marginBottom: hp(1.5),
  },
  signInBtnMargin: {
    marginTop: hp(0.5),
  },
  dividerContainer: {
    marginTop: hp(4),
    marginBottom: hp(2.5),
    alignItems: "center",
  },
  dividerText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(13),
    color: Palette.textSubtle,
  },
  socialContainer: {
    width: "100%",
    alignItems: "center",
  },
  socialBtnMargin: {
    marginBottom: hp(2),
  },
  bottomLinkContainer: {
    marginTop: normalize(8),
    alignItems: "center",
  },
  bottomLinkText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
  forgotPasswordContainer: {
    width: "100%",
    alignItems: "flex-start",
    marginTop: hp(1),
  },

  forgotPasswordText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
});
