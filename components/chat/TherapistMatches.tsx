/**
 * Therapists Soul picked in the chat, each with "why this match". Shown only when the person asked
 * to find or book a therapist. Nothing is booked here: "Book" opens the normal booking screen with
 * the suggested slot filled in; tapping the card opens the therapist's profile to pick another slot.
 */
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { BookSheet } from "./BookSheet";
import { toast } from "@/utils/toast";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

export type TherapistMatch = {
  therapist_id: number;
  name: string;
  photo?: string | null;
  reason: string;
  fee?: number | null;
  rating?: number | null;
  slot?: { date: string; day: string; slot: string } | null;
  therapist: Record<string, any>;
};

function slotLabel(s: NonNullable<TherapistMatch["slot"]>) {
  const d = new Date(`${s.date}T00:00:00`);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const day =
    d.toDateString() === today.toDateString()
      ? "Today"
      : d.toDateString() === tomorrow.toDateString()
        ? "Tomorrow"
        : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  return `${day}, ${s.slot.split(" - ")[0]}`;
}

export function TherapistMatches({
  matches,
  onBooked,
}: {
  matches: TherapistMatch[];
  /** Called after a successful in-chat booking (e.g. to tell Soul). */
  onBooked?: (m: TherapistMatch) => void;
}) {
  const router = useRouter();
  const [booking, setBooking] = useState<TherapistMatch | null>(null);
  const [booked, setBooked] = useState<Record<number, boolean>>({});
  if (!matches?.length) return null;

  const openProfile = (m: TherapistMatch) => {
    haptics.selection();
    router.push({ pathname: "/therapist-details", params: { therapistJson: JSON.stringify(m.therapist) } });
  };
  // Book right here: confirm sheet + Razorpay, no screen change.
  const book = (m: TherapistMatch) => {
    haptics.selection();
    if (!m.slot) return openProfile(m);
    setBooking(m);
  };

  return (
    <View style={styles.wrap}>
      {matches.map((m, i) => (
        <Animated.View key={m.therapist_id} entering={FadeInDown.delay(i * 70).duration(260)}>
          <Pressable
            onPress={() => openProfile(m)}
            accessibilityRole="button"
            accessibilityLabel={`${m.name}. ${m.reason}. Open profile`}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.row}>
              {m.photo ? (
                <Image source={{ uri: m.photo }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.photoEmpty]}>
                  <Feather name="user" size={20} color={Palette.accentFg} />
                </View>
              )}
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {m.name}
                </Text>
                <Text style={styles.reason} numberOfLines={2}>
                  {m.reason}
                </Text>
                <View style={styles.meta}>
                  {!!m.fee && <Text style={styles.metaText}>₹{Math.round(m.fee).toLocaleString("en-IN")}</Text>}
                  {!!m.rating && (
                    <View style={styles.rating}>
                      <Feather name="star" size={12} color={Palette.accentFg} />
                      <Text style={styles.metaText}>{m.rating.toFixed(1)}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.actions}>
              <Pressable
                onPress={() => openProfile(m)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.btnGhostText}>See slots</Text>
              </Pressable>
              {m.slot && booked[m.therapist_id] ? (
                <View style={[styles.btn, styles.btnDone]}>
                  <Feather name="check" size={16} color={Palette.accentFg} />
                  <Text style={styles.btnDoneText}>Booked</Text>
                </View>
              ) : m.slot && (
                <Pressable
                  onPress={() => book(m)}
                  accessibilityRole="button"
                  accessibilityLabel={`Book ${slotLabel(m.slot)} with ${m.name}`}
                  style={({ pressed }) => [styles.btn, styles.btnFill, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.btnFillText} numberOfLines={1}>
                    Book {slotLabel(m.slot)}
                  </Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Animated.View>
      ))}
      <Text style={styles.foot}>Nothing is booked until you confirm and pay.</Text>
      <BookSheet
        visible={!!booking}
        therapist={booking?.therapist}
        slot={booking?.slot ?? null}
        onClose={() => setBooking(null)}
        onBooked={() => {
          if (booking) {
            setBooked((b) => ({ ...b, [booking.therapist_id]: true }));
            toast.success("Session booked 🎉", `${booking.name} · ${slotLabel(booking.slot!)}`);
            onBooked?.(booking);
          }
          setBooking(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginLeft: 36, marginBottom: 14, marginTop: -2 },
  card: {
    padding: 14,
    gap: 12,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  photo: { width: 52, height: 52, borderRadius: 26, backgroundColor: Palette.surfaceRaised },
  photoEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: accentA(0.14) },
  name: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  reason: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
  meta: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 2 },
  metaText: { fontFamily: FontFamily.semibold, fontSize: 13, color: Palette.textSoft },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  actions: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, height: 40, borderRadius: Radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  btnGhost: { borderWidth: 1, borderColor: Palette.borderStrong },
  btnGhostText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  btnFill: { backgroundColor: Palette.accent, flex: 1.4 },
  btnDone: { flexDirection: "row", gap: 6, flex: 1.4, backgroundColor: accentA(0.12), borderWidth: 1, borderColor: accentA(0.4) },
  btnDoneText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentFg },
  btnFillText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentInk },
  foot: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textSubtle },
});
