/**
 * What Soul remembers: Soul's private notes about the user (from chats and voice calls), the
 * conversations it can recall, and full control: edit the notes, forget one conversation, forget
 * everything, or turn memory off. Stored only in SoulAI's own database.
 */
import { EmptyState, SkeletonList } from "@/components/illustrations";
import { IconButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { ApiResult } from "@/utils/api";
import { goBack } from "@/utils/navigation";
import { SoulMemoryData, soulChat } from "@/utils/soulChat";
import { apiClient } from "@/utils/api";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

function when(s: string) {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function MemoryScreen() {
  const [data, setData] = useState<SoulMemoryData | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    soulChat.getReviewNotice().then((r) => r.success && r.data && setReview(!!r.data.allowed));
    const res = await soulChat.getMemory();
    setData(res.success && res.data ? res.data : { enabled: true, profile: "", updated_at: null, summaries: [] });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const apply = (res: ApiResult<SoulMemoryData>, ok?: string) => {
    if (res.success && res.data) {
      setData(res.data);
      if (ok) toast.success(ok);
    } else {
      toast.error("Couldn’t save", res.message || "Please try again.");
    }
  };

  const toggle = async (enabled: boolean) => {
    haptics.selection();
    setData((d) => (d ? { ...d, enabled } : d));
    apply(await soulChat.updateMemory({ enabled }));
  };

  const saveNotes = async () => {
    setBusy(true);
    apply(await soulChat.updateMemory({ profile: draft }), "Saved");
    setBusy(false);
    setEditing(false);
  };

  const forgetOne = (sessionId: string) =>
    Alert.alert("Forget this conversation?", "Soul won’t recall it anymore. The chat itself stays in your history.", [
      { text: "Keep", style: "cancel" },
      { text: "Forget", style: "destructive", onPress: async () => apply(await soulChat.forgetConversation(sessionId)) },
    ]);

  const forgetAll = () =>
    Alert.alert("Forget everything?", "Soul’s notes and all remembered conversations will be deleted. This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Forget everything",
        style: "destructive",
        onPress: async () => apply(await soulChat.forgetAll(), "Soul has forgotten everything"),
      },
    ]);

  const empty = data && !data.profile.trim() && data.summaries.length === 0;

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack("/profile")} />
          <SText variant="heading">What Soul remembers</SText>
          <View style={{ width: 44 }} />
        </View>

        {data === null ? (
          <View style={{ padding: Space.screen }}>
            <SkeletonList count={3} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.switchCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.switchTitle}>Let Soul remember</Text>
                <Text style={styles.switchSub}>
                  Soul keeps short private notes so you never have to start from zero. Only you and Soul see them.
                </Text>
              </View>
              <Switch
                value={data.enabled}
                onValueChange={toggle}
                trackColor={{ true: Palette.accent, false: Palette.surfaceRaised }}
                thumbColor="#fff"
                accessibilityLabel="Let Soul remember"
              />
            </View>

            <View style={styles.switchCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.switchTitle}>Let the Soul team review my chats and calls</Text>
                <Text style={styles.switchSub}>
                  Only authorised team members, every view recorded, to keep Soul safe and improve it. Call transcripts are deleted after 30
                  days. Turning this off hides your conversations from review and deletes stored call transcripts.
                </Text>
              </View>
              <Switch
                value={!!review}
                disabled={review === null}
                onValueChange={async (on) => {
                  haptics.selection();
                  setReview(on);
                  const res = await soulChat.setReviewAllowed(on);
                  if (!res.success) {
                    setReview(!on);
                    toast.error("Couldn’t save", "Please try again.");
                  }
                }}
                trackColor={{ true: Palette.accent, false: Palette.surfaceRaised }}
                thumbColor="#fff"
                accessibilityLabel="Let the Soul team review my chats and calls"
              />
            </View>

            <View style={styles.switchCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.switchTitle}>Delete my account and data</Text>
                <Text style={styles.switchSub}>
                  Ask us to erase your chats, calls, notes, answers and profile and close your login. The team handles it and your login stops working once it is done.
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  Alert.alert("Delete your account and data?", "This can’t be undone once the team processes it.", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Request deletion",
                      style: "destructive",
                      onPress: async () => {
                        const res = await apiClient.post("/users/wellness/delete-request", {}, { showToastOnError: false });
                        if (res.success) toast.success("Request sent", "We’ll confirm once your data is deleted.");
                        else toast.error("Couldn’t send", "Please try again.");
                      },
                    },
                  ])
                }
                accessibilityRole="button"
                accessibilityLabel="Request deletion of my account and data"
                style={[styles.btn, styles.btnGhost]}
              >
                <Text style={styles.btnGhostText}>Request</Text>
              </Pressable>
            </View>

            {!data.enabled ? (
              <Text style={styles.off}>Memory is off. Soul won’t save or use notes about you. Existing notes stay until you delete them.</Text>
            ) : null}

            {empty ? (
              <EmptyState
                illustration="journey"
                title="Nothing yet"
                message="After you chat or call, Soul jots down what matters so it can pick up where you left off."
              />
            ) : (
              <>
                {/* Notes */}
                <Animated.View entering={FadeInDown.duration(240)} style={styles.card}>
                  <View style={styles.cardHead}>
                    <Text style={styles.cardTitle}>Soul’s notes about you</Text>
                    {!editing && (
                      <Pressable
                        onPress={() => {
                          setDraft(data.profile);
                          setEditing(true);
                        }}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Edit notes"
                      >
                        <Feather name="edit-2" size={17} color={Palette.textMuted} />
                      </Pressable>
                    )}
                  </View>
                  {editing ? (
                    <>
                      <TextInput
                        value={draft}
                        onChangeText={setDraft}
                        multiline
                        style={styles.input}
                        placeholder="Anything you’d like Soul to know or forget"
                        placeholderTextColor={Palette.textSubtle}
                        maxLength={2200}
                      />
                      <View style={styles.editRow}>
                        <Pressable onPress={() => setEditing(false)} style={[styles.btn, styles.btnGhost]} accessibilityRole="button">
                          <Text style={styles.btnGhostText}>Cancel</Text>
                        </Pressable>
                        <Pressable onPress={saveNotes} style={[styles.btn, styles.btnFill]} accessibilityRole="button" disabled={busy}>
                          {busy ? <ActivityIndicator color={Palette.accentInk} /> : <Text style={styles.btnFillText}>Save</Text>}
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.notes}>{data.profile.trim() || "No notes yet."}</Text>
                  )}
                  {!!data.updated_at && !editing && <Text style={styles.meta}>Updated {when(data.updated_at)}</Text>}
                </Animated.View>

                {/* Conversations */}
                {data.summaries.length > 0 && (
                  <View style={{ gap: 10 }}>
                    <Text style={styles.section}>Conversations Soul can recall</Text>
                    {data.summaries.map((s, i) => (
                      <Animated.View key={s.session_id} entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(220)} style={styles.convo}>
                        <View style={styles.convoHead}>
                          <View style={styles.kind}>
                            <Feather name={s.kind === "voice" ? "phone" : "message-circle"} size={12} color={Palette.accentFg} />
                            <Text style={styles.kindText}>
                              {s.kind === "voice" ? "Call" : "Chat"} · {when(s.updated_at)}
                            </Text>
                          </View>
                          <Pressable onPress={() => forgetOne(s.session_id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Forget this conversation">
                            <Feather name="trash-2" size={16} color={Palette.textMuted} />
                          </Pressable>
                        </View>
                        <Text style={styles.convoText}>{s.summary}</Text>
                      </Animated.View>
                    ))}
                  </View>
                )}

                <Pressable onPress={forgetAll} style={styles.forget} accessibilityRole="button">
                  <Text style={styles.forgetText}>Forget everything</Text>
                </Pressable>
              </>
            )}
            <Text style={styles.privacy}>
              <Feather name="lock" size={12} color={Palette.textSubtle} /> Stored only in SoulAI’s own database. Delete it any time.
            </Text>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  scroll: { padding: Space.screen, gap: Space.lg, paddingBottom: 60 },
  switchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: Radius.md,
    backgroundColor: accentA(0.08),
    borderWidth: 1,
    borderColor: accentA(0.3),
  },
  switchTitle: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  switchSub: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
  off: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  card: { padding: 16, gap: 10, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  notes: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22, color: Palette.textSoft },
  meta: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textSubtle },
  input: {
    minHeight: 220,
    textAlignVertical: "top",
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Palette.text,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  editRow: { flexDirection: "row", gap: 10 },
  btn: { flex: 1, height: 44, borderRadius: Radius.pill, alignItems: "center", justifyContent: "center" },
  btnGhost: { borderWidth: 1, borderColor: Palette.borderStrong },
  btnGhostText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  btnFill: { backgroundColor: Palette.accent },
  btnFillText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentInk },
  section: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.textMuted },
  convo: { padding: 14, gap: 8, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  convoHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kind: { flexDirection: "row", alignItems: "center", gap: 6 },
  kindText: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textMuted },
  convoText: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textSoft },
  forget: { alignSelf: "center", paddingVertical: 10, paddingHorizontal: 16 },
  forgetText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.danger },
  privacy: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle, textAlign: "center" },
});
