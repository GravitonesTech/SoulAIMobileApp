/**
 * The only required step after sign-in: a name to greet you by and a date of birth for the
 * 18+ check. Everything else (experience, tone, support needs, personality) is asked later,
 * in context, from the Home "Personalise Soul" card.
 */
import { Illustration } from "@/components/illustrations";
import { PillButton, TopGlow } from "@/components/soul";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles } from "@/constants/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

function ageFrom(d: number, m: number, y: number): number | null {
  const dob = new Date(y, m - 1, d);
  if (dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
  return age;
}

export default function WelcomeScreen() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  const [name, setName] = useState(user?.full_name ?? "");
  const [dd, setDd] = useState("");
  const [mm, setMm] = useState("");
  const [yyyy, setYyyy] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mmRef = useRef<TextInput>(null);
  const yyRef = useRef<TextInput>(null);

  const age = useMemo(() => {
    if (dd.length < 1 || mm.length < 1 || yyyy.length !== 4) return null;
    return ageFrom(Number(dd), Number(mm), Number(yyyy));
  }, [dd, mm, yyyy]);

  const dobComplete = yyyy.length === 4 && dd.length > 0 && mm.length > 0;
  const canContinue = name.trim().length > 0 && dobComplete && !saving;

  const submit = async () => {
    setError(null);
    if (age === null || age > 120) {
      setError("That date doesn't look right — please check it.");
      return;
    }
    if (age < 18) {
      setError("Soul AI is for adults 18 and over. If you need support now, please reach out to someone you trust or a local helpline.");
      haptics.warning?.();
      return;
    }
    setSaving(true);
    const iso = `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    const res = await apiClient.patch(ENDPOINTS.users.me, {
      full_name: name.trim(),
      date_of_birth: iso,
      completed_step: 2, // onboarding is now progressive; the rest is optional
    });
    setSaving(false);
    if (res.success && res.data) {
      dispatch(updateUser(res.data));
      haptics.success();
      if (router.canDismiss()) router.dismissAll();
      router.replace("/today");
    } else {
      setError(res.message || "Couldn't save just now. Please try again.");
    }
  };

  const digits = (v: string) => v.replace(/[^0-9]/g, "");

  return (
    <View style={styles.root}>
      <TopGlow height={340} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
            <Animated.View entering={FadeInDown.duration(420)} style={styles.hero}>
              <Illustration name="welcome" size={220} animated />
              <Text style={styles.title}>Hey, I&apos;m Soul AI</Text>
              <Text style={styles.subtitle}>Two quick things, and you&apos;re in.</Text>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(120).duration(420)} style={styles.form}>
              <Text style={styles.label}>What should I call you?</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your first name"
                placeholderTextColor={Palette.textSubtle}
                style={styles.input}
                autoCapitalize="words"
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="next"
                accessibilityLabel="Your name"
              />

              <Text style={[styles.label, { marginTop: Space.xl }]}>Your date of birth</Text>
              <View style={styles.dobRow}>
                <TextInput
                  value={dd}
                  onChangeText={(v) => {
                    const x = digits(v).slice(0, 2);
                    setDd(x);
                    if (x.length === 2) mmRef.current?.focus();
                  }}
                  placeholder="DD"
                  placeholderTextColor={Palette.textSubtle}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[styles.input, styles.dobBox]}
                  accessibilityLabel="Day of birth"
                />
                <TextInput
                  ref={mmRef}
                  value={mm}
                  onChangeText={(v) => {
                    const x = digits(v).slice(0, 2);
                    setMm(x);
                    if (x.length === 2) yyRef.current?.focus();
                  }}
                  placeholder="MM"
                  placeholderTextColor={Palette.textSubtle}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[styles.input, styles.dobBox]}
                  accessibilityLabel="Month of birth"
                />
                <TextInput
                  ref={yyRef}
                  value={yyyy}
                  onChangeText={(v) => setYyyy(digits(v).slice(0, 4))}
                  placeholder="YYYY"
                  placeholderTextColor={Palette.textSubtle}
                  keyboardType="number-pad"
                  maxLength={4}
                  style={[styles.input, styles.dobBox, { flex: 1.4 }]}
                  accessibilityLabel="Year of birth"
                />
              </View>
              <Text style={styles.hint}>Soul AI is for adults 18+. This stays private.</Text>

              {error && (
                <Animated.View entering={FadeInDown.duration(200)} style={styles.error}>
                  <Text style={styles.errorText}>{error}</Text>
                </Animated.View>
              )}
            </Animated.View>

            <View style={{ flex: 1 }} />
            <PillButton title="Let's begin" size="lg" fullWidth iconRight="arrow-right" loading={saving} disabled={!canContinue} onPress={submit} />
            <Text style={styles.footer}>You can personalise everything else later, whenever you like.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  scroll: { flexGrow: 1, paddingHorizontal: Space.xxl, paddingBottom: Space.xl },
  hero: { alignItems: "center", marginTop: Space.md },
  title: { ...TextStyles.display, color: Palette.text, textAlign: "center", marginTop: Space.sm },
  subtitle: { ...TextStyles.body, color: Palette.textMuted, textAlign: "center", marginTop: 6 },
  form: { marginTop: Space.xxxl },
  label: { ...TextStyles.label, color: Palette.textSoft, marginBottom: Space.sm },
  input: {
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.lg,
    color: Palette.text,
    fontFamily: FontFamily.medium,
    fontSize: 17,
  },
  dobRow: { flexDirection: "row", gap: Space.sm },
  dobBox: { flex: 1, textAlign: "center", paddingHorizontal: 0 },
  hint: { ...TextStyles.caption, color: Palette.textSubtle, marginTop: Space.sm },
  error: {
    marginTop: Space.lg,
    padding: Space.md,
    borderRadius: Radius.sm,
    backgroundColor: Palette.sosBg,
    borderWidth: 1,
    borderColor: Palette.sosBorder,
  },
  errorText: { ...TextStyles.bodySmall, color: Palette.sosText },
  footer: { ...TextStyles.caption, color: Palette.textSubtle, textAlign: "center", marginTop: Space.md },
});
