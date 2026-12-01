/**
 * Booking slot picker: a swipeable strip of days with availability dots, then a grid of times
 * for the selected day. Past and booked times are shown but disabled.
 */
import { Illustration, Skeleton } from "@/components/illustrations";
import { SText } from "@/components/soul";
import { FontFamily, Palette, Radius, Space, accentA } from "@/constants/theme";
import { AvailabilityDay } from "@/types/therapist";
import { haptics } from "@/utils/haptics";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export type SelectedSlot = { day: string; slot: string; date?: string } | null;

const toLocalYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "10:00 AM - 10:30 AM" -> minutes since midnight of the start time. */
function startMinutes(slot: string): number {
  const m = slot.split("-")[0].trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 0;
  let h = parseInt(m[1], 10) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + parseInt(m[2], 10);
}

const isPast = (dateStr: string, slot: string) => {
  const now = new Date();
  if (dateStr !== toLocalYMD(now)) return dateStr < toLocalYMD(now);
  return startMinutes(slot) <= now.getHours() * 60 + now.getMinutes();
};

const shortTime = (slot: string) => slot.split("-")[0].trim().replace(/^0/, "");

export function SlotPicker({
  availability,
  loading,
  selected,
  onSelect,
}: {
  availability?: AvailabilityDay[];
  loading?: boolean;
  selected: SelectedSlot;
  onSelect: (s: SelectedSlot) => void;
}) {
  const days = useMemo(() => {
    const list = [...(availability ?? [])].sort((a, b) => a.date.localeCompare(b.date));
    return list.map((d) => {
      const slots = [...d.time_slots]
        .sort((a, b) => startMinutes(a.time) - startMinutes(b.time))
        .map((s) => ({ time: s.time, open: s.is_available && !isPast(d.date, s.time) }));
      return { ...d, slots, openCount: slots.filter((s) => s.open).length };
    });
  }, [availability]);

  const firstOpen = days.find((d) => d.openCount > 0)?.date ?? days[0]?.date;
  const [activeDate, setActiveDate] = useState<string | undefined>(firstOpen);
  useEffect(() => {
    if (!activeDate || !days.some((d) => d.date === activeDate)) setActiveDate(firstOpen);
  }, [days, firstOpen, activeDate]);

  const active = days.find((d) => d.date === activeDate);
  const nextOpenDay = useMemo(() => {
    const idx = days.findIndex((d) => d.date === activeDate);
    return days.slice(idx + 1).find((d) => d.openCount > 0);
  }, [days, activeDate]);

  if (loading && days.length === 0) {
    return (
      <View style={{ gap: Space.md }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width={62} height={76} radius={18} />
          ))}
        </View>
        <Skeleton height={44} radius={14} />
        <Skeleton height={44} radius={14} />
      </View>
    );
  }

  if (days.length === 0 || days.every((d) => d.openCount === 0)) {
    return (
      <View style={styles.empty}>
        <Illustration name="calendar" size={110} glow={false} />
        <SText variant="heading">No open times in the next two weeks</SText>
        <SText variant="caption" color={Palette.textMuted} style={{ textAlign: "center" }}>
          This therapist is fully booked right now. Try another therapist, or check back soon.
        </SText>
      </View>
    );
  }

  return (
    <View style={{ gap: Space.lg }}>
      {/* Day strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days} style={styles.daysScroll}>
        {days.map((d) => {
          const dt = new Date(`${d.date}T00:00:00`);
          const isActive = d.date === activeDate;
          const isToday = d.date === toLocalYMD(new Date());
          const none = d.openCount === 0;
          return (
            <Pressable
              key={d.date}
              onPress={() => {
                haptics.selection();
                setActiveDate(d.date);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${dt.toDateString()}, ${none ? "no open times" : `${d.openCount} open times`}`}
              style={[styles.day, isActive && styles.dayActive, none && !isActive && { opacity: 0.45 }]}
            >
              <Text style={[styles.dayWeek, isActive && styles.dayTextActive]}>
                {isToday ? "Today" : dt.toLocaleDateString(undefined, { weekday: "short" })}
              </Text>
              <Text style={[styles.dayNum, isActive && styles.dayTextActive]}>{dt.getDate()}</Text>
              <View style={[styles.dot, { backgroundColor: none ? "transparent" : isActive ? Palette.accentInk : Palette.accentFg }]} />
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Times */}
      {active && active.openCount > 0 ? (
        <View style={styles.grid}>
          {active.slots.map((s) => {
            const isSel = selected?.date === active.date && selected?.slot === s.time;
            return (
              <Pressable
                key={s.time}
                disabled={!s.open}
                onPress={() => {
                  haptics.selection();
                  onSelect(isSel ? null : { day: active.day_of_week, slot: s.time, date: active.date });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel, disabled: !s.open }}
                accessibilityLabel={`${s.time}${s.open ? "" : ", unavailable"}`}
                style={[styles.slot, isSel && styles.slotActive, !s.open && styles.slotOff]}
              >
                <Text style={[styles.slotText, isSel && { color: Palette.accentInk }, !s.open && styles.slotTextOff]}>
                  {shortTime(s.time)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.noTimes}>
          <SText variant="bodySmall" color={Palette.textMuted}>
            No open times on this day.
          </SText>
          {nextOpenDay && (
            <Pressable onPress={() => setActiveDate(nextOpenDay.date)} accessibilityRole="button">
              <Text style={styles.link}>
                Next available:{" "}
                {new Date(`${nextOpenDay.date}T00:00:00`).toLocaleDateString(undefined, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  daysScroll: { marginHorizontal: -20 },
  days: { gap: 8, paddingHorizontal: 20 },
  day: {
    width: 62,
    paddingVertical: 10,
    alignItems: "center",
    gap: 2,
    borderRadius: 18,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  dayActive: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  dayWeek: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textMuted },
  dayNum: { fontFamily: FontFamily.semibold, fontSize: 20, color: Palette.text },
  dayTextActive: { color: Palette.accentInk },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: {
    width: "31.5%",
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  slotActive: { backgroundColor: Palette.accent, borderColor: Palette.accent },
  slotOff: { backgroundColor: "transparent", borderColor: Palette.border, borderStyle: "dashed" },
  slotText: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.text },
  slotTextOff: { color: Palette.textSubtle, textDecorationLine: "line-through", fontFamily: FontFamily.regular },
  noTimes: {
    padding: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: accentA(0.06),
    gap: 6,
    alignItems: "flex-start",
  },
  link: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentFg },
  empty: {
    alignItems: "center",
    gap: 6,
    padding: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
});
