/**
 * Small actions under one of Soul's replies: helpful / not helpful, save, read aloud.
 * Feedback needs the reply's turn index in the session; without it those buttons are hidden.
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { soulChat } from "@/utils/soulChat";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

const DOWN_REASONS = ["Not helpful", "Didn’t get me", "Too long"];

// One reply speaks at a time across the whole chat.
let speakingOwner: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function speechLanguage(text: string) {
  if (/[ऀ-ॿ]/.test(text)) return "hi-IN"; // Devanagari
  if (/[஀-௿]/.test(text)) return "ta-IN";
  if (/[ঀ-৿]/.test(text)) return "bn-IN";
  return "en-IN";
}

export function MessageActions({
  id,
  text,
  sessionId,
  turnIndex,
  initialRating,
}: {
  id: string;
  text: string;
  sessionId?: string;
  turnIndex?: number;
  initialRating?: "up" | "down" | null;
}) {
  const [rating, setRating] = useState<"up" | "down" | null>(initialRating ?? null);
  const [reasonSent, setReasonSent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const canRate = !!sessionId && typeof turnIndex === "number";

  useEffect(() => {
    const l = () => setSpeaking(speakingOwner === id);
    listeners.add(l);
    return () => {
      listeners.delete(l);
      if (speakingOwner === id) {
        Speech.stop();
        speakingOwner = null;
      }
    };
  }, [id]);

  const rate = (r: "up" | "down") => {
    if (!canRate || rating === r) return;
    haptics.selection();
    setRating(r);
    setReasonSent(false);
    soulChat.feedback(sessionId!, turnIndex!, r);
    if (r === "up") toast.success("Glad it helped", "Thanks for letting Soul know.");
  };

  const sendReason = (reason: string) => {
    haptics.selection();
    setReasonSent(true);
    soulChat.feedback(sessionId!, turnIndex!, "down", reason);
    toast.info("Thanks for telling us", "We’ll use this to make Soul better.");
  };

  const save = async () => {
    if (saved) return;
    haptics.light();
    setSaved(true);
    const res = await soulChat.saveNote(text, sessionId);
    if (res.success) toast.success("Saved to My notes", "Find it any time in Profile → My notes.");
    else {
      setSaved(false);
      toast.error("Couldn’t save", "Please try again.");
    }
  };

  const toggleSpeak = () => {
    haptics.selection();
    if (speakingOwner === id) {
      Speech.stop();
      speakingOwner = null;
      notify();
      return;
    }
    Speech.stop();
    speakingOwner = id;
    notify();
    const done = () => {
      if (speakingOwner === id) {
        speakingOwner = null;
        notify();
      }
    };
    Speech.speak(text.replace(/\*\*/g, ""), {
      language: speechLanguage(text),
      rate: 0.95,
      onDone: done,
      onStopped: done,
      onError: done,
    });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {canRate && (
          <>
            <Action icon="thumbs-up" label="Helpful" active={rating === "up"} onPress={() => rate("up")} />
            <Action icon="thumbs-down" label="Not helpful" active={rating === "down"} onPress={() => rate("down")} />
          </>
        )}
        <Action icon="bookmark" label={saved ? "Saved" : "Save"} active={saved} onPress={save} />
        <Action icon={speaking ? "square" : "volume-2"} label={speaking ? "Stop reading" : "Read aloud"} active={speaking} onPress={toggleSpeak} />
      </View>
      {rating === "down" && !reasonSent && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.reasons}>
          {DOWN_REASONS.map((r) => (
            <Pressable key={r} onPress={() => sendReason(r)} accessibilityRole="button" style={({ pressed }) => [styles.reason, pressed && { opacity: 0.7 }]}>
              <Text style={styles.reasonText}>{r}</Text>
            </Pressable>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

function Action({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      hitSlop={6}
      style={({ pressed }) => [styles.action, active && styles.actionActive, pressed && { opacity: 0.7 }]}
    >
      <Feather name={icon} size={14} color={active ? Palette.accentFg : Palette.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 6, gap: 6 },
  row: { flexDirection: "row", gap: 4 },
  action: {
    width: 32,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  actionActive: { backgroundColor: accentA(0.12) },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  reason: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  reasonText: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textSoft },
});
