import { Palette, TextStyles } from "@/constants/theme";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface AssessmentLoadingProps {
  message?: string;
}

export const AssessmentLoading = ({
  message = "Loading assessments...",
}: AssessmentLoadingProps) => {
  return (
    <View style={styles.container}>
      <SafeAreaView style={[styles.safeArea, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={Palette.accentFg} />
        <Text style={styles.subtitleText}>{message}</Text>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  subtitleText: {
    ...TextStyles.body,
    color: Palette.textMuted,
    textAlign: "center",
    marginTop: 16,
  },
});
