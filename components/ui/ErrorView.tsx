import React from "react";
import { StyleSheet, Text, View, StyleProp, ViewStyle } from "react-native";
import { Illustration } from "@/components/illustrations";
import { AppButton } from "@/components/ui/AppButton";
import { Palette, Radius } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { normalize, moderateScale, hp } from "@/utils/responsive";

export interface ErrorViewProps {
  message?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  isFullPage?: boolean;
}

export function ErrorView({
  message = "An unexpected network error occurred",
  onRetry,
  style,
  isFullPage = false,
}: ErrorViewProps) {
  const isNetwork = /network|offline|internet|connect|timeout/i.test(message);
  return (
    <View style={[styles.container, isFullPage ? styles.fullPage : styles.card, style]}>
      <Illustration name={isNetwork ? "offline" : "error"} size={isFullPage ? 180 : 130} />
      <Text style={styles.title}>{isNetwork ? "You're offline" : "Something went wrong"}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && <AppButton title={isNetwork ? "Try again" : "Retry"} onPress={onRetry} style={styles.button} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: moderateScale(24),
  },
  fullPage: {
    flex: 1,
    height: "100%",
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginVertical: hp(2),
  },
  iconContainer: {
    width: normalize(60),
    height: normalize(60),
    borderRadius: normalize(30),
    backgroundColor: Palette.sosBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: hp(2),
  },
  title: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(18),
    color: Palette.text,
    marginBottom: hp(1),
    textAlign: "center",
  },
  message: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(14),
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: normalize(20),
    marginBottom: hp(3),
    paddingHorizontal: moderateScale(10),
  },
  button: {
    minWidth: normalize(140),
    maxWidth: normalize(200),
    height: normalize(44),
    paddingVertical: 0,
  },
});
