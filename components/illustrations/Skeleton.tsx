import { Palette, Radius, Space } from "@/constants/theme";
import React, { useEffect } from "react";
import { DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/** A softly pulsing placeholder block. Compose these to mirror the real layout while data loads. */
export function Skeleton({
  width = "100%",
  height = 14,
  radius = 8,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const o = useSharedValue(0.45);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 850, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radius, backgroundColor: Palette.surfaceRaised }, a, style]}
    />
  );
}

/** Placeholder for a therapist / person row: avatar + two lines + trailing pill. */
export function SkeletonListItem({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      <Skeleton width={56} height={56} radius={28} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="62%" height={14} />
        <Skeleton width="40%" height={12} />
      </View>
      <Skeleton width={64} height={28} radius={14} />
    </View>
  );
}

/** Placeholder for a tall card (hero tiles, therapist cards). */
export function SkeletonCard({ height = 140, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, { height }, style]}>
      <Skeleton width={40} height={40} radius={14} />
      <View style={{ gap: 8 }}>
        <Skeleton width="55%" height={16} />
        <Skeleton width="80%" height={12} />
      </View>
    </View>
  );
}

/** N list rows, for lists that are loading for the first time. */
export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View style={{ gap: Space.md }}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonListItem key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  card: {
    justifyContent: "space-between",
    padding: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
});
