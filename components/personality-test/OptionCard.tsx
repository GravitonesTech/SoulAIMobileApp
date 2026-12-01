import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Option } from "@/types/assessment";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface OptionCardProps {
  option: Option;
  isSelected: boolean;
  onSelect: (value: number) => void;
}

export const OptionCard = ({ option, isSelected, onSelect }: OptionCardProps) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onSelect(option.id)}
      style={[styles.optionCard, isSelected && styles.optionCardSelected]}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
    >
      <View style={[styles.radio, isSelected && styles.radioSelected]}>
        {isSelected ? <Feather name="check" size={14} color={Palette.accentFg} /> : null}
      </View>
      <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
        {option.option_text}
      </Text>
      <Text style={[styles.optionValue, isSelected && styles.optionValueSelected]}>
        {option.score_weight}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    minHeight: 64,
    backgroundColor: Palette.surface,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 14,
  },
  optionCardSelected: {
    borderColor: Palette.accent,
    backgroundColor: Palette.accent,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: Palette.ink,
    backgroundColor: Palette.ink,
  },
  optionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 17,
    lineHeight: 22,
    color: Palette.textSoft,
    flex: 1,
  },
  optionLabelSelected: {
    color: Palette.ink,
    fontFamily: FontFamily.semibold,
  },
  optionValue: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: Palette.textSubtle,
  },
  optionValueSelected: {
    color: Palette.accentText,
  },
});
