import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, Modal, StyleSheet, Text, View } from "react-native";

interface PaymentVerificationOverlayProps {
  visible: boolean;
  therapistName?: string;
}

export const PaymentVerificationOverlay: React.FC<PaymentVerificationOverlayProps> = ({
  visible,
  therapistName,
}) => {
  const rotateValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Fade in overlay
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      // Continuous rotation for spinner
      Animated.loop(
        Animated.timing(rotateValue, {
          toValue: 1,
          duration: 1800,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ).start();

      // Pulse animation for inner circle
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseValue, {
            toValue: 1.15,
            duration: 1000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseValue, {
            toValue: 1.0,
            duration: 1000,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      // Reset animations
      rotateValue.setValue(0);
      pulseValue.setValue(1);
      opacityValue.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  const spin = rotateValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const pulseScale = pulseValue.interpolate({
    inputRange: [1, 1.15],
    outputRange: [1, 1.15],
  });

  return (
    <Modal transparent animationType="none" visible={visible}>
      <View style={styles.modalContainer}>
        <Animated.View style={[styles.backdrop, { opacity: opacityValue }]} />
        <View style={styles.gradientContainer}>
          <View style={styles.cardContainer}>
            {/* Pulsing & Rotating Animation Rings */}
            <View style={styles.animationWrapper}>
              {/* Outer rotating semi-transparent arc/circle */}
              <Animated.View
                style={[
                  styles.spinnerRing,
                  {
                    transform: [{ rotate: spin }],
                  },
                ]}
              />

              {/* Pulsing inner backdrop */}
              <Animated.View
                style={[
                  styles.pulseBackdrop,
                  {
                    transform: [{ scale: pulseScale }],
                  },
                ]}
              />

              {/* Central static icon container */}
              <View style={styles.iconCircle}>
                <Feather name="shield" size={34} color={Palette.accentFg} />
              </View>
            </View>

            {/* Verification Content */}
            <Text style={styles.title}>Verifying payment</Text>
            <Text style={styles.subtitle}>
              {therapistName
                ? `Confirming appointment with ${therapistName}...`
                : "Securing your session slot..."}
            </Text>

            {/* Informational Message Box */}
            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                We are validating the payment receipt with Razorpay and updating your schedule.
              </Text>
              <Text style={styles.warningText}>
                Please do not close the app, lock your phone, or press the back button.
              </Text>
            </View>

            {/* Footer lock and brand logo */}
            <View style={styles.footerRow}>
              <Feather name="lock" size={14} color={Palette.textMuted} style={{ marginRight: 6 }} />
              <Text style={styles.footerText}>Secure Payment via Razorpay</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
  },
  gradientContainer: {
    width: "100%",
    maxWidth: 420,
    borderRadius: Radius.xl,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: "center",
  },
  cardContainer: {
    width: "100%",
    alignItems: "center",
  },
  animationWrapper: {
    width: 120,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  spinnerRing: {
    position: "absolute",
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: accentA(0.18),
    borderTopColor: Palette.accent,
  },
  pulseBackdrop: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: accentA(0.1),
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Palette.accentDeep,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: FontFamily.regular,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    color: Palette.text,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: Palette.accentFg,
    textAlign: "center",
    marginBottom: 24,
  },
  infoCard: {
    backgroundColor: Palette.surfaceRaised,
    borderRadius: Radius.md,
    padding: 16,
    width: "100%",
    marginBottom: 24,
  },
  infoText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 10,
  },
  warningText: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
    color: Palette.sosText,
    textAlign: "center",
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textMuted,
  },
});
