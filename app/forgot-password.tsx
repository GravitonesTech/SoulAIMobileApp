import { AppButton } from "@/components/ui/AppButton";
import { TopGlow } from "@/components/soul";
import { AppInput } from "@/components/ui/AppInput";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { AuthService } from "@/utils/auth";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { EntryAnimations } from "@/constants/Animations";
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

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { animatedStyle, navigateWithFade, goBackWithFade } = useFadeTransition(200);

  const handleSendOtp = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Error", "Please enter your email.");
      return;
    }

    setIsLoading(true);
    const result = await AuthService.forgotPassword(trimmed);
    setIsLoading(false);

    if (result.success) {
      toast.success("Success", result.message);
      navigateWithFade(`/reset-password?email=${encodeURIComponent(trimmed)}`);
      return;
    }

    toast.error("Error", result.message || "Unable to process request.");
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
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>Forgot Password</Text>
                <Text style={styles.subtitleText}>
                  Enter your email and we’ll send you an OTP if your account is eligible.
                </Text>
              </Animated.View>

              <Animated.View entering={EntryAnimations.formContainer} style={styles.formContainer}>
                <AppInput
                  iconName="mail"
                  placeholder="Email*"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.inputMargin}
                />

                <AppButton
                  title={isLoading ? "" : "Send OTP"}
                  style={styles.primaryBtn}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                  icon={isLoading ? <ActivityIndicator color={Palette.ink} /> : undefined}
                />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={goBackWithFade}
                  style={styles.backLink}
                  disabled={isLoading}
                >
                  <Text style={styles.backText}>Back to login</Text>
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
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  scrollContainer: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: moderateScale(28),
    paddingTop: moderateScale(48),
    paddingBottom: moderateScale(40),
  },
  safeArea: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    marginTop: hp(6),
    marginBottom: hp(7.5),
  },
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
  primaryBtn: {
    marginTop: hp(0.5),
  },
  backLink: {
    marginTop: hp(2),
  },
  backText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
});
