/**
 * "Share with my therapist": Soul drafts a short first-person summary of this chat; the user
 * edits it, then adds it to an upcoming session (the therapist sees it as the session note)
 * or shares it another way. Nothing is shared without the user tapping.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, isDark } from "@/constants/theme";
import { Appointment } from "@/types/therapist";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { soulChat } from "@/utils/soulChat";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const fmtSession = (a: Appointment) => {
  const d = new Date(`${a.appointment_date}T00:00:00`);
  const day = isNaN(d.getTime()) ? a.appointment_date : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  return `${a.therapist_name} · ${day}, ${a.time_slot.split("-")[0].trim()}`;
};

export function ShareSummarySheet({ visible, sessionId, onClose }: { visible: boolean; sessionId?: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [sending, setSending] = useState<number | null>(null);

  useEffect(() => {
    if (!visible || !sessionId) return;
    setLoading(true);
    setError(null);
    setText("");
    Promise.all([
      soulChat.summary(sessionId),
      apiClient.get<{ upcoming: Appointment[] }>(ENDPOINTS.users.myAppointments, { showToastOnError: false }),
    ]).then(([sum, appts]) => {
      if (sum.success && sum.data?.summary) setText(sum.data.summary);
      else setError("Soul couldn’t write a summary yet. Chat a little more, then try again.");
      setUpcoming(
        (appts.data?.upcoming ?? []).filter((a) => ["PENDING", "CONFIRMED"].includes(String(a.appointment_status).toUpperCase())).slice(0, 2),
      );
      setLoading(false);
    });
  }, [visible, sessionId]);

  const addTo = async (a: Appointment) => {
    if (!text.trim()) return;
    setSending(a.id);
    const res = await soulChat.addToSession(a.id, text.trim());
    setSending(null);
    if (res.success) {
      haptics.success();
      toast.success("Shared with your therapist", `${a.therapist_name} will see it before your session.`);
      onClose();
    } else {
      toast.error("Couldn’t share", res.message || "Please try again.");
    }
  };

  const shareElsewhere = async () => {
    if (!text.trim()) return;
    try {
      await Share.share({ message: text.trim() });
    } catch {}
  };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          <View style={styles.head}>
            <Text style={styles.title}>Share with my therapist</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <Feather name="x" size={22} color={Palette.textMuted} />
            </Pressable>
          </View>
          <Text style={styles.sub}>Soul drafted this from your chat. Edit anything you like; nothing is shared until you choose.</Text>

          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={Palette.accentFg} />
              <Text style={styles.sub}>Writing your summary…</Text>
            </View>
          ) : error ? (
            <Text style={[styles.sub, { color: Palette.textSoft }]}>{error}</Text>
          ) : (
            <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                style={styles.input}
                placeholderTextColor={Palette.textSubtle}
                accessibilityLabel="Summary to share"
              />
            </ScrollView>
          )}

          {!loading && !error && (
            <View style={{ gap: 10 }}>
              {upcoming.map((a) => (
                <Pressable key={a.id} onPress={() => addTo(a)} disabled={!!sending} accessibilityRole="button" style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]}>
                  {sending === a.id ? (
                    <ActivityIndicator color={Palette.accentInk} />
                  ) : (
                    <>
                      <Feather name="calendar" size={16} color={Palette.accentInk} />
                      <Text style={styles.primaryText} numberOfLines={1}>Add to my session · {fmtSession(a)}</Text>
                    </>
                  )}
                </Pressable>
              ))}
              {upcoming.length === 0 && <Text style={styles.sub}>No upcoming session yet; you can share it another way or keep it for your first booking.</Text>}
              <Pressable onPress={shareElsewhere} accessibilityRole="button" style={({ pressed }) => [styles.ghost, pressed && { opacity: 0.85 }]}>
                <Feather name="share" size={16} color={Palette.text} />
                <Text style={styles.ghostText}>Share another way</Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(10,10,10,0.4)" },
  sheet: {
    padding: 20,
    paddingBottom: 36,
    gap: 14,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
  },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text },
  sub: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  loading: { alignItems: "center", gap: 10, paddingVertical: 24 },
  input: {
    minHeight: 140,
    padding: 14,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Palette.text,
    textAlignVertical: "top",
  },
  primary: { height: 48, paddingHorizontal: 16, borderRadius: Radius.pill, backgroundColor: Palette.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryText: { flexShrink: 1, fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentInk },
  ghost: { height: 48, borderRadius: Radius.pill, borderWidth: 1, borderColor: Palette.borderStrong, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  ghostText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
});
