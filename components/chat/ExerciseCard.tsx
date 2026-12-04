/**
 * Exercises Soul can start inside the chat:
 *  - grounding: the 5-4-3-2-1 senses exercise, one step at a time
 *  - breathing: a guided minute (in 4, hold 2, out 6, four rounds) talked through like a person would
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import * as Speech from "expo-speech";
import { setAudioModeAsync } from "expo-audio";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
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

/**
 * Guided breathing, the way a person would talk you through it: a few settling lines, then four
 * slow rounds of in 4 / hold 2 / out 6 with the count, short encouragement between rounds, an
 * optional soft voice, and a check-in at the end that goes back to Soul.
 */
type Step = { phase: "settle" | "in" | "hold" | "out"; secs: number; line: string; say?: string };

const ROUND_LINES = ["", "That's it.", "Nice and slow.", "Last one. Take your time."];

function buildScript(): Step[] {
  const steps: Step[] = [
    { phase: "settle", secs: 4, line: "Close your eyes if you like. I’ll guide you with my voice.", say: "Close your eyes if you like. I'll guide you." },
    { phase: "settle", secs: 4, line: "Let your shoulders drop. Unclench your jaw.", say: "Let your shoulders drop." },
  ];
  for (let r = 0; r < 4; r++) {
    const lead = ROUND_LINES[r];
    steps.push({ phase: "in", secs: 4, line: `${lead ? lead + " " : ""}Breathe in through your nose…`, say: lead ? `${lead} Breathe in` : "Breathe in" });
    steps.push({ phase: "hold", secs: 2, line: "Hold it gently…", say: "Hold" });
    steps.push({ phase: "out", secs: 6, line: "And out, slowly, through your mouth…", say: "And out, slowly" });
  }
  return steps;
}

function Breathing({ onDone }: { onDone?: (text: string) => void }) {
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const [stepIdx, setStepIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [voice, setVoice] = useState(true);
  const voiceRef = useRef(true);
  const script = useRef(buildScript()).current;
  const scale = useSharedValue(0.55);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const circle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const voiceId = useRef<string | undefined>(undefined);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    cancelAnimation(scale);
    Speech.stop();
    deactivateKeepAwake("breathing");
  };
  useEffect(() => stop, []);
  useEffect(() => {
    voiceRef.current = voice;
    if (!voice) Speech.stop();
  }, [voice]);

  const say = (text: string, rate = 0.8) => {
    if (!voiceRef.current) return;
    Speech.speak(text, { language: "en-IN", rate, pitch: 0.95, voice: voiceId.current });
  };

  const enter = (i: number) => {
    const st = script[i];
    setStepIdx(i);
    setCount(1);
    if (st.phase === "in") scale.value = withTiming(1, { duration: st.secs * 1000, easing: Easing.inOut(Easing.quad) });
    if (st.phase === "out") scale.value = withTiming(0.55, { duration: st.secs * 1000, easing: Easing.inOut(Easing.quad) });
    // Feel the rhythm with eyes closed: a different buzz for in, hold and out.
    if (st.phase === "in") haptics.medium();
    if (st.phase === "hold") haptics.selection();
    if (st.phase === "out") haptics.light();
    if (st.say) {
      Speech.stop();
      say(st.say, 0.82);
    }
  };

  // Soft spoken count between cues ("two… three… four"), like a person counting with you.
  const WORDS = ["", "one", "two", "three", "four", "five", "six"];
  const tick = (i: number, sec: number) => {
    const st = script[i];
    if (st.phase !== "settle") say(WORDS[sec] ?? "", 0.75);
  };

  const start = async () => {
    haptics.selection();
    // Play the voice even on silent mode, and keep the screen awake for the minute.
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    activateKeepAwakeAsync("breathing").catch(() => {});
    if (!voiceId.current) {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const en = voices.filter((v) => v.language?.toLowerCase().startsWith("en"));
        const best =
          en.find((v) => /en-in/i.test(v.language) && String(v.quality).toLowerCase().includes("enhanced")) ||
          en.find((v) => String(v.quality).toLowerCase().includes("enhanced")) ||
          en.find((v) => /en-in/i.test(v.language));
        voiceId.current = best?.identifier;
      } catch {}
    }
    setState("running");
    scale.value = 0.55;
    let i = 0;
    let sec = 1;
    enter(0);
    timer.current = setInterval(() => {
      sec += 1;
      if (sec > script[i].secs) {
        i += 1;
        sec = 1;
        if (i >= script.length) {
          stop();
          haptics.success();
          say("Well done. Gently open your eyes, and notice how you feel.", 0.82);
          setState("done");
          return;
        }
        enter(i);
      } else {
        setCount(sec);
        tick(i, sec);
      }
    }, 1000);
  };

  const finish = (feeling: string) => {
    haptics.selection();
    onDone?.(`I did the breathing with you. I feel ${feeling}.`);
  };

  const st = script[stepIdx];
  const round = Math.min(4, Math.floor(Math.max(0, stepIdx - 2) / 3) + 1);

  return (
    <Shell icon="wind" title="Breathe with me">
      {state === "done" ? (
        <>
          <Text style={styles.big}>Well done 🙂</Text>
          <Text style={styles.body}>Notice your breath and your shoulders now. How do you feel?</Text>
          {onDone && (
            <View style={styles.feelRow}>
              {["calmer", "about the same", "still anxious"].map((f) => (
                <Pressable key={f} onPress={() => finish(f)} style={({ pressed }) => [styles.feel, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                  <Text style={styles.feelText}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : state === "idle" ? (
        <>
          <Text style={styles.body}>
            About a minute. You can close your eyes: I’ll count with you out loud (in 4, hold 2, out 6, four times), and your phone gently buzzes at each change.
          </Text>
          <View style={styles.startRow}>
            <Btn label="Start" onPress={start} />
            <VoiceToggle on={voice} onToggle={() => setVoice((v) => !v)} />
          </View>
        </>
      ) : (
        <>
          <View style={styles.breathBox}>
            <Animated.View style={[styles.breathCircle, circle]} />
            {st.phase === "settle" ? (
              <Feather name="feather" size={26} color={Palette.accentFg} />
            ) : (
              <Text style={styles.breathCount}>{count}</Text>
            )}
          </View>
          <Animated.Text key={stepIdx} entering={FadeIn.duration(400)} style={styles.guide}>
            {st.line}
          </Animated.Text>
          <View style={styles.runFoot}>
            <Text style={styles.small}>{st.phase === "settle" ? "Settling in" : `Breath ${round} of 4`}</Text>
            <VoiceToggle on={voice} onToggle={() => setVoice((v) => !v)} />
          </View>
        </>
      )}
    </Shell>
  );
}

function VoiceToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Pressable onPress={onToggle} hitSlop={8} accessibilityRole="button" accessibilityLabel={on ? "Turn voice guide off" : "Turn voice guide on"} style={styles.voice}>
      <Feather name={on ? "volume-2" : "volume-x"} size={16} color={Palette.textMuted} />
      <Text style={styles.small}>{on ? "Voice on" : "Voice off"}</Text>
    </Pressable>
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
  breathCount: { fontFamily: FontFamily.bold, fontSize: 34, color: Palette.text },
  guide: { fontFamily: FontFamily.medium, fontSize: 15, lineHeight: 21, color: Palette.text, textAlign: "center", minHeight: 42 },
  runFoot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  startRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  small: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  voice: { flexDirection: "row", alignItems: "center", gap: 6 },
  feelRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  feel: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.pill, borderWidth: 1, borderColor: Palette.accent },
  feelText: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.accentFg },
  breathLabel: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text },
});
