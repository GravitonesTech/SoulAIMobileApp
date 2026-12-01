import { Palette } from "@/constants/theme";
import React from "react";
import { Image, StyleProp, View, ViewStyle } from "react-native";

/** The Soul AI figure mark (no wordmark). Tintable. */
export function LogoMark({
  size = 32,
  color = Palette.text,
  style,
}: {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style} accessibilityRole="image" accessibilityLabel="Soul AI">
      <Image
        source={require("@/assets/images/logo-mark.png")}
        style={{ width: size, height: size, tintColor: color }}
        resizeMode="contain"
      />
    </View>
  );
}

/** Full Soul AI logo: figure mark above the "Soul AI" wordmark. `width` drives the size. */
export function LogoFull({
  width = 120,
  color = Palette.text,
  style,
}: {
  width?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  // logo-full.png is 520 × 621
  return (
    <View style={style} accessibilityRole="image" accessibilityLabel="Soul AI">
      <Image
        source={require("@/assets/images/logo-full.png")}
        style={{ width, height: width * (621 / 520), tintColor: color }}
        resizeMode="contain"
      />
    </View>
  );
}
