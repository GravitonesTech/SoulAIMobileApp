import { AppButton } from "@/components/ui/AppButton";
import { TopGlow } from "@/components/soul";
import { OtpInput } from "@/components/ui/OtpInput";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { apiClient } from "@/utils/api";
import { ENDPOINTS } from "@/constants/endpoints";
import { storage } from "@/utils/storage";
import { AuthService } from "@/utils/auth";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/authSlice";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";


export default function VerifyScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { animatedStyle, navigateWithFade, goBackWithFade } = useFadeTransition(200);
  const dispatch = useAppDispatch();
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [wait, setWait] = useState(30);

  // Resend becomes available after 30 seconds (the server enforces the same limit).
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const handleVerify = async () => {
    if (otp.length < 4) {
      toast.error("Incomplete code", "Please enter the 4-digit code.");
      return;
    }
    if (verifying || !phone) return;
    setVerifying(true);
    const res = await apiClient.post<any>(ENDPOINTS.auth.verifyPhoneOtp, { phone, otp }, { showToastOnError: false });
    if (!res.success || !res.data?.access_token) {
      setVerifying(false);
      toast.error("Wrong or expired code", res.message || "Please check the code and try again.");
      return;
    }
    await storage.setAccessToken(res.data.access_token);
    if (res.data.refresh_token) await storage.setRefreshToken(res.data.refresh_token);
    const { isAuthenticated, user } = await AuthService.checkAuth();
    setVerifying(false);
    if (isAuthenticated && user) {
      dispatch(setCredentials({ user }));
      AuthService.navigateToCorrectScreen(user);
    } else {
      router.replace("/welcome");
    }
  };

  const resend = async () => {
    if (wait > 0 || !phone) return;
    const res = await apiClient.post(ENDPOINTS.auth.sendPhoneOtp, { phone }, { showToastOnError: false });
    if (res.success) {
      toast.success("New code sent", `Check your messages on +91 ${phone}.`);
      setWait(30);
    } else {
      toast.error("Couldn’t resend", res.message || "Please try again in a minute.");
    }
  };

  const getMaskedPhone = () => {
    if (!phone) return "+91 98*****205";
    if (phone.length === 10) {
      return `+91 ${phone.slice(0, 2)}*****${phone.slice(7)}`;
    }
    return phone;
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
            <View style={styles.centerContainer}>
              {/* Header */}
              <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
                <Text style={styles.titleText}>Verify Account</Text>
                <Text style={styles.subtitleText}>
                  Enter OTP Received{"\n"}on {getMaskedPhone()}
                </Text>
              </Animated.View>

              {/* OTP Input Form */}
              <Animated.View entering={FadeIn.duration(400)} style={styles.formContainer}>
                <OtpInput length={4} onChange={setOtp} />

                <AppButton title={verifying ? "Verifying…" : "Verify"} style={styles.verifyBtnMargin} onPress={handleVerify} disabled={verifying} />
              </Animated.View>

              {/* Resend Link */}
              <Animated.View entering={FadeIn.duration(400)} style={styles.resendContainer}>
                <TouchableOpacity activeOpacity={0.7} onPress={resend} disabled={wait > 0}>
                  <Text style={[styles.resendText, wait > 0 && { opacity: 0.5 }]}>
                    {wait > 0 ? `Resend code in ${wait}s` : "Resend Verification Code"}
                  </Text>
                </TouchableOpacity>
              </Animated.View>

              {/* Bottom Re-enter Phone Number Link */}
              <Animated.View entering={FadeIn.duration(400)} style={styles.bottomLinkContainer}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    console.log("CLicked re enter");
                    goBack();
                  }}
                >
                  <Text style={styles.bottomLinkText}>Re-enter Phone Number</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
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
  centerContainer: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: moderateScale(28),
    paddingTop: moderateScale(48), // Matching the overall padded look of previous screens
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
    marginBottom: hp(5),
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
    marginBottom: hp(3),
  },
  verifyBtnMargin: {
    marginTop: hp(2.5), // Add gap between OTP boxes and Verify button
  },
  resendContainer: {
    marginTop: hp(1),
  },
  resendText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
  bottomLinkContainer: {
    marginTop: hp(4),
    alignItems: "center",
  },
  bottomLinkText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(15),
    color: Palette.accentFg,
    paddingVertical: normalize(12),
  },
});
