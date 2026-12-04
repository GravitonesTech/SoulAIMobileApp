/**
 * Shows what the team set in the admin panel: a maintenance screen, a "please update" screen, and a
 * dismissible announcement. Renders nothing when none of them apply.
 */
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { appConfig, updateInfo, useAppConfig } from "@/utils/appConfig";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { AppState, Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function ConfigGate() {
  const cfg = useAppConfig();
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    appConfig.refresh().catch(() => {});
    const sub = AppState.addEventListener("change", (s) => s === "active" && appConfig.refresh().catch(() => {}));
    return () => sub.remove();
  }, []);

  const maintenance = cfg.maintenance?.on;
  const update = updateInfo(cfg);
  const ann = cfg.announcement?.active && cfg.announcement.id !== dismissed ? cfg.announcement : null;

  if (maintenance || update.required) {
    return (
      <Modal visible animationType="fade" statusBarTranslucent>
        <SafeAreaView style={styles.full}>
          <Feather name={maintenance ? "tool" : "download"} size={40} color={Palette.accent} />
          <Text style={styles.title}>{maintenance ? "Back soon" : "Please update Soul"}</Text>
          <Text style={styles.body}>
            {maintenance ? cfg.maintenance?.message || "We're doing a short update. Please come back soon." : "A newer version is needed to keep going. It only takes a minute."}
          </Text>
          {!maintenance && update.url ? (
            <Pressable style={styles.btn} onPress={() => Linking.openURL(update.url!)} accessibilityRole="button">
              <Text style={styles.btnText}>Update now</Text>
            </Pressable>
          ) : null}
        </SafeAreaView>
      </Modal>
    );
  }

  if (!ann || (!ann.title && !ann.body)) return null;
  return (
    <SafeAreaView pointerEvents="box-none" style={styles.bannerWrap} edges={["top"]}>
      <View style={styles.banner}>
        <View style={{ flex: 1 }}>
          {ann.title ? <Text style={styles.bTitle}>{ann.title}</Text> : null}
          {ann.body ? <Text style={styles.bBody}>{ann.body}</Text> : null}
        </View>
        <Pressable onPress={() => setDismissed(ann.id ?? "x")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Feather name="x" size={18} color={Palette.text} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1, backgroundColor: Palette.black, alignItems: "center", justifyContent: "center", padding: 32, gap: 14 },
  title: { fontFamily: FontFamily.bold, fontSize: 24, color: Palette.text, textAlign: "center" },
  body: { fontFamily: FontFamily.regular, fontSize: 15, color: Palette.textMuted, textAlign: "center", lineHeight: 22 },
  btn: { marginTop: 8, backgroundColor: Palette.accent, paddingHorizontal: 28, paddingVertical: 14, borderRadius: Radius.pill },
  btnText: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.black },
  bannerWrap: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 12, zIndex: 50 },
  banner: { flexDirection: "row", gap: 12, alignItems: "flex-start", backgroundColor: Palette.surfaceRaised, borderColor: Palette.border, borderWidth: 1, borderRadius: Radius.lg, padding: 14 },
  bTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  bBody: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted, marginTop: 2, lineHeight: 18 },
});
