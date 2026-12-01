import { PillButton } from "@/components/soul/Primitives";
import { Palette, Space, TextStyles } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Illustration, IllustrationName } from "./Illustration";

/**
 * Friendly empty / error state: illustration + short message + one clear next step.
 * Copy guideline: say what's here, why it's empty, and what to do next — warmly, in one line each.
 */
export function EmptyState({
  illustration,
  title,
  message,
  actionLabel,
  actionIcon,
  onAction,
  secondaryLabel,
  onSecondary,
  size = 180,
  compact = false,
  style,
}: {
  illustration: IllustrationName;
  title: string;
  message?: string;
  actionLabel?: string;
  actionIcon?: keyof typeof Feather.glyphMap;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  size?: number;
  /** Smaller, for inline sections inside a scrolling screen. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(380)}
      style={[styles.wrap, compact && styles.compact, style]}
      accessibilityRole="summary"
    >
      <Illustration name={illustration} size={compact ? Math.min(size, 130) : size} />
      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
      {!!message && <Text style={styles.message}>{message}</Text>}
      {(actionLabel || secondaryLabel) && (
        <View style={styles.actions}>
          {actionLabel && onAction && (
            <PillButton title={actionLabel} icon={actionIcon} size={compact ? "sm" : "md"} onPress={onAction} />
          )}
          {secondaryLabel && onSecondary && (
            <PillButton title={secondaryLabel} variant="ghost" size={compact ? "sm" : "md"} onPress={onSecondary} />
          )}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Space.xxl,
    paddingVertical: Space.xxxl,
    gap: Space.sm,
  },
  compact: {
    paddingVertical: Space.xl,
  },
  title: {
    ...TextStyles.h2,
    color: Palette.text,
    textAlign: "center",
    marginTop: Space.md,
  },
  titleCompact: {
    ...TextStyles.heading,
    marginTop: Space.sm,
  },
  message: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
    textAlign: "center",
    maxWidth: 300,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Space.sm,
    marginTop: Space.lg,
  },
});
