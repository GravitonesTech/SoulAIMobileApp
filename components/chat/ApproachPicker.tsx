/**
 * Bottom sheet to pick how Soul approaches the conversation (Supportive, CBT, ACT, …).
 * Loads the approaches from master-service; the current one is ticked.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, isDark } from "@/constants/theme";
import { Therapy } from "@/types/therapy";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

let cache: Therapy[] | null = null;

export function ApproachPicker({
  visible,
  current,
  onPick,
  onClose,
}: {
  visible: boolean;
  current?: string;
  onPick: (t: Therapy) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<Therapy[] | null>(cache);

  useEffect(() => {
    if (!visible || cache) return;
    apiClient.get<Therapy[]>(ENDPOINTS.master.therapies, { showToastOnError: false }).then((res) => {
      if (res.success && res.data) {
        cache = [
          { id: 0, name: "Default", short_name: "default", description: "Just talk. Soul listens and uses whatever helps. Recommended.", status: true },
          ...res.data.filter((t) => t.status !== false),
        ];
        setItems(cache);
      } else setItems([]);
    });
  }, [visible]);

  const cur = (current || "supportive").toLowerCase();

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Animated.View entering={FadeInDown.duration(220)} style={styles.sheet}>
          <Pressable>
            <Text style={styles.title}>How should Soul help?</Text>
            <Text style={styles.sub}>You can switch any time; the conversation carries on.</Text>
            {items === null ? (
              <ActivityIndicator color={Palette.accentFg} style={{ marginVertical: 24 }} />
            ) : (
              <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 8, paddingTop: 14 }}>
                {items.map((t) => {
                  const on = t.short_name?.toLowerCase() === cur;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        haptics.selection();
                        onPick(t);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && { opacity: 0.85 }]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.name}>{t.name}</Text>
                        {!!t.description && (
                          <Text style={styles.desc} numberOfLines={2}>
                            {t.description}
                          </Text>
                        )}
                      </View>
                      {on && <Feather name="check" size={18} color={Palette.accentFg} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(10,10,10,0.4)" },
  sheet: {
    padding: 20,
    paddingBottom: 36,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
  },
  title: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text },
  sub: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted, marginTop: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  rowOn: { borderColor: Palette.accent },
  name: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  desc: { fontFamily: FontFamily.regular, fontSize: 12, lineHeight: 17, color: Palette.textMuted },
});
