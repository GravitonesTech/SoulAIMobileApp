import { FontFamily, Palette, Radius, fgA } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const TAB_ROUTES: Record<string, { label: string; icon: keyof typeof Feather.glyphMap }> = {
  today: { label: "Today", icon: "sun" },
  talk: { label: "Talk", icon: "message-circle" },
  heal: { label: "Heal", icon: "feather" },
  "human-therapists": { label: "Therapists", icon: "users" },
};

/**
 * Floating pill tab bar. Only renders while one of the four main tabs is focused,
 * so inner screens (chat, SOS, sound healing…) stay full-screen.
 */
export function SoulTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", () => setKeyboardOpen(true));
    const showA = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardWillHide", () => setKeyboardOpen(false));
    const hideA = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      showA.remove();
      hide.remove();
      hideA.remove();
    };
  }, []);

  const focused = state.routes[state.index];
  if (!TAB_ROUTES[focused.name] || keyboardOpen) return null;

  const tabs = state.routes.filter((r) => TAB_ROUTES[r.name]);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom - 8, 14) }]}
    >
      <View style={styles.bar}>
        {tabs.map((route) => {
          const meta = TAB_ROUTES[route.name];
          const isFocused = focused.key === route.key;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={meta.label}
              accessibilityState={{ selected: isFocused }}
              onPress={() => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  Haptics.selectionAsync().catch(() => {});
                  // Keep the tab's own state (e.g. the open chat in Talk) when switching back to it.
                  navigation.navigate({ name: route.name, params: route.params, merge: true } as never);
                }
              }}
              style={[styles.item, isFocused ? styles.itemActive : null]}
            >
              <Feather
                name={meta.icon}
                size={21}
                color={isFocused ? Palette.ink : Palette.textMuted}
              />
              {isFocused && <Text style={styles.label}>{meta.label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
  },
  bar: {
    height: 64,
    borderRadius: Radius.xl,
    backgroundColor: Palette.surfaceTabBar,
    borderWidth: 1,
    borderColor: fgA(0.09),
    flexDirection: "row",
    padding: 6,
    gap: 4,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: {
    flex: 1,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  itemActive: {
    flex: 1.7,
    backgroundColor: Palette.accent,
  },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Palette.ink,
  },
});
