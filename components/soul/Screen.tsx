import { Palette, Space } from "@/constants/theme";
import React from "react";
import {
  RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { TopGlow } from "./Glow";

/** Height reserved at the bottom of tab screens so content clears the floating tab bar. */
export const TAB_BAR_SPACE = 112;

/**
 * Standard screen shell: black base, optional top glow, safe-area aware.
 * `scroll` wraps content in a ScrollView with the screen gutter.
 */
export function Screen({
  children,
  scroll = true,
  glow = false,
  withTabBar = false,
  contentStyle,
  refreshControl,
  edges = ["top"],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  glow?: boolean;
  withTabBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  edges?: ("top" | "bottom" | "left" | "right")[];
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = withTabBar ? TAB_BAR_SPACE : Math.max(insets.bottom, Space.xl) + Space.md;

  return (
    <View style={styles.root}>
      {glow && <TopGlow />}
      <SafeAreaView style={styles.safe} edges={edges}>
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl}
            contentContainerStyle={[styles.content, { paddingBottom: bottomPad }, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, contentStyle]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Space.screen,
    paddingTop: Space.md,
    gap: 22,
  },
});
