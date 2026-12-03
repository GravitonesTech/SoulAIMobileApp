/** "Check on me later": the user picks a time and Soul sends a gentle push then. */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { soulChat } from "@/utils/soulChat";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

function options(now = new Date()) {
  const h = now.getHours();
  const list: { label: string; time?: string; inMinutes?: number }[] = [{ label: "In 1 hour", inMinutes: 60 }];
  if (h < 20) list.push({ label: "Tonight, 9 PM", time: "21:00" });
  list.push({ label: "Tomorrow, 9 AM", time: "09:00" });
  return list;
}

export function CheckInOffer({ sessionId }: { sessionId?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [doneLabel, setDoneLabel] = useState<string | null>(null);

  const pick = async (o: { label: string; time?: string; inMinutes?: number }) => {
    haptics.selection();
    setBusy(o.label);
    const res = await soulChat.scheduleCheckin({ time: o.time, inMinutes: o.inMinutes, sessionId });
    setBusy(null);
    if (res.success && res.data) {
      haptics.success();
      setDoneLabel(res.data.local_label);
    } else {
      toast.error("Couldn’t set the check-in", "Please try again.");
    }
  };

  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.card}>
      <View style={styles.head}>
        <Feather name={doneLabel ? "check-circle" : "bell"} size={16} color={Palette.accentFg} />
        <Text style={styles.title}>{doneLabel ? `Soul will check in at ${doneLabel}` : "Want Soul to check on you later?"}</Text>
      </View>
      {!doneLabel && (
        <View style={styles.row}>
          {options().map((o) => (
            <Pressable
              key={o.label}
              onPress={() => pick(o)}
              disabled={!!busy}
              accessibilityRole="button"
              style={({ pressed }) => [styles.opt, pressed && { opacity: 0.7 }]}
            >
              {busy === o.label ? <ActivityIndicator size="small" color={Palette.accentFg} /> : <Text style={styles.optText}>{o.label}</Text>}
            </Pressable>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginLeft: 36,
    marginBottom: 14,
    padding: 14,
    gap: 10,
    borderRadius: Radius.md,
    backgroundColor: accentA(0.08),
    borderWidth: 1,
    borderColor: accentA(0.3),
  },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opt: {
    minWidth: 92,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  optText: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.text },
});
