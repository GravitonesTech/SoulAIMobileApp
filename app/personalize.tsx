/**
 * One personalisation question at a time, opened from the Home "Personalise Soul" card,
 * from Profile, or in context. Saves immediately and returns to where the user came from.
 *
 *   router.push({ pathname: "/personalize", params: { q: "style" } })
 *   q = "experience" | "style" | "support"
 */
import { Illustration, IllustrationName } from "@/components/illustrations";
import { IconButton, PillButton, TopGlow } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles, accentA } from "@/constants/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

export type PersonalizeQuestion = "experience" | "style" | "support";
type Option = { id: number; name: string };
type FeatherName = keyof typeof Feather.glyphMap;

const QUESTIONS: Record<
  PersonalizeQuestion,
  { title: string; subtitle: string; illustration: IllustrationName; multi: boolean; metaKey: string }
> = {
  experience: {
    title: "Have you tried therapy before?",
    subtitle: "So I can meet you where you are.",
    illustration: "journey",
    multi: false,
    metaKey: "experiences",
  },
  style: {
    title: "How should I talk to you?",
    subtitle: "You can change this any time.",
    illustration: "chat",
    multi: false,
    metaKey: "response_styles",
  },
  support: {
    title: "What would you like support with?",
    subtitle: "Pick as many as you like.",
    illustration: "therapist",
    multi: true,
    metaKey: "support_types",
  },
};

/** Friendly icon + one-line description for known option names. Unknown names still render. */
const DETAILS: Record<string, { icon: FeatherName; hint: string }> = {
  // experience
  "getting started": { icon: "sunrise", hint: "This is new for me" },
  "some experience": { icon: "compass", hint: "I've tried it a few times" },
  "significant experience": { icon: "award", hint: "I know what works for me" },
  // tone
  "warm and nurturing": { icon: "heart", hint: "Gentle, caring and patient" },
  professional: { icon: "briefcase", hint: "Clear, structured and calm" },
  "casual and friendly": { icon: "smile", hint: "Like talking to a friend" },
  "direct and straightforward": { icon: "target", hint: "Honest, no sugar-coating" },
  motivational: { icon: "zap", hint: "Encouraging and energising" },
  balanced: { icon: "sliders", hint: "A bit of everything" },
  // support
  stress: { icon: "cloud-drizzle", hint: "" },
  relationship: { icon: "users", hint: "" },
  anxiety: { icon: "wind", hint: "" },
  "work / school": { icon: "book-open", hint: "" },
  loneliness: { icon: "moon", hint: "" },
  other: { icon: "more-horizontal", hint: "" },
};
const detail = (name: string) => DETAILS[name.trim().toLowerCase()] ?? { icon: "circle" as FeatherName, hint: "" };

