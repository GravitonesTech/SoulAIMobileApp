/**
 * Generated cover art for sounds and sound categories.
 *
 * Picks a motif from the sound's name / subcategory / category (rain, ocean, forest, bowls,
 * noise, night, lo-fi, waves…) and a colourway from a stable hash of its id, so every track
 * gets distinctive, on-brand artwork even when no image has been uploaded.
 * If a real `image` URL is provided it is shown instead.
 */
import { Palette } from "@/constants/theme";
import React, { useId } from "react";
import { Image, StyleProp, View, ViewStyle } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

type Motif = "rain" | "storm" | "ocean" | "forest" | "bowls" | "ambient" | "noise" | "night" | "vinyl" | "waves" | "spark";

const MOTIF_KEYWORDS: [Motif, RegExp][] = [
  ["storm", /thunder|storm|lightning/i],
  ["rain", /rain|drizzle|drop/i],
  ["ocean", /ocean|sea|wave(?!s? ?\b(alpha|theta|beta|delta))|beach|shore|river|water/i],
  ["forest", /forest|tree|pine|bird|wind|nature|leaf|garden/i],
  ["bowls", /bowl|singing|crystal|tibet|chime|bell|meditation/i],
  ["noise", /noise|white|brown|pink|fan/i],
  ["night", /sleep|night|lullab|dream|moon|star|piano/i],
  ["vinyl", /lo-?fi|study|vinyl|jazz|focus/i],
  ["waves", /binaural|alpha|theta|beta|delta|frequency|hz/i],
  ["ambient", /ambient|calm|float|deep|drone|space/i],
];

function pickMotif(...texts: (string | null | undefined)[]): Motif {
  for (const t of texts) {
    if (!t) continue;
    for (const [motif, re] of MOTIF_KEYWORDS) if (re.test(t)) return motif;
  }
  return "spark";
}

