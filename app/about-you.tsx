/**
 * About you: everything SoulAI knows about the user, grouped, fully in their control.
 * Tap to answer or change; remove anything; confirm what Soul picked up in chat; turn the
 * health & personal habits section on or off.
 */
import { SkeletonList } from "@/components/illustrations";
import { QuestionCard } from "@/components/profile/QuestionCard";
import { IconButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { ProfileData, ProfileItem, profileFacts, showValue } from "@/utils/profileFacts";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AboutYouScreen() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await profileFacts.get();
    if (res.success && res.data) setData(res.data);
    else setData({ sensitive_opt_in: false, known: 0, groups: [] });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const removeItem = (it: ProfileItem) =>
    Alert.alert(`Remove “${it.label}”?`, "Soul won’t use it anymore.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await profileFacts.remove(it.key);
          setOpen(null);
          load();
        },
      },
    ]);

  const confirmItem = async (it: ProfileItem) => {
    haptics.selection();
    await profileFacts.confirm(it.key);
    load();
  };

  const toggleSensitive = (on: boolean) => {
    const apply = async () => {
      const res = await profileFacts.setSensitive(on);
      if (!res.success) toast.error("Couldn’t save", "Please try again.");
      load();
    };
    if (!on) {
      Alert.alert("Turn off health & personal habits?", "Anything saved in that section will be deleted.", [
        { text: "Cancel", style: "cancel" },
        { text: "Turn off", style: "destructive", onPress: apply },
      ]);
    } else apply();
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack("/profile")} />
          <SText variant="heading">About you</SText>
          <View style={{ width: 44 }} />
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          {data === null ? (
            <View style={{ padding: Space.screen }}>
              <SkeletonList count={5} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
              <Text style={styles.lead}>
                What you share here helps Soul understand your life, so it can talk to you like someone who knows you. Answer only
                what you like; change or remove anything any time.
              </Text>

              {data.groups.map((g) => (
                <View key={g.id} style={{ gap: 8 }}>
                  <Text style={styles.section}>{g.label}</Text>
                  <View style={styles.group}>
                    {g.items.map((it, i) => {
                      const isOpen = open === it.key;
                      const fromChat = it.value != null && it.confirmed === false;
                      return (
                        <View key={it.key} style={[styles.row, i > 0 && styles.rowBorder]}>
                          <Pressable
                            onPress={() => {
                              haptics.selection();
                              setOpen(isOpen ? null : it.key);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`${it.label}: ${showValue(it.value) || "not added"}`}
                            style={styles.rowHead}
                          >
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={styles.label}>{it.label}</Text>
                              <Text style={[styles.value, it.value == null && styles.empty]} numberOfLines={2}>
                                {showValue(it.value) || "Add"}
                              </Text>
                              {fromChat && <Text style={styles.chatTag}>Picked up in chat · tap to confirm</Text>}
                            </View>
                            <Feather name={isOpen ? "chevron-up" : "chevron-down"} size={18} color={Palette.textMuted} />
                          </Pressable>
                          {isOpen && (
                            <View style={{ gap: 10, paddingBottom: 6 }}>
                              <QuestionCard
                                item={it}
                                variant="edit"
                                onDone={(saved) => {
                                  setOpen(null);
                                  if (saved) load();
                                }}
                              />
                              <View style={styles.actions}>
                                {fromChat && (
                                  <Pressable onPress={() => confirmItem(it)} accessibilityRole="button">
                                    <Text style={styles.action}>That’s right</Text>
                                  </Pressable>
                                )}
                                {it.value != null && (
                                  <Pressable onPress={() => removeItem(it)} accessibilityRole="button">
                                    <Text style={[styles.action, { color: Palette.danger }]}>Remove</Text>
                                  </Pressable>
                                )}
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}

              <View style={styles.switchCard}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.switchTitle}>Health & personal habits</Text>
                  <Text style={styles.switchSub}>
                    Let Soul ask about things like sleep conditions, medicines you take, smoking or faith. Off by default.
                  </Text>
                </View>
                <Switch
                  value={data.sensitive_opt_in}
                  onValueChange={toggleSensitive}
                  trackColor={{ true: Palette.accent, false: Palette.surfaceRaised }}
                  thumbColor="#fff"
                  accessibilityLabel="Health and personal habits"
                />
              </View>

              <Text style={styles.privacy}>
                <Feather name="lock" size={12} color={Palette.textSubtle} /> Private to you and Soul. Never shared with your employer or
                anyone else.
              </Text>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  scroll: { padding: Space.screen, gap: Space.lg, paddingBottom: 60 },
  lead: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  section: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.textMuted, marginLeft: 4 },
  group: { borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, paddingHorizontal: 14 },
  row: { paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted },
  value: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  empty: { color: Palette.accentFg, fontFamily: FontFamily.medium },
  chatTag: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.accentFg },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 20 },
  action: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.textSoft },
  switchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: Radius.md,
    backgroundColor: accentA(0.06),
    borderWidth: 1,
    borderColor: accentA(0.25),
  },
  switchTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  switchSub: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
  privacy: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle, textAlign: "center" },
});
