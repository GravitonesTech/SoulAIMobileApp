/**
 * Mood before and after a chat.
 *  - MoodScale: an inline 1-10 row ("How are you feeling right now?"), skippable.
 *  - MoodAfterSheet: asked when leaving a chat; then shows "You came in at 3, now 6".
 */
import { FontFamily, Palette, Radius, isDark } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

function Scale({ value, onPick }: { value?: number; onPick: (n: number) => void }) {
  return (
    <View>
      <View style={styles.scale}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = value === n;
          return (
            <Pressable
              key={n}
              onPress={() => {
                haptics.selection();
                onPick(n);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${n} out of 10`}
              accessibilityState={{ selected: on }}
              style={[styles.num, on && styles.numOn]}
            >
              <Text style={[styles.numText, on && { color: Palette.accentInk }]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.ends}>
        <Text style={styles.endText}>Very low</Text>
        <Text style={styles.endText}>Really good</Text>
      </View>
    </View>
  );
}

export function MoodScale({ onPick, onSkip }: { onPick: (n: number) => void; onSkip: () => void }) {
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={styles.inline}>
      <Text style={styles.q}>How are you feeling right now?</Text>
      <Scale onPick={onPick} />
      <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={8} style={{ alignSelf: "center" }}>
        <Text style={styles.skip}>Skip</Text>
      </Pressable>
    </Animated.View>
  );
}

export function MoodAfterSheet({
  visible,
  before,
  onSubmit,
  onSkip,
  onClose,
}: {
  visible: boolean;
  before?: number;
  onSubmit: (n: number) => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  const [after, setAfter] = useState<number | undefined>();
  const delta = after !== undefined && before !== undefined ? after - before : undefined;

  const message =
    delta === undefined
      ? ""
      : delta > 0
        ? "Talking it through helped. Be proud of taking that time for yourself."
        : delta === 0
          ? "Some days are heavy, and that’s okay. Soul is here whenever you need."
          : "It sounds like things still feel hard. Would talking to a therapist help? You can book one any time.";

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeInDown.duration(240)} style={styles.sheet}>
          {after === undefined ? (
            <>
              <Text style={styles.title}>Before you go, how are you feeling now?</Text>
              <Scale onPick={(n) => { setAfter(n); onSubmit(n); }} />
              <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={8} style={{ alignSelf: "center" }}>
                <Text style={styles.skip}>Skip</Text>
              </Pressable>
            </>
          ) : (
            <Animated.View entering={FadeIn.duration(220)} style={{ gap: 14 }}>
              {before !== undefined ? (
                <View style={styles.compare}>
                  <View style={styles.compareItem}>
                    <Text style={styles.compareNum}>{before}</Text>
                    <Text style={styles.compareLabel}>when you came in</Text>
                  </View>
                  <Text style={styles.arrow}>→</Text>
                  <View style={styles.compareItem}>
                    <Text style={[styles.compareNum, { color: Palette.accentFg }]}>{after}</Text>
                    <Text style={styles.compareLabel}>now</Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.title}>Thanks for sharing.</Text>
              )}
              {!!message && <Text style={styles.msg}>{message}</Text>}
              <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]}>
                <Text style={styles.btnText}>Done</Text>
              </Pressable>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inline: {
    alignSelf: "stretch",
    padding: 16,
    gap: 12,
    marginTop: 18,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  q: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text, textAlign: "center" },
  scale: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  num: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  numOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  numText: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.text },
  ends: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  endText: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle },
  skip: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.textMuted, paddingVertical: 4 },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(10,10,10,0.4)" },
  sheet: {
    padding: 22,
    paddingBottom: 40,
    gap: 16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
  },
  title: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text, textAlign: "center" },
  compare: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 22 },
  compareItem: { alignItems: "center", gap: 2 },
  compareNum: { fontFamily: FontFamily.bold, fontSize: 44, color: Palette.text },
  compareLabel: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  arrow: { fontFamily: FontFamily.medium, fontSize: 28, color: Palette.textSubtle },
  msg: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 21, color: Palette.textSoft, textAlign: "center" },
  btn: { height: 48, borderRadius: Radius.pill, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.accentInk },
});

