/**
 * Calls with Soul: date, length and what it was about (Soul's 2-3 line summary from memory).
 * Calls are stored on the phone; summaries come from Soul's memory on the server. Also sends
 * any call that never reached the server (e.g. the app was closed mid-call).
 */
import { appConfig } from "@/utils/appConfig";
import { toast } from "@/utils/toast";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { haptics } from "@/utils/haptics";
import { soulChat } from "@/utils/soulChat";
import { syncUnsentCalls } from "@/utils/soulVoice";
import { VoiceCallRecord, voiceStore } from "@/utils/voiceStore";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

const mins = (s: number) => (s < 60 ? "under a minute" : `${Math.round(s / 60)} min`);
const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  const day =
    d.toDateString() === today.toDateString()
      ? "Today"
      : d.toDateString() === y.toDateString()
        ? "Yesterday"
        : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return `${day}, ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
};

export function CallHistory() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const userKey = String(user?.id ?? user?.email ?? "me");
  const [calls, setCalls] = useState<VoiceCallRecord[]>([]);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [all, setAll] = useState(false);

  const load = useCallback(async () => {
    await syncUnsentCalls(userKey);
    const list = await voiceStore.recentCalls(userKey, 10).catch(() => [] as VoiceCallRecord[]);
    setCalls(list);
    const mem = await soulChat.getMemory();
    if (mem.success && mem.data) {
      const map: Record<string, string> = {};
      for (const s of mem.data.summaries) if (s.kind === "voice") map[s.session_id] = s.summary;
      setSummaries(map);
    }
  }, [userKey]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const remove = (c: VoiceCallRecord) =>
    Alert.alert("Delete this call?", "It will be removed from this phone and from what Soul remembers.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          haptics.selection();
          await voiceStore.deleteCall(c.callId);
          soulChat.forgetConversation(`voice-${c.callId}`).catch(() => {});
          setCalls((prev) => prev.filter((x) => x.callId !== c.callId));
        },
      },
    ]);

  if (!calls.length) return null;
  const shown = all ? calls : calls.slice(0, 3);

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.head}>
        <Text style={styles.section}>CALLS WITH SOUL</Text>
        <Pressable onPress={() => (appConfig.flag("voice_calls") ? router.push("/voice-call" as any) : toast.info("Calls are paused", "Voice calls are switched off for now."))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Call Soul">
          <Text style={styles.callNow}>Call now</Text>
        </Pressable>
      </View>
      {shown.map((c) => {
        const summary = summaries[`voice-${c.callId}`];
        const firstWords = c.lines.find((l) => l.who === "user")?.text;
        return (
          <Pressable key={c.callId} onLongPress={() => remove(c)} style={styles.row} accessibilityHint="Long press to delete">
            <View style={styles.icon}>
              <Feather name="phone" size={16} color={Palette.accentFg} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.meta}>
                <Text style={styles.when}>{when(c.startedAt)}</Text>
                <Text style={styles.len}>{mins(c.durationSec)}</Text>
              </View>
              <Text style={styles.summary} numberOfLines={3}>
                {summary || (firstWords ? `“${firstWords}”` : "Voice call with Soul")}
              </Text>
            </View>
            <Pressable onPress={() => remove(c)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete call">
              <Feather name="trash-2" size={16} color={Palette.textSubtle} />
            </Pressable>
          </Pressable>
        );
      })}
      {calls.length > 3 && (
        <Pressable onPress={() => setAll((a) => !a)} accessibilityRole="button" style={{ alignSelf: "center" }}>
          <Text style={styles.more}>{all ? "Show less" : `Show all ${calls.length} calls`}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  section: { fontFamily: FontFamily.semibold, fontSize: 12, letterSpacing: 1, color: Palette.textMuted },
  callNow: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.accentFg },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: accentA(0.14), alignItems: "center", justifyContent: "center" },
  meta: { flexDirection: "row", justifyContent: "space-between" },
  when: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  len: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  summary: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 19, color: Palette.textSoft },
  more: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted, paddingVertical: 4 },
});
