import { PillButton } from "@/components/soul";
import { Palette, TextStyles } from "@/constants/theme";
import { useRouter } from "expo-router";
import { Illustration } from "@/components/illustrations";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

export default function PaymentFailedScreen() {
  const router = useRouter();

  const handleChangePayment = () => {
    // Go back to book-session screen to try again
    goBack();
  };

  const handleContactSupport = () => {
    router.push("/customer-support");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.content}>
        <Illustration name="error" size={220} />

        {/* Failed Details */}
        <View style={styles.textContainer}>
          <Text style={styles.title} accessibilityRole="header">
            Payment didn&apos;t go through
          </Text>
          <Text style={styles.subtitle}>
            {"Your session isn't booked yet. Please try again, or use a different payment method."}
          </Text>
        </View>

        {/* Change Payment Method Button */}
        <PillButton
          title="Change payment method"
          size="lg"
          fullWidth
          onPress={handleChangePayment}
        />

        {/* Contact Support Link */}
        <PillButton
          title="Contact support"
          variant="ghost"
          size="lg"
          fullWidth
          onPress={handleContactSupport}
          style={styles.supportButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Palette.sosBg,
    borderWidth: 1,
    borderColor: Palette.sosBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  textContainer: {
    alignItems: "center",
    marginBottom: 40,
    gap: 10,
  },
  title: {
    ...TextStyles.display,
    color: Palette.text,
    textAlign: "center",
  },
  subtitle: {
    ...TextStyles.body,
    color: Palette.textMuted,
    textAlign: "center",
  },
  supportButton: {
    marginTop: 12,
  },
});
