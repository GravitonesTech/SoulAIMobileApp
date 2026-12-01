import { FontFamily } from "@/constants/theme";
import { normalize } from "@/utils/responsive";

export const Typography = {
  fonts: {
    light: FontFamily.light,
    regular: FontFamily.regular,
    medium: FontFamily.medium,
    semibold: FontFamily.semibold,
    // "bold" maps to SemiBold: Urbanist reads heavier than Nunito Sans at the same weight.
    bold: FontFamily.semibold,
    heavy: FontFamily.bold,
  },
  sizes: {
    splashText: normalize(20),
    title: normalize(32),
    subtitle: normalize(16),
  },
};