type Way = { bg: [string, string]; ink: string; soft: string; glow: string };
const WAYS: Way[] = [
  { bg: ["#2B3A05", "#0B0F00"], ink: Palette.accent, soft: "rgba(219,239,144,0.35)", glow: "#8FB02E" }, // lime on deep
  { bg: ["#DBEF90", "#8FB02E"], ink: Palette.accentInk, soft: "rgba(14,19,0,0.28)", glow: "#F1FAC9" },  // ink on lime
  { bg: ["#F5F5F8", "#C9C9CF"], ink: "#1A1A1D", soft: "rgba(10,10,10,0.18)", glow: "#FFFFFF" },        // ink on mist
  { bg: ["#2A2A2E", "#0E0E10"], ink: "#E6E6EA", soft: "rgba(255,255,255,0.18)", glow: "#9C9CA3" },    // silver on graphite
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function MotifArt({ motif, w }: { motif: Motif; w: Way }) {
  const { ink, soft } = w;
  switch (motif) {
    case "rain":
      return (
        <G stroke={ink} strokeWidth={2.2} strokeLinecap="round">
          {Array.from({ length: 16 }).map((_, i) => {
            const x = 8 + ((i * 23) % 88);
            const y = 10 + ((i * 37) % 70);
            return <Line key={i} x1={x} y1={y} x2={x - 4} y2={y + 10} opacity={0.35 + ((i * 7) % 6) / 10} />;
          })}
        </G>
      );
    case "storm":
      return (
        <G>
          <G stroke={soft} strokeWidth={2} strokeLinecap="round">
            {Array.from({ length: 12 }).map((_, i) => {
              const x = 6 + ((i * 29) % 90);
              const y = 30 + ((i * 41) % 55);
              return <Line key={i} x1={x} y1={y} x2={x - 4} y2={y + 9} />;
            })}
          </G>
          <Path d="M56 14 40 50h12l-8 30 22-40H54l8-26z" fill={ink} />
        </G>
      );
    case "ocean":
      return (
        <G fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round">
          {[38, 52, 66, 80].map((y, i) => (
            <Path key={y} d={`M-5 ${y} Q 12 ${y - 8} 25 ${y} T 55 ${y} T 85 ${y} T 115 ${y}`} opacity={1 - i * 0.2} />
          ))}
          <Circle cx={72} cy={20} r={8} fill={ink} stroke="none" opacity={0.85} />
        </G>
      );
    case "forest":
      return (
        <G fill={ink}>
          <Path d="M20 86 34 46l14 40z" opacity={0.55} />
          <Path d="M40 86 58 30l18 56z" />
          <Path d="M64 86 78 54l12 32z" opacity={0.7} />
          <Rect x={0} y={86} width={100} height={14} fill={soft} />
        </G>
      );
    case "bowls":
      return (
        <G fill="none" stroke={ink}>
          {[10, 18, 26, 34, 42].map((r, i) => (
            <Circle key={r} cx={50} cy={50} r={r} strokeWidth={2} opacity={1 - i * 0.17} />
          ))}
          <Circle cx={50} cy={50} r={4} fill={ink} />
        </G>
      );
    case "noise":
      return (
        <G fill={ink}>
          {Array.from({ length: 90 }).map((_, i) => (
            <Circle key={i} cx={6 + (i % 10) * 9.8} cy={6 + Math.floor(i / 10) * 9.8} r={0.8 + ((i * 13) % 7) / 4} opacity={0.25 + ((i * 17) % 10) / 14} />
          ))}
        </G>
      );
    case "night":
      return (
        <G>
          <Path d="M64 22a24 24 0 1 0 14 40 20 20 0 1 1-14-40z" fill={ink} />
          {[
            [22, 24, 2.2],
            [32, 60, 1.6],
            [80, 82, 1.8],
            [18, 80, 1.2],
            [86, 30, 1.4],
          ].map(([x, y, r], i) => (
            <Circle key={i} cx={x} cy={y} r={r} fill={ink} opacity={0.8} />
          ))}
        </G>
      );
    case "vinyl":
      return (
        <G>
          <Circle cx={50} cy={52} r={34} fill={ink} opacity={0.92} />
          {[28, 22, 16].map((r) => (
            <Circle key={r} cx={50} cy={52} r={r} fill="none" stroke={soft} strokeWidth={1} />
          ))}
          <Circle cx={50} cy={52} r={8} fill={soft} />
          <Circle cx={50} cy={52} r={2} fill={ink} />
        </G>
      );
    case "waves":
      return (
        <G fill="none" strokeLinecap="round">
          <Path d="M0 50 C 12 20, 25 20, 37 50 S 62 80, 75 50 S 100 20, 112 50" stroke={ink} strokeWidth={3} />
          <Path d="M0 50 C 8 35, 17 35, 25 50 S 42 65, 50 50 S 67 35, 75 50 S 92 65, 100 50" stroke={soft} strokeWidth={2} />
        </G>
      );
    case "ambient":
      return (
        <G>
          <Circle cx={36} cy={40} r={22} fill={ink} opacity={0.35} />
          <Circle cx={62} cy={58} r={26} fill={ink} opacity={0.55} />
          <Circle cx={56} cy={34} r={10} fill={ink} opacity={0.8} />
        </G>
      );
    case "spark":
    default:
      return (
        <Path d="M50 22c1.6 14.6 13.4 26.4 28 28-14.6 1.6-26.4 13.4-28 28-1.6-14.6-13.4-26.4-28-28 14.6-1.6 26.4-13.4 28-28z" fill={ink} />
      );
  }
}

export function SoundCover({
  id,
  title,
  subcategory,
  category,
  image,
  size,
  radius = 22,
  style,
}: {
  id: string | number;
  title?: string | null;
  subcategory?: string | null;
  category?: string | null;
  /** A real uploaded image wins over generated art. */
  image?: string | null;
  /** Square size; omit to fill the parent's width (aspect 1:1). */
  size?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const gid = useId().replace(/:/g, "");
  const box: ViewStyle = size ? { width: size, height: size } : { width: "100%", aspectRatio: 1 };

  if (image) {
    return (
      <View style={[box, { borderRadius: radius, overflow: "hidden", backgroundColor: Palette.surfaceRaised }, style]}>
        <Image source={{ uri: image }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
      </View>
    );
  }

  const motif = pickMotif(title, subcategory, category);
  const w = WAYS[hash(String(id) + (title ?? "")) % WAYS.length];

  return (
    <View
      style={[box, { borderRadius: radius, overflow: "hidden" }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`bg${gid}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={w.bg[0]} />
            <Stop offset="1" stopColor={w.bg[1]} />
          </LinearGradient>
          <RadialGradient id={`gl${gid}`} cx="70%" cy="20%" r="60%">
            <Stop offset="0" stopColor={w.glow} stopOpacity={0.45} />
            <Stop offset="1" stopColor={w.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill={`url(#bg${gid})`} />
        <Rect x={0} y={0} width={100} height={100} fill={`url(#gl${gid})`} />
        <MotifArt motif={motif} w={w} />
      </Svg>
    </View>
  );
}
