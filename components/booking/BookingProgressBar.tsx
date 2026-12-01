import { FontFamily, Palette, Radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface BookingProgressBarProps {
  currentStep: 1 | 2;
}

const STEPS = ["Your details", "Payment"] as const;

export const BookingProgressBar: React.FC<BookingProgressBarProps> = ({ currentStep }) => {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${currentStep} of 2: ${STEPS[currentStep - 1]}`}
    >
      <View style={styles.barsRow}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[styles.bar, i < currentStep ? styles.barActive : styles.barInactive]}
          />
        ))}
      </View>
      <View style={styles.labelsRow}>
        {STEPS.map((label, i) => {
          const active = i + 1 === currentStep;
          const done = i + 1 < currentStep;
          return (
            <Text
              key={label}
              style={[
                styles.stepLabel,
                active ? styles.stepLabelActive : done ? styles.stepLabelDone : null,
              ]}
            >
              {`${i + 1}. ${label}`}
            </Text>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 8,
  },
  barsRow: {
    flexDirection: "row",
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: Radius.pill,
  },
  barActive: {
    backgroundColor: Palette.accent,
  },
  barInactive: {
    backgroundColor: Palette.surfaceRaised,
  },
  labelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepLabel: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textSubtle,
  },
  stepLabelActive: {
    fontFamily: FontFamily.semibold,
    color: Palette.text,
  },
  stepLabelDone: {
    color: Palette.textMuted,
  },
});
