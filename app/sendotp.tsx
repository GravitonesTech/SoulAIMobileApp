import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { EntryAnimations } from "@/constants/Animations";
import { Colors } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { AuthService } from "@/utils/auth";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ✅ Validation Function
  const handleLogin = async () => {
    if (isLoading) return;
    const phoneRegex = /^[0-9]{10}$/;

    if (!phone.trim()) {
      toast.error("Error", "Please enter your phone number.");
      return;
    }

    if (!phoneRegex.test(phone)) {
      toast.error("Invalid Phone Number", "Please enter a valid 10-digit phone number");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Error", "Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Invalid Email", "Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    const result = await AuthService.sendPhoneOtp(phone);
    setIsLoading(false);

    if (!result.success) {
      toast.error("Error", result.message || "Unable to send OTP. Please try again.");
      return;
    }

    toast.success("OTP Sent", result.message || "A verification code has been sent to your phone.");
    navigateWithFade(`/verify?phone=${phone}&email=${encodeURIComponent(trimmedEmail)}`);
  };

  return (
    <LinearGradient colors={[Colors.gradient.start, Colors.gradient.end]} style={styles.container}>
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
              {/* Header */}
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>Soul AI</Text>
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

                <AppInput
                  iconName="mail"
                  placeholder="Email Address*"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.inputMargin}
                />

                <AppButton
                  title="Continue"
                  style={styles.signInBtnMargin}
                  onPress={handleLogin}
                  isLoading={isLoading}
                />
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
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(Typography.sizes.title),
    color: "#FFFFFF",
    marginBottom: hp(1),
  },
  subtitleText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(Typography.sizes.subtitle),
    color: "#FFFFFF",
    opacity: 0.6,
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
    fontFamily: Typography.fonts.bold,
    fontSize: normalize(14),
    color: "#FFFFFF",
  },
});
