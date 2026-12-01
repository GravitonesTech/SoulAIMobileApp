import { AppButton } from "@/components/ui/AppButton";
import { Palette, TextStyles } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface AssessmentEmptyProps {
  onBack: () => void;
}

export const AssessmentEmpty = ({ onBack }: AssessmentEmptyProps) => {
  return (
    <View style={styles.container}>
      <SafeAreaView
        style={[
          styles.safeArea,
          { justifyContent: "center", alignItems: "center", paddingHorizontal: 20 },
        ]}
      >
        <Text style={styles.titleText}>No Assessments Available</Text>
        <Text style={styles.subtitleText}>Please check back later.</Text>
        <AppButton title="Go Back" onPress={onBack} />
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
  titleText: {
    ...TextStyles.title,
    color: Palette.text,
    textAlign: "center",
    marginBottom: 12,
  },
  subtitleText: {
    ...TextStyles.body,
    color: Palette.textMuted,
    textAlign: "center",
    marginBottom: 24,
  },
});
