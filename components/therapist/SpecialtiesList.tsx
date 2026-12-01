import { SText } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface SpecialtiesListProps {
  specializations: string[];
}

export const SpecialtiesList = ({ specializations }: SpecialtiesListProps) => {
  const items =
    specializations && specializations.length > 0 ? specializations : ["General therapy"];
  return (
    <View style={styles.section}>
      <SText variant="h2">Helps with</SText>
      <View style={styles.tags}>
        {items.map((spec, index) => (
          <View key={index} style={styles.tag}>
            <Text style={styles.tagText}>{spec}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 28,
    gap: 12,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  tagText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.textSoft,
  },
});
