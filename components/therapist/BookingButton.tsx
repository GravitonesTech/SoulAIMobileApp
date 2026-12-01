import { PillButton } from "@/components/soul";
import { Palette } from "@/constants/theme";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface BookingButtonProps {
  text?: string;
  onPress?: () => void;
}

export const BookingButton = ({ text = "Book Session", onPress }: BookingButtonProps) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}
    >
      <PillButton title={text} icon="calendar" size="lg" fullWidth onPress={onPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: Palette.black,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
});
