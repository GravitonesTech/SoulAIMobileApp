import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";

interface ChatQuickActionsProps {
  onSoundHealingPress: () => void;
  onBreathingPress: () => void;
  onTherapistPress: () => void;
  /** Shown once the chat has something to summarise */
  onSharePress?: () => void;
  /** Start a voice call with Soul */
  onVoicePress?: () => void;
  isSoundHealingLoading?: boolean;
  disabled?: boolean;
}

export const ChatQuickActions = ({
  onSoundHealingPress,
  onBreathingPress,
  onTherapistPress,
  onSharePress,
  onVoicePress,
  isSoundHealingLoading = false,
  disabled = false,
}: ChatQuickActionsProps) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      {onVoicePress && (
        <TouchableOpacity
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={onVoicePress}
          activeOpacity={0.7}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Call Soul"
        >
          <Feather name="phone" size={15} color={Palette.accentFg} />
          <Text style={styles.buttonText}>Call Soul</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.button, (disabled || isSoundHealingLoading) && styles.buttonDisabled]}
        onPress={onSoundHealingPress}
        activeOpacity={0.7}
        disabled={disabled || isSoundHealingLoading}
        accessibilityRole="button"
      >
        {isSoundHealingLoading ? (
          <ActivityIndicator size="small" color={Palette.accentFg} />
        ) : (
          <>
            <Feather name="music" size={15} color={Palette.accentFg} />
            <Text style={styles.buttonText}>Sound Healing</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={onBreathingPress}
        activeOpacity={0.7}
        disabled={disabled || isSoundHealingLoading}
        accessibilityRole="button"
      >
        <Feather name="wind" size={15} color={Palette.accentFg} />
        <Text style={styles.buttonText}>Breathing Exercise</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={onTherapistPress}
        activeOpacity={0.7}
        disabled={disabled || isSoundHealingLoading}
        accessibilityRole="button"
      >
        <Feather name="user" size={15} color={Palette.accentFg} />
        <Text style={styles.buttonText}>Human Therapist</Text>
      </TouchableOpacity>
      {onSharePress && (
        <TouchableOpacity
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={onSharePress}
          activeOpacity={0.7}
          disabled={disabled}
          accessibilityRole="button"
        >
          <Feather name="share-2" size={15} color={Palette.accentFg} />
          <Text style={styles.buttonText}>Share with therapist</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 0,
    marginBottom: 8,
  },
  scrollContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    height: 40,
    minWidth: 44,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.textSoft,
    textAlign: "center",
  },
});
