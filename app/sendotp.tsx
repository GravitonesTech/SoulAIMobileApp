import { AppButton } from "@/components/ui/AppButton";
import { LogoFull, TopGlow } from "@/components/soul";
import { AppInput } from "@/components/ui/AppInput";
import { EntryAnimations } from "@/constants/Animations";
import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { apiClient } from "@/utils/api";
import { ENDPOINTS } from "@/constants/endpoints";
import { useState } from "react";
import {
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
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);

  const handleLogin = async () => {
    const phoneRegex = /^[0-9]{10}$/;

    if (!phone.trim()) {
      toast.error("Error", "Please enter your phone number.");
      return;
    }

    if (!phoneRegex.test(phone)) {
      toast.error("Invalid Phone Number", "Please enter a valid 10-digit phone number");
      return;
    }

    if (sending) return;
    setSending(true);
    const res = await apiClient.post(ENDPOINTS.auth.sendPhoneOtp, { phone }, { showToastOnError: false });
    setSending(false);
    if (res.success) {
      toast.success("Code sent", `We've sent a 4-digit code to +91 ${phone}.`);
      navigateWithFade(`/verify?phone=${phone}`);
    } else {
      toast.error("Couldn’t send the code", res.message || "Please try again in a minute.");
    }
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
                <Text style={styles.subtitleText}>Log in to your Soul AI account</Text>
              </Animated.View>

              {/* Form */}
              <Animated.View entering={EntryAnimations.formContainer} style={styles.formContainer}>
                <AppInput
                  iconName="phone"
                  placeholder="Phone Number*"
                  keyboardType="number-pad"
                  value={phone}
                  onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ""))}
                  maxLength={10}
                  style={styles.inputMargin}
                />

                <AppButton title={sending ? "Sending code…" : "Continue"} style={styles.signInBtnMargin} onPress={handleLogin} disabled={sending} />
              </Animated.View>

              {/* Bottom Link */}
              <Animated.View
                entering={EntryAnimations.formContainer}
                style={styles.bottomLinkContainer}
              >
                <TouchableOpacity activeOpacity={0.7} onPress={() => navigateWithFade("/signup")}>
                  <Text style={styles.bottomLinkText}>Don’t have an account? Create one</Text>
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
  header: {
    alignItems: "center",
    marginTop: hp(6),
    marginBottom: hp(12.5),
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
  signInBtnMargin: {
    marginTop: hp(0.5),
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
