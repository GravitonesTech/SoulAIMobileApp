import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import React, { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";

interface BreathingOptionsProps {
  step: number;
  durationOptions: string[];
  patternOptions: string[];
  musicOptions: string[];
  isAnimating: boolean;
  isLoading: boolean;
  onOptionSelect: (option: string) => void;
}

export const BreathingOptions = ({
  step,
  durationOptions,
  patternOptions,
  musicOptions,
  isAnimating,
  isLoading,
  onOptionSelect,
}: BreathingOptionsProps) => {
  const scrollViewRef = useRef<ScrollView>(null);

  let options: string[] = [];
  if (step === 1) options = durationOptions;
  else if (step === 2) options = patternOptions;
  else if (step === 3) options = musicOptions;

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ x: 0, animated: false });
  }, [step]);

  if (step === 4) return null;

  const disabled = isAnimating || isLoading;

  return (
    <ScrollView
      ref={scrollViewRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.optionsScrollContent}
      style={styles.optionsScroll}
    >
      {options.map((option, index) => (
        <TouchableOpacity
          key={index}
          style={[styles.optionChip, disabled && styles.optionChipDisabled]}
          onPress={() => onOptionSelect(option)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          activeOpacity={0.8}
        >
          <Text style={[styles.optionText, disabled && styles.optionTextDisabled]}>{option}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  optionsScroll: {
    flexGrow: 0,
  },
  optionsScrollContent: {
    paddingHorizontal: Space.screen,
    paddingVertical: Space.sm,
    gap: 10,
    alignItems: "center",
  },
  optionChip: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.4),
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentFg,
  },
  optionChipDisabled: {
    borderColor: Palette.border,
    opacity: 0.6,
  },
  optionTextDisabled: {
    color: Palette.textMuted,
  },
});
