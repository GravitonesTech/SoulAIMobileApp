import {
  Card,
  GlowOrb,
  PillButton,
  Screen,
  SectionHeader,
  Sparkle,
  SText,
} from "@/components/soul";
import { BreathRings } from "@/components/soul/CardArt";
import { SoundCover } from "@/components/soul/SoundCover";
import { ENDPOINTS } from "@/constants/endpoints";
import { Gradients, Palette, Radius, accentA, fgA, isDark } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

/** A few of the guided patterns the breathing coach offers (timings in seconds). */
const BREATH_PATTERNS = [
  { name: "Box", timing: "4·4·4·4" },
  { name: "4-7-8", timing: "4·7·8" },
  { name: "Deep", timing: "4·6" },
];

interface SoundCategory {
  id: number | string;
  name: string;
  description?: string;
}

export default function HealScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState<SoundCategory[]>([]);

  useEffect(() => {
    apiClient
      .get<SoundCategory[]>(ENDPOINTS.master.soundCategories, { showToastOnError: false })
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setCategories(res.data.slice(0, 4));
      });
  }, []);

  return (
    <Screen withTabBar>
      <View style={{ gap: 4 }}>
        <SText variant="display">Heal</SText>
        <SText variant="body" color={Palette.textMuted}>
          Small practices that help, in a few minutes.
        </SText>
      </View>

      {/* Breathing hero */}
      <View style={styles.hero}>
        <LinearGradient
          colors={Gradients.accentHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroTop}>
          <SText variant="caption" color={Palette.accentFg}>
            Breathe
          </SText>
          <View style={styles.badge}>
            <SText variant="caption" color={Palette.textSoft}>
              7 guided patterns
            </SText>
          </View>
        </View>
        <View style={styles.orbWrap}>
          <GlowOrb size={200} intensity={0.75} style={{ position: "absolute" }} />
          <BreathRings size={180} color={isDark ? "#F1FAC9" : Palette.accentFg} />
        </View>
        <View style={{ alignItems: "center", gap: 2 }}>
          <SText variant="title">Breathing exercises</SText>
          <SText variant="bodySmall" color={Palette.textMuted}>
            Slow your breath, settle your mind
          </SText>
        </View>
        <View style={styles.patterns}>
          {BREATH_PATTERNS.map((p) => (
            <View key={p.name} style={styles.pattern}>
              <SText variant="micro" color={Palette.textSoft}>
                {p.name}
              </SText>
              <SText variant="micro" color={Palette.accentFg}>
                {p.timing}
              </SText>
            </View>
          ))}
        </View>
        <PillButton
          title="Start breathing"
          variant="light"
          icon="play"
          onPress={() => router.push("/breathing")}
          style={{ alignSelf: "center", marginTop: 16 }}
        />
      </View>

      {/* Sound healing */}
      {categories.length > 0 && (
        <View style={{ gap: 12 }}>
          <SectionHeader
            title="Sound healing"
            actionLabel="See all"
            onAction={() => router.push("/sound-healing-flow")}
          />
          <View style={styles.grid}>
            {categories.map((c, i) => (
              <Pressable
                key={String(c.id)}
                style={styles.gridItem}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/sound-healing-flow/sound-category",
                    params: { title: c.name, id: c.id },
                  } as any)
                }
              >
                <View>
                  <SoundCover id={`cat-${c.id}`} title={c.name} category={c.name} radius={24} />
                  <View style={styles.playDot}>
                    <Feather name="play" size={15} color={Palette.accentInk} />
                  </View>
                </View>
                <SText variant="heading" numberOfLines={1} style={{ marginTop: 10 }}>
                  {c.name}
                </SText>
                {!!c.description && (
                  <SText variant="caption" color={Palette.textMuted} numberOfLines={1}>
                    {c.description}
                  </SText>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Assessment */}
      <Pressable accessibilityRole="button" onPress={() => router.push("/personality-test")}>
        <Card tone="light" style={styles.assessment}>
          <View style={styles.assessmentIcon}>
            <Sparkle size={22} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <SText variant="caption" color={Palette.inkMuted}>
              Know yourself
            </SText>
            <SText variant="heading" color={Palette.ink}>
              Personality assessment
            </SText>
            <SText variant="bodySmall" color={Palette.inkMuted}>
              Helps Soul personalise your support
            </SText>
          </View>
          <Feather name="chevron-right" size={20} color={Palette.inkMuted} />
        </Card>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radius.xl,
    overflow: "hidden",
    padding: 20,
    borderWidth: 1,
    borderColor: accentA(0.14),
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: fgA(0.08),
  },
  orbWrap: {
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridItem: {
    width: "47.9%",
  },
  soundTile: {
    minHeight: 150,
    padding: 14,
    justifyContent: "space-between",
  },
  playDot: {
    position: "absolute",
    right: 10,
    bottom: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 2,
  },
  patterns: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
  },
  pattern: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: fgA(0.06),
    borderWidth: 1,
    borderColor: fgA(0.10),
  },
  assessment: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  assessmentIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: Palette.ink,
    alignItems: "center",
    justifyContent: "center",
  },
});