export default function PersonalizeScreen() {
  const { q: rawQ } = useLocalSearchParams<{ q?: string }>();
  const q: PersonalizeQuestion = rawQ === "style" || rawQ === "support" ? rawQ : "experience";
  const cfg = QUESTIONS[q];

  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  const initial = useMemo<number[]>(() => {
    if (!user) return [];
    if (q === "experience") return user.experience ? [user.experience.id] : [];
    if (q === "style") return (user.response_styles ?? []).map((r: { id: number }) => r.id);
    return (user.support_types ?? []).map((s: { id: number }) => s.id);
  }, [q, user]);

  const [options, setOptions] = useState<Option[] | null>(null);
  const [selected, setSelected] = useState<number[]>(initial);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient.get<any>(ENDPOINTS.users.metadata).then((res) => {
      setOptions(res.success && res.data ? res.data[cfg.metaKey] ?? [] : []);
    });
  }, [cfg.metaKey]);

  const close = () => (router.canGoBack() ? goBack() : router.replace("/today"));

  const save = async (ids: number[]) => {
    if (ids.length === 0) return;
    setSaving(true);
    const body =
      q === "experience"
        ? { experience_id: ids[0] }
        : q === "style"
          ? { response_style_ids: ids }
          : { support_type_ids: ids };
    const res = await apiClient.patch(ENDPOINTS.users.me, body);
    setSaving(false);
    if (res.success && res.data) {
      dispatch(updateUser(res.data));
      haptics.success();
      toast.success("Saved", "Soul will use this to personalise your support.");
      close();
    } else {
      toast.error("Couldn't save", res.message || "Please try again.");
    }
  };

  const onPick = (id: number) => {
    haptics.selection();
    if (cfg.multi) {
      setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    } else {
      setSelected([id]);
      // single choice: save right away after a beat so the selection is visible
      setTimeout(() => save([id]), 220);
    }
  };

  return (
    <View style={styles.root}>
      <TopGlow height={300} />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <IconButton icon="x" accessibilityLabel="Close" onPress={close} />
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button">
            <Text style={styles.skip}>Not now</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.duration(380)} style={styles.hero}>
            <Illustration name={cfg.illustration} size={170} animated />
            <Text style={styles.title}>{cfg.title}</Text>
            <Text style={styles.subtitle}>{cfg.subtitle}</Text>
          </Animated.View>

          {options === null ? null : cfg.multi ? (
            <View style={styles.chipWrap}>
              {options.map((o, i) => {
                const on = selected.includes(o.id);
                const d = detail(o.name);
                return (
                  <Animated.View key={o.id} entering={FadeInDown.delay(60 + i * 40).duration(320)}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      onPress={() => onPick(o.id)}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      <Feather name={on ? "check" : d.icon} size={16} color={on ? Palette.accentInk : Palette.accentFg} />
                      <Text style={[styles.chipText, on && { color: Palette.accentInk }]}>{o.name}</Text>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          ) : (
            <View style={{ gap: Space.sm }}>
              {options.map((o, i) => {
                const on = selected.includes(o.id);
                const d = detail(o.name);
                return (
                  <Animated.View key={o.id} entering={FadeInDown.delay(60 + i * 50).duration(320)}>
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      disabled={saving}
                      onPress={() => onPick(o.id)}
                      style={({ pressed }) => [styles.card, on && styles.cardOn, pressed && { opacity: 0.85 }]}
                    >
                      <View style={[styles.cardIcon, on && styles.cardIconOn]}>
                        <Feather name={d.icon} size={20} color={on ? Palette.accent : Palette.accentFg} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, on && { color: Palette.ink }]}>{o.name}</Text>
                        {!!d.hint && <Text style={[styles.cardHint, on && { color: Palette.inkMuted }]}>{d.hint}</Text>}
                      </View>
                      <View style={[styles.radio, on && styles.radioOn]}>{on && <Feather name="check" size={14} color={Palette.accentFg} />}</View>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {cfg.multi && (
          <View style={styles.footer}>
            <PillButton
              title={selected.length ? `Save ${selected.length} selected` : "Pick at least one"}
              size="lg"
              fullWidth
              loading={saving}
              disabled={selected.length === 0}
              onPress={() => save(selected)}
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.screen,
    paddingTop: Space.sm,
  },
  skip: { ...TextStyles.label, color: Palette.textMuted },
  scroll: { paddingHorizontal: Space.screen, paddingBottom: Space.xxxl },
  hero: { alignItems: "center", marginBottom: Space.xxl },
  title: { ...TextStyles.title, color: Palette.text, textAlign: "center", marginTop: Space.sm },
  subtitle: { ...TextStyles.bodySmall, color: Palette.textMuted, textAlign: "center", marginTop: 6 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentA(0.10),
  },
  cardIconOn: { backgroundColor: Palette.accentInk },
  cardTitle: { ...TextStyles.heading, color: Palette.text },
  cardHint: { ...TextStyles.caption, color: Palette.textMuted, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { backgroundColor: Palette.accentInk, borderColor: Palette.accentInk },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: Space.sm, justifyContent: "center" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  chipOn: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  chipText: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  footer: { paddingHorizontal: Space.screen, paddingTop: Space.sm },
});
