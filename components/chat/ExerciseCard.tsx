/**
 * Exercises Soul can start inside the chat:
 *  - grounding: the 5-4-3-2-1 senses exercise, one step at a time
 *  - breathing: one minute of slow breathing (4 s in, 6 s out) with a guide circle
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const GROUNDING = [
  { n: 5, sense: "see", hint: "Look around slowly. Name five things you can see." },
  { n: 4, sense: "feel", hint: "Notice four things you can touch: your clothes, the chair, the floor." },
  { n: 3, sense: "hear", hint: "Listen for three sounds, near or far." },
  { n: 2, sense: "smell", hint: "Find two things you can smell, or two smells you like." },
  { n: 1, sense: "taste", hint: "Notice one thing you can taste right now." },
];

export function ExerciseCard({ kind, onDone }: { kind: "grounding" | "breathing"; onDone?: (text: string) => void }) {
  return kind === "grounding" ? <Grounding onDone={onDone} /> : <Breathing onDone={onDone} />;
}

function Shell({ icon, title, children }: { icon: keyof typeof Feather.glyphMap; title: string; children: React.ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.card}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <Feather name={icon} size={16} color={Palette.accentInk} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
      {children}
    </Animated.View>
  );
}

function Grounding({ onDone }: { onDone?: (text: string) => void }) {
  const [step, setStep] = useState(-1);
  const done = step >= GROUNDING.length;
  const s = GROUNDING[step];

  return (
    <Shell icon="anchor" title="5-4-3-2-1 grounding">
      {step === -1 ? (
        <>
          <Text style={styles.body}>A short exercise to bring you back to the present, one sense at a time.</Text>
          <Btn label="Start" onPress={() => { haptics.light(); setStep(0); }} />
        </>
      ) : done ? (
        <>
          <Text style={styles.big}>Well done.</Text>
          <Text style={styles.body}>Take one more slow breath. Notice how you feel now.</Text>
          {onDone && <Btn label="Tell Soul how I feel" onPress={() => onDone("I finished the grounding exercise.")} />}
        </>
      ) : (
        <>
          <View style={styles.progress}>
            {GROUNDING.map((g, i) => (
              <View key={g.n} style={[styles.dot, i <= step && styles.dotOn]} />
            ))}
          </View>
          <Text style={styles.big}>
            {s.n} thing{s.n > 1 ? "s" : ""} you can {s.sense}
          </Text>
          <Text style={styles.body}>{s.hint}</Text>
          <Btn label={step === GROUNDING.length - 1 ? "Finish" : "Next"} onPress={() => { haptics.selection(); setStep(step + 1); }} />
        </>
      )}
    </Shell>
  );
}

const IN_MS = 4000;
const OUT_MS = 6000;
const TOTAL_S = 60;

function Breathing({ onDone }: { onDone?: (text: string) => void }) {
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const [left, setLeft] = useState(TOTAL_S);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const scale = useSharedValue(0.6);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);

  const circle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const stopAll = () => {
    timers.current.forEach(clearInterval);
    timers.current = [];
    cancelAnimation(scale);
  };
  useEffect(() => stopAll, []);

  const start = () => {
    haptics.light();
    setState("running");
    setLeft(TOTAL_S);
    setPhase("in");
    scale.value = 0.6;
    scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: IN_MS, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.6, { duration: OUT_MS, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
    let t = 0;
    timers.current.push(
      setInterval(() => {
        t += 1;
        const inCycle = (t * 1000) % (IN_MS + OUT_MS);
        setPhase(inCycle < IN_MS ? "in" : "out");
        setLeft(TOTAL_S - t);
        if (t >= TOTAL_S) {
          stopAll();
          scale.value = withTiming(0.6, { duration: 600 });
          haptics.success();
          setState("done");
        }
      }, 1000),
    );
  };

  return (
    <Shell icon="wind" title="One minute of breathing">
      {state === "done" ? (
        <>
          <Text style={styles.big}>Nicely done.</Text>
          <Text style={styles.body}>Notice your shoulders and your breath now.</Text>
          {onDone && <Btn label="Tell Soul how I feel" onPress={() => onDone("I finished the breathing exercise.")} />}
        </>
      ) : (
        <>
          <View style={styles.breathBox}>
            <Animated.View style={[styles.breathCircle, circle]} />
            <Text style={styles.breathLabel}>
              {state === "idle" ? "Ready?" : phase === "in" ? "Breathe in" : "Breathe out"}
            </Text>
          </View>
          {state === "idle" ? (
            <>
              <Text style={styles.body}>Breathe in for 4 seconds as the circle grows, and out for 6 as it shrinks.</Text>
              <Btn label="Start" onPress={start} />
            </>
          ) : (
            <Text style={[styles.body, { textAlign: "center" }]}>{left}s left</Text>
          )}
        </>
      )}
    </Shell>
  );
}

function Btn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]}>
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginLeft: 36,
    marginBottom: 14,
    maxWidth: 320,
    padding: 16,
    gap: 10,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: accentA(0.35),
  },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 30, height: 30, borderRadius: 15, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  big: { fontFamily: FontFamily.semibold, fontSize: 20, color: Palette.text },
  body: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  progress: { flexDirection: "row", gap: 6 },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Palette.surfaceRaised },
  dotOn: { backgroundColor: Palette.accent },
  btn: { alignSelf: "flex-start", paddingHorizontal: 18, height: 40, borderRadius: Radius.pill, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentInk },
  breathBox: { height: 170, alignItems: "center", justifyContent: "center" },
  breathCircle: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: accentA(0.25), borderWidth: 2, borderColor: Palette.accentFg },
  breathLabel: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text },
});
