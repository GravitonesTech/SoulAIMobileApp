/**
 * App-wide toasts.
 *
 * - success / error / info: a compact floating "snackbar" near the bottom of the screen, in
 *   high-contrast inverse colours (dark pill on light theme, light pill on dark theme) with a
 *   coloured status icon. Tap to dismiss.
 * - inAppNotification: a push that arrives while the app is open — a top banner (where people
 *   expect notifications) in the app's card style, tap to open.
 */
import { LogoMark } from "@/components/soul";
import { FontFamily, isDark, Palette } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Toast, { ToastConfig as ToastConfigType } from "react-native-toast-message";

// Inverse surface: stands out on any screen in either theme.
const INV = isDark
  ? { bg: "#F2F2EE", text: "#0A0A0A", sub: "#55555C" }
  : { bg: "#17181A", text: "#FFFFFF", sub: "rgba(255,255,255,0.7)" };

const KIND = {
  success: { icon: "check" as const, bg: Palette.accent, fg: Palette.accentInk },
  error: { icon: "alert-circle" as const, bg: "#FF6B5E", fg: "#FFFFFF" },
  info: { icon: "info" as const, bg: isDark ? "#3A3A3F" : "#E6E6EA", fg: isDark ? "#FFFFFF" : "#17181A" },
};

function Snackbar({ kind, title, message }: { kind: keyof typeof KIND; title?: string; message?: string }) {
  const k = KIND[kind];
  return (
    <Pressable
      onPress={() => Toast.hide()}
      accessibilityRole="alert"
      accessibilityLabel={[title, message].filter(Boolean).join(". ")}
      style={styles.snack}
    >
      <View style={[styles.icon, { backgroundColor: k.bg }]}>
        <Feather name={k.icon} size={16} color={k.fg} />
      </View>
      <View style={{ flex: 1 }}>
        {!!title && (
          <Text style={[styles.title, { color: INV.text }]} numberOfLines={2}>
            {title}
          </Text>
        )}
        {!!message && (
          <Text style={[styles.message, { color: INV.sub }]} numberOfLines={3}>
            {message}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

export const toastConfig: ToastConfigType = {
  success: ({ text1, text2 }) => <Snackbar kind="success" title={text1} message={text2} />,
  error: ({ text1, text2 }) => <Snackbar kind="error" title={text1} message={text2} />,
  info: ({ text1, text2 }) => <Snackbar kind="info" title={text1} message={text2} />,
  inAppNotification: ({ text1, text2, props }) => (
    <Pressable
      onPress={() => {
        Toast.hide();
        props?.onPress?.();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Notification: ${text1 ?? ""}. ${text2 ?? ""}`}
      style={({ pressed }) => [styles.banner, pressed && { opacity: 0.92 }]}
    >
      <View style={styles.bannerMark}>
        <LogoMark size={20} color={Palette.accentInk} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.bannerHead}>
          <Text style={styles.bannerApp}>Soul AI</Text>
          <Text style={styles.bannerNow}>now</Text>
        </View>
        {!!text1 && (
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {text1}
          </Text>
        )}
        {!!text2 && (
          <Text style={styles.bannerMsg} numberOfLines={2}>
            {text2}
          </Text>
        )}
      </View>
      <Feather name="chevron-right" size={18} color={Palette.textMuted} />
    </Pressable>
  ),
};

const styles = StyleSheet.create({
  snack: {
    width: "92%",
    maxWidth: 480,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: 20,
    backgroundColor: INV.bg,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontFamily: FontFamily.semibold, fontSize: 15, lineHeight: 20 },
  message: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, marginTop: 1 },

  banner: {
    width: "94%",
    maxWidth: 520,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    shadowColor: "#000",
    shadowOpacity: isDark ? 0.5 : 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  bannerMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerHead: { flexDirection: "row", justifyContent: "space-between" },
  bannerApp: { fontFamily: FontFamily.semibold, fontSize: 12, color: Palette.textMuted },
  bannerNow: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle },
  bannerTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  bannerMsg: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
});
