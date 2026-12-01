import { AppHeader } from "@/components/ui/AppHeader";
import { Palette } from "@/constants/theme";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

export default function PrivacyPolicyScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AppHeader leftIcon="arrow-left" title="Privacy Policy" showAvatar={false} />
      <WebView
        source={{ uri: "https://soulai.in/privacy?is_mobile=true" }}
        style={styles.webview}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Palette.accentFg} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  webview: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Palette.black,
    justifyContent: "center",
    alignItems: "center",
  },
});
