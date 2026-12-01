import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { OtpInput } from "@/components/ui/OtpInput";
import { EntryAnimations } from "@/constants/Animations";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { useResendOtpCooldown } from "@/hooks/useResendOtpCooldown";
import { AuthService } from "@/utils/auth";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { validatePassword } from "@/utils/validation";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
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

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams();

  const { animatedStyle, navigateWithFade, goBackWithFade } = useFadeTransition(200);

  const email = useMemo(() => {
    const raw = (params.email ?? "") as string | string[];
    return typeof raw === "string" ? raw : (raw[0] ?? "");
  }, [params.email]);

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const {
    resend,
    resendLabel,
    isDisabled: isResendDisabled,
  } = useResendOtpCooldown({
    email,
    baseLabel: "Resend OTP",
    disabled: isLoading,
  });

  const handleReset = async () => {
    if (!email.trim()) {
      toast.error("Error", "Email is missing. Please go back and retry.");
      return;
    }
    if (otp.trim().length < 4) {
      toast.error("Incomplete OTP", "Please enter the 4-digit OTP.");
      return;
    }
    const pwdValidation = validatePassword(newPassword);
    if (!pwdValidation.isValid) {
      toast.error("Invalid Password", pwdValidation.message);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Error", "Passwords do not match.");
      return;
    }

    setIsLoading(true);
    const result = await AuthService.resetPassword({
      email,
      otp: otp.trim(),
      new_password: newPassword,
    });
    setIsLoading(false);

    if (result.success) {
      toast.success("Success", result.message || "Password reset successfully.");
      navigateWithFade("/login");
      return;
    }

    toast.error("Error", result.message || "Unable to reset password.");
  };

  return (
    <View style={styles.container}>
      <TopGlow />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={{ flex: 1, width: "100%" }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContainer}
              bounces={false}
              keyboardShouldPersistTaps="handled"
            >
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>Reset Password</Text>
                <Text style={styles.subtitleText}>
                  Enter the OTP sent to your email and set a new password.
                </Text>
              </Animated.View>

              <Text style={styles.emailLabel}>{email}</Text>

              <Animated.View entering={EntryAnimations.formContainer} style={styles.formContainer}>
                <OtpInput length={4} onChange={setOtp} />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={resend}
                  disabled={isResendDisabled}
                  style={styles.resendContainer}
                >
                  <Text
                    style={[styles.resendText, isResendDisabled && { color: Palette.textSubtle }]}
                  >
                    {resendLabel}
                  </Text>
                </TouchableOpacity>

                <AppInput
                  iconName="lock"
                  placeholder="New Password*"
                  secureTextEntry={!showPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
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

                {isPasswordFocused && <PasswordRequirements password={newPassword} />}

                <AppInput
                  iconName="lock"
                  placeholder="Confirm Password*"
                  secureTextEntry={!showPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  style={styles.inputMargin}
                />

                <AppButton
                  title={isLoading ? "" : "Reset Password"}
                  style={styles.primaryBtn}
                  onPress={handleReset}
                  disabled={isLoading}
                  icon={isLoading ? <ActivityIndicator color={Palette.ink} /> : undefined}
                />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={goBackWithFade}
                  style={styles.backLink}
                  disabled={isLoading}
                >
                  <Text style={styles.backText}>Back</Text>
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
    paddingBottom: moderateScale(260),
  },
  safeArea: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    marginBottom: hp(5),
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
  emailLabel: {
    marginBottom: hp(2.5),
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(15),
    color: Palette.textSoft,
  },
  formContainer: {
    width: "100%",
    alignItems: "center",
  },
  resendContainer: {
    marginTop: hp(1.2),
    marginBottom: hp(0.8),
  },
  resendText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
  inputMargin: {
    marginTop: hp(1.5),
  },
  primaryBtn: {
    marginTop: hp(2),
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
