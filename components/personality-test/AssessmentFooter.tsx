import { Palette, TextStyles } from "@/constants/theme";
import { hp } from "@/utils/responsive";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export const AssessmentFooter = () => {
  return (
    <View style={styles.whoFooter}>
      <View style={styles.whoDivider} />
      <Text style={styles.whoFooterText}>
        Assessment questions are based on standardized clinical scales (PHQ-9 and GAD-7) as
        recommended by the
      </Text>
      <Text style={styles.whoHighlight}>WORLD HEALTH ORGANIZATION</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  whoFooter: {
    marginTop: hp(1),
    alignItems: "center",
  },
  whoDivider: {
    width: "40%",
    height: 1,
    backgroundColor: Palette.borderStrong,
    marginBottom: hp(2),
  },
  whoFooterText: {
    ...TextStyles.micro,
    color: Palette.textSubtle,
    textAlign: "center",
  },
  whoHighlight: {
    ...TextStyles.micro,
    fontSize: 12,
    letterSpacing: 0.4,
    color: Palette.accentFg,
    marginTop: hp(0.5),
  },
});
