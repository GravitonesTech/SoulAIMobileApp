/**
 * One gentle "get to know you" question: tap an option (or type), skip any time.
 * Modes: ask (new), confirm (Soul picked it up in chat: "Still right?"), refresh (it's been a while).
 * Also used in edit mode on the About you screen (no skip, no confirm).
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { FactValue, ProfileItem, QuestionCardData, profileFacts, showValue } from "@/utils/profileFacts";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";

type Props = {
  item: QuestionCardData | ProfileItem;
  /** "card" on Today (skippable, confirm mode); "edit" on About you. */
  variant?: "card" | "edit";
  onDone: (saved: ProfileItem | null) => void;
};

export function QuestionCard({ item, variant = "card", onDone }: Props) {
  const mode = (item as QuestionCardData).mode ?? "ask";
  const [editing, setEditing] = useState(variant === "edit" || mode === "ask");
  const [multi, setMulti] = useState<string[]>(Array.isArray(item.value) ? item.value : []);
  const [text, setText] = useState(typeof item.value === "string" && item.type === "text" ? item.value : "");
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);

  const finish = (saved: ProfileItem | null) => {
    if (variant === "card" && saved) {
      setThanks(true);
      setTimeout(() => onDone(saved), 1100);
    } else onDone(saved);
  };

  const save = async (value: FactValue) => {
    haptics.selection();
    setBusy(true);
    const res = await profileFacts.answer(item.key, value);
    setBusy(false);
    finish(res.success ? (res.data as ProfileItem) : null);
  };
  const skip = async () => {
    haptics.selection();
    await profileFacts.skip(item.key);
    onDone(null);
  };
  const confirm = async () => {
    haptics.selection();
    await profileFacts.confirm(item.key);
    finish({ ...item, confirmed: true } as ProfileItem);
  };

  if (thanks) {
    return (
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={[styles.card, styles.thanks]}>
        <Feather name="check-circle" size={18} color={Palette.accentFg} />
        <Text style={styles.thanksText}>Got it, thanks 🙂 Soul will keep that in mind.</Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOut.duration(180)} style={[styles.card, variant === "edit" && styles.editCard]}>
      {variant === "card" && (
        <View style={styles.top}>
          <View style={styles.eyebrow}>
            <Feather name="smile" size={13} color={Palette.accentFg} />
            <Text style={styles.eyebrowText}>Getting to know you</Text>
          </View>
          <Pressable onPress={skip} hitSlop={10} accessibilityRole="button" accessibilityLabel="Skip this question">
            <Feather name="x" size={18} color={Palette.textMuted} />
          </Pressable>
        </View>
      )}

      {!editing ? (
        <>
          <Text style={styles.q}>{(item as QuestionCardData).prompt ?? `${item.label}: ${showValue(item.value)}`}</Text>
          <Text style={styles.why}>{mode === "confirm" ? "Soul picked this up in a chat." : "Just checking it's still right."}</Text>
          <View style={styles.row}>
            <Pressable onPress={confirm} style={[styles.btn, styles.btnFill]} accessibilityRole="button">
              <Text style={styles.btnFillText}>Yes, that’s right</Text>
            </Pressable>
            <Pressable onPress={() => setEditing(true)} style={[styles.btn, styles.btnGhost]} accessibilityRole="button">
              <Text style={styles.btnGhostText}>Change</Text>
            </Pressable>
          </View>
          {mode === "confirm" && (
            <Pressable onPress={skip} style={{ alignSelf: "center" }} accessibilityRole="button">
              <Text style={styles.link}>Not right, remove it</Text>
            </Pressable>
          )}
        </>
      ) : (
        <>
          <Text style={styles.q}>{item.question}</Text>
          {variant === "card" && <Text style={styles.why}>{item.why}</Text>}

          {item.type === "text" ? (
            <View style={styles.textRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Type here"
                placeholderTextColor={Palette.textSubtle}
                style={styles.input}
                maxLength={120}
                returnKeyType="done"
                onSubmitEditing={() => text.trim() && save(text.trim())}
              />
              <Pressable
                onPress={() => text.trim() && save(text.trim())}
                disabled={!text.trim() || busy}
                style={[styles.send, (!text.trim() || busy) && { opacity: 0.4 }]}
                accessibilityRole="button"
                accessibilityLabel="Save"
              >
                {busy ? <ActivityIndicator color={Palette.accentInk} /> : <Feather name="check" size={18} color={Palette.accentInk} />}
              </Pressable>
            </View>
          ) : (
            <View style={styles.options}>
              {item.options.map((o) => {
                const on = item.type === "multi" ? multi.includes(o) : item.value === o;
                return (
                  <Pressable
                    key={o}
                    disabled={busy}
                    onPress={() =>
                      item.type === "multi"
                        ? (haptics.selection(), setMulti((m) => (m.includes(o) ? m.filter((x) => x !== o) : [...m, o])))
                        : save(o)
                    }
                    accessibilityRole={item.type === "multi" ? "checkbox" : "button"}
                    accessibilityState={{ selected: on }}
                    style={({ pressed }) => [styles.opt, on && styles.optOn, pressed && { opacity: 0.8 }]}
                  >
                    <Text style={[styles.optText, on && { color: Palette.accentInk }]}>{o}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {item.type === "multi" && (
            <Pressable
              onPress={() => multi.length && save(multi)}
              disabled={!multi.length || busy}
              style={[styles.btn, styles.btnFill, (!multi.length || busy) && { opacity: 0.45 }]}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator color={Palette.accentInk} /> : <Text style={styles.btnFillText}>Done</Text>}
            </Pressable>
          )}

          {variant === "card" && (
            <Pressable onPress={skip} style={{ alignSelf: "center" }} accessibilityRole="button">
              <Text style={styles.link}>Not now</Text>
            </Pressable>
          )}
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.3),
  },
  editCard: { borderColor: Palette.border },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { flexDirection: "row", alignItems: "center", gap: 6 },
  eyebrowText: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.accentFg },
  q: { fontFamily: FontFamily.semibold, fontSize: 17, lineHeight: 23, color: Palette.text },
  why: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted, marginTop: -6 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opt: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  optOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  optText: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.text },
  textRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: {
    flex: 1,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
    fontFamily: FontFamily.regular,
    fontSize: 15,
    color: Palette.text,
  },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, height: 44, borderRadius: Radius.pill, alignItems: "center", justifyContent: "center" },
  btnFill: { backgroundColor: Palette.accent },
  btnFillText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentInk },
  btnGhost: { borderWidth: 1, borderColor: Palette.borderStrong },
  btnGhostText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  link: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted, paddingVertical: 2 },
  thanks: { flexDirection: "row", alignItems: "center", gap: 10 },
  thanksText: { flex: 1, fontFamily: FontFamily.medium, fontSize: 14, color: Palette.text },
});
