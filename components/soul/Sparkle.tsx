import { Palette } from "@/constants/theme";
import React from "react";
import Svg, { Path } from "react-native-svg";

/** Four-point sparkle — the Soul AI mark. */
export function Sparkle({ size = 20, color = Palette.accent }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10z"
        fill={color}
      />
    </Svg>
  );
}
