import { FontFamily, Palette, Radius } from "@/constants/theme";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  BaseToast,
  BaseToastProps,
  ErrorToast,
  ToastConfig as ToastConfigType,
} from "react-native-toast-message";

const toastStyle = (accent: string) => ({
  borderLeftColor: accent,
  borderLeftWidth: 4,
  backgroundColor: Palette.surface,
  borderWidth: 1,
  borderColor: Palette.borderStrong,
  height: "auto" as const,
  minHeight: 70,
  paddingVertical: 10,
  borderRadius: Radius.md,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.5,
  shadowRadius: 16,
  elevation: 8,
  width: "90%" as const,
});

const sharedProps: Partial<BaseToastProps> = {
  text2NumberOfLines: 2,
  contentContainerStyle: { paddingHorizontal: 15 },
  text1Style: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  text2Style: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.textMuted,
  },
};

export const toastConfig: ToastConfigType = {
  success: (props) => <BaseToast {...props} {...sharedProps} style={toastStyle(Palette.accent)} />,
  error: (props) => <ErrorToast {...props} {...sharedProps} style={toastStyle(Palette.danger)} />,
  info: (props) => <BaseToast {...props} {...sharedProps} style={toastStyle(Palette.textSoft)} />,
  inAppNotification: ({ text1, text2, props }) => (
    <TouchableOpacity
      activeOpacity={0.95}
      onPress={props?.onPress}
      style={styles.notificationContainer}
      accessibilityRole="button"
    >
      <View style={styles.leftStripe} />
      <View style={styles.contentRow}>
        <View style={styles.iconWrapper}>
          <Feather name="bell" size={normalize(16)} color={Palette.accentFg} />
        </View>

        <View style={styles.textContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.appTitle}>SOUL AI</Text>
            <View style={styles.dot} />
            <Text style={styles.notificationTitle} numberOfLines={1}>
              {text1}
            </Text>
          </View>
          <Text style={styles.notificationBody} numberOfLines={2}>
            {text2}
          </Text>
        </View>

        <View style={styles.arrowWrapper}>
          <Feather name="chevron-right" size={normalize(16)} color={Palette.textSubtle} />
        </View>
      </View>
    </TouchableOpacity>
  ),
};

const styles = StyleSheet.create({
  notificationContainer: {
    width: "92%",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radius.md,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
    alignSelf: "center",
    marginTop: Platform.OS === "ios" ? hp(1.5) : hp(2.5),
  },
  leftStripe: {
    width: 4,
    height: "100%",
    backgroundColor: Palette.accent,
  },
  contentRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: moderateScale(12),
    paddingHorizontal: moderateScale(14),
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceRaised,
    justifyContent: "center",
    alignItems: "center",
    marginRight: moderateScale(12),
  },
  textContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(0.3),
  },
  appTitle: {
    fontFamily: FontFamily.bold,
    fontSize: normalize(11),
    color: Palette.accentFg,
    letterSpacing: 0.8,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.textSubtle,
    marginHorizontal: moderateScale(6),
  },
  notificationTitle: {
    flex: 1,
    fontFamily: FontFamily.semibold,
    fontSize: normalize(14),
    color: Palette.text,
  },
  notificationBody: {
    fontFamily: FontFamily.regular,
    fontSize: normalize(13),
    color: Palette.textMuted,
    lineHeight: normalize(18),
  },
  arrowWrapper: {
    marginLeft: moderateScale(10),
    justifyContent: "center",
    alignItems: "center",
  },
});
