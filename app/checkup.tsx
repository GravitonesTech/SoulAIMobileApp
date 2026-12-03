/**
 * Fortnightly wellbeing check-up (opt-in): PHQ-9 (mood) + GAD-7 (anxiety), 16 quick taps.
 * Shows a gentle result and how it compares with last time. Never a diagnosis.
 * If the self-harm question is answered above "Not at all", support (helplines, Soul, a
 * therapist) is shown right away.
 */
import { IconButton, PillButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type Row = { id: number; phq9: number; gad7: number; mood_band: string; anxiety_band: string; created_at: string };
type Info = {
  opt_in: boolean;
  due: boolean;
  every_days: number;
  questions: { stem: string; options: string[]; phq9: string[]; gad7: string[] };
  history: Row[];
};
type Result = Row & { support_now: boolean; suggest_therapist: boolean; message: string; previous: Row | null };

const base = "/users/wellness/checkups";
const quiet = { showToastOnError: false };
const HELPLINES = [
  { name: "Vandrevala Foundation", number: "+919999666555", label: "+91 9999 666 555 · 24/7" },
  { name: "AASRA", number: "+912227546669", label: "+91-22-27546669 · 24/7" },
  { name: "iCALL (TISS)", number: "9152987821", label: "9152987821 · Mon–Sat, 8am–9pm" },
];

const day = (s: string) => new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function CheckupScreen() {
  const [info, setInfo] = useState<Info | null>(null);
  const [step, setStep] = useState<"intro" | "questions" | "saving" | "result">("intro");
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    apiClient.get<Info>(base, quiet).then((res) => res.success && res.data && setInfo(res.data));
  }, []);

  const questions = useMemo(() => (info ? [...info.questions.phq9, ...info.questions.gad7] : []), [info]);
  const i = answers.length;

  const pick = async (v: number) => {
    haptics.selection();
    const next = [...answers, v];
    setAnswers(next);
    if (next.length === questions.length) {
      setStep("saving");
      const res = await apiClient.post<Result>(base, { phq9: next.slice(0, 9), gad7: next.slice(9) }, quiet);
      if (res.success && res.data) {
        setResult(res.data);
        setStep("result");
      } else {
        toast.error("Couldn’t save", "Please try again.");
        setStep("questions");
        setAnswers(next.slice(0, -1));
      }
    }
  };

  const toggleOptIn = async (on: boolean) => {
    setInfo((x) => (x ? { ...x, opt_in: on } : x));
    await apiClient.put(`${base}/settings`, { opt_in: on }, quiet);
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <IconButton icon={step === "questions" && i > 0 ? "arrow-left" : "x"} accessibilityLabel="Back" onPress={() => (step === "questions" && i > 0 ? setAnswers(answers.slice(0, -1)) : goBack("/profile"))} />
          <SText variant="heading">Check-up</SText>
          <View style={{ width: 44 }} />
        </View>

        {!info ? (
          <ActivityIndicator color={Palette.accentFg} style={{ marginTop: 60 }} />
        ) : step === "intro" ? (
          <ScrollView contentContainerStyle={styles.scroll}>
            <Text style={styles.title}>A 2-minute check-in with yourself</Text>
            <Text style={styles.body}>
              16 quick questions about the last two weeks. It’s a standard check used by doctors worldwide, so you and Soul can see how
              you’re really doing over time. It’s not a diagnosis.
            </Text>
            <PillButton title="Start" size="lg" fullWidth iconRight="arrow-right" onPress={() => setStep("questions")} />

            <View style={styles.optCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.optTitle}>Remind me every 2 weeks</Text>
                <Text style={styles.optSub}>A gentle card on your Today screen when it’s time.</Text>
              </View>
              <Switch value={info.opt_in} onValueChange={toggleOptIn} trackColor={{ true: Palette.accent, false: Palette.surfaceRaised }} thumbColor="#fff" />
            </View>

            {info.history.length > 0 && <History rows={info.history} />}
            <Text style={styles.privacy}>
              <Feather name="lock" size={12} color={Palette.textSubtle} /> Private to you. Shared with a therapist only if you choose to.
            </Text>
          </ScrollView>
        ) : step === "questions" ? (
          <View style={styles.qWrap}>
            <View style={styles.progress}>
              <View style={[styles.progressFill, { width: `${(i / questions.length) * 100}%` }]} />
            </View>
            <Text style={styles.stem}>{info.questions.stem}</Text>
            <Animated.Text key={i} entering={FadeInRight.duration(220)} style={styles.question}>
              {questions[i]}
            </Animated.Text>
            <View style={{ gap: 10 }}>
              {info.questions.options.map((o, v) => (
                <Pressable key={o} onPress={() => pick(v)} style={({ pressed }) => [styles.option, pressed && { backgroundColor: accentA(0.15) }]} accessibilityRole="button">
                  <Text style={styles.optionText}>{o}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.count}>
              {i + 1} of {questions.length}
            </Text>
          </View>
        ) : step === "saving" ? (
          <ActivityIndicator color={Palette.accentFg} style={{ marginTop: 60 }} />
        ) : result ? (
          <ScrollView contentContainerStyle={styles.scroll}>
            {result.support_now && (
              <Animated.View entering={FadeIn.duration(250)} style={styles.support}>
                <Text style={styles.supportTitle}>You don’t have to carry this alone</Text>
                <Text style={styles.supportBody}>{result.message}</Text>
                {HELPLINES.map((h) => (
                  <Pressable key={h.number} onPress={() => Linking.openURL(`tel:${h.number}`)} style={styles.line} accessibilityRole="button" accessibilityLabel={`Call ${h.name}`}>
                    <Feather name="phone" size={16} color={Palette.ink} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lineName}>{h.name}</Text>
                      <Text style={styles.lineNum}>{h.label}</Text>
                    </View>
                  </Pressable>
                ))}
                <Text style={styles.supportBody}>In immediate danger, call 112.</Text>
              </Animated.View>
            )}

            <View style={styles.scores}>
              <Score label="Mood" band={result.mood_band} />
              <Score label="Anxiety" band={result.anxiety_band} />
            </View>
            {!result.support_now && <Text style={styles.body}>{result.message}</Text>}

            <PillButton title="Talk to Soul" size="lg" fullWidth iconRight="message-circle" onPress={() => router.replace("/(tabs)/talk" as any)} />
            {(result.suggest_therapist || result.support_now) && (
              <PillButton title="Find a therapist" variant="light" size="lg" fullWidth onPress={() => router.replace("/(tabs)/human-therapists" as any)} />
            )}
            <History rows={info.history.length ? [result, ...info.history] : [result]} />
          </ScrollView>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

function Score({ label, band }: { label: string; band: string }) {
  return (
    <View style={styles.score}>
      <Text style={styles.scoreLabel}>{label}</Text>
      <Text style={styles.scoreBand}>{cap(band)}</Text>
    </View>
  );
}

function History({ rows }: { rows: Row[] }) {
  const recent = rows.slice(0, 6).reverse();
  return (
    <View style={styles.history}>
      <Text style={styles.historyTitle}>Over time</Text>
      <View style={styles.bars}>
        {recent.map((r) => (
          <View key={r.id} style={styles.barCol}>
            <View style={styles.barTrack}>
              <View style={[styles.bar, { height: `${Math.max(6, (r.phq9 / 27) * 100)}%` }]} />
              <View style={[styles.bar, styles.barAnx, { height: `${Math.max(6, (r.gad7 / 21) * 100)}%` }]} />
            </View>
            <Text style={styles.barDate}>{day(r.created_at)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={[styles.dot, { backgroundColor: Palette.accent }]} />
        <Text style={styles.legendText}>Low mood</Text>
        <View style={[styles.dot, { backgroundColor: Palette.textMuted }]} />
        <Text style={styles.legendText}>Anxiety</Text>
        <Text style={[styles.legendText, { marginLeft: "auto" }]}>Lower is lighter</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  scroll: { padding: Space.screen, gap: Space.lg, paddingBottom: 60 },
  title: { fontFamily: FontFamily.bold, fontSize: 26, lineHeight: 32, color: Palette.text },
  body: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22, color: Palette.textSoft },
  optCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  optTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  optSub: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  privacy: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle, textAlign: "center" },
  qWrap: { flex: 1, padding: Space.screen, gap: 18 },
  progress: { height: 6, borderRadius: 3, backgroundColor: Palette.surfaceRaised, overflow: "hidden" },
  progressFill: { height: 6, backgroundColor: Palette.accent },
  stem: { fontFamily: FontFamily.medium, fontSize: 14, color: Palette.textMuted, marginTop: 8 },
  question: { fontFamily: FontFamily.semibold, fontSize: 22, lineHeight: 30, color: Palette.text, minHeight: 92 },
  option: { padding: 16, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  optionText: { fontFamily: FontFamily.medium, fontSize: 16, color: Palette.text },
  count: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textSubtle, textAlign: "center", marginTop: "auto" },
  support: { padding: 16, gap: 10, borderRadius: Radius.md, backgroundColor: Palette.sosBg, borderWidth: 1, borderColor: Palette.sosBorder },
  supportTitle: { fontFamily: FontFamily.bold, fontSize: 18, color: Palette.text },
  supportBody: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Palette.textSoft },
  line: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: Palette.accent },
  lineName: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.ink },
  lineNum: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.ink },
  scores: { flexDirection: "row", gap: 12 },
  score: { flex: 1, padding: 16, gap: 4, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  scoreLabel: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted },
  scoreBand: { fontFamily: FontFamily.bold, fontSize: 20, color: Palette.text },
  history: { padding: 16, gap: 12, borderRadius: Radius.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  historyTitle: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  bars: { flexDirection: "row", justifyContent: "space-around", alignItems: "flex-end", height: 120 },
  barCol: { alignItems: "center", gap: 6, flex: 1 },
  barTrack: { flexDirection: "row", alignItems: "flex-end", gap: 4, height: 96 },
  bar: { width: 10, borderRadius: 5, backgroundColor: Palette.accent },
  barAnx: { backgroundColor: Palette.textMuted },
  barDate: { fontFamily: FontFamily.regular, fontSize: 11, color: Palette.textSubtle },
  legend: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted, marginRight: 8 },
});
