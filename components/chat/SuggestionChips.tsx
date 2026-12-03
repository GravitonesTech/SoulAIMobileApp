/** Short replies the user can tap instead of typing (from Soul's latest message). */
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";

export function SuggestionChips({ items, onPick }: { items: string[]; onPick: (text: string) => void }) {
  if (!items.length) return null;
  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOut.duration(160)}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
        {items.map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              haptics.selection();
              onPick(s);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Reply: ${s}`}
            style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.text}>{s}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingLeft: 36, paddingRight: 8, paddingBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.accentFg,
  },
  text: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.accentFg },
});
