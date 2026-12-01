import { SText } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { AvailabilityDay } from "@/types/therapist";
import React, { useMemo } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface AvailabilitySlotsProps {
  availability?: AvailabilityDay[];
  selectedSlot: { day: string; slot: string; date?: string } | null;
  onChangeSlot: (slot: { day: string; slot: string; date?: string } | null) => void;
  loading?: boolean;
}

export const AvailabilitySlots = ({
  availability,
  selectedSlot,
  onChangeSlot,
  loading,
}: AvailabilitySlotsProps) => {
  const isTimeSlotInPast = (slotStr: string, dateStr: string) => {
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (dateStr !== localToday) return false;

    const firstTimePart = slotStr.split("-")[0].trim();
    const match = firstTimePart.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
    if (!match) return false;

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();

    if (ampm === "PM" && hours < 12) {
      hours += 12;
    } else if (ampm === "AM" && hours === 12) {
      hours = 0;
    }

    const slotTime = new Date();
    slotTime.setHours(hours, minutes, 0, 0);

    return now > slotTime;
  };

  const sortedAvailability = useMemo(() => {
    if (!availability || availability.length === 0) return [];
    return [...availability].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }, [availability]);

  const getLabelFromDate = (dateStr: string, dayName: string) => {
    try {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const targetDate = new Date(dateStr);
      targetDate.setHours(0, 0, 0, 0);

      const diffMs = targetDate.getTime() - now.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      const month = targetDate.toLocaleDateString("en-US", { month: "short" });
      const dateNum = targetDate.getDate();

      if (diffDays === 0) {
        return "Today";
      } else if (diffDays === 1) {
        return `Tomorrow, ${month} ${dateNum}`;
      } else {
        return `${dayName}, ${month} ${dateNum}`;
      }
    } catch {
      return `${dayName}, ${dateStr}`;
    }
  };

  if (loading) {
    return (
      <View style={styles.section}>
        <SText variant="h2" style={styles.sectionLabel}>
          Available times
        </SText>
        <View
          style={[
            styles.slotsCard,
            { justifyContent: "center", alignItems: "center", paddingVertical: 24 },
          ]}
        >
          <ActivityIndicator size="small" color={Palette.accentFg} />
        </View>
      </View>
    );
  }

  const hasAvailability = sortedAvailability.length > 0;

  if (!hasAvailability) {
    return (
      <View style={styles.section}>
        <SText variant="h2" style={styles.sectionLabel}>
          Available times
        </SText>
        <View style={styles.slotsCard}>
          <Text style={styles.noSlotsText}>No availability schedules listed.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <SText variant="h2" style={styles.sectionLabel}>
        Available times
      </SText>
      <View style={styles.slotsCard}>
        {sortedAvailability.map((availDay, dayIndex) => (
          <View key={availDay.date} style={dayIndex > 0 ? { marginTop: 18 } : null}>
            <Text style={styles.daySublabel}>
              {getLabelFromDate(availDay.date, availDay.day_of_week)}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.slotsRow}
            >
              {availDay.time_slots.map((slotObj, index) => {
                const isAvailable =
                  slotObj.is_available && !isTimeSlotInPast(slotObj.time, availDay.date);
                const isSelected =
                  selectedSlot?.day.toLowerCase() === availDay.day_of_week.toLowerCase() &&
                  selectedSlot?.slot === slotObj.time &&
                  (!selectedSlot?.date || selectedSlot?.date === availDay.date);

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.slotButton,
                      isAvailable ? styles.slotAvailable : styles.slotUnavailable,
                      isSelected && styles.slotSelected,
                    ]}
                    onPress={() => {
                      if (isAvailable) {
                        if (isSelected) {
                          onChangeSlot(null);
                        } else {
                          onChangeSlot({
                            day: availDay.day_of_week,
                            slot: slotObj.time,
                            date: availDay.date,
                          });
                        }
                      }
                    }}
                    disabled={!isAvailable}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected, disabled: !isAvailable }}
                  >
                    <Text
                      style={[
                        styles.slotTimeText,
                        isAvailable ? styles.slotTimeAvailableText : styles.slotTimeUnavailableText,
                        isSelected && styles.slotTextSelected,
                      ]}
                    >
                      {slotObj.time}
                    </Text>
                    <Text
                      style={[
                        styles.slotStatusText,
                        isAvailable
                          ? styles.slotStatusAvailableText
                          : styles.slotStatusUnavailableText,
                        isSelected && styles.slotTextSelected,
                      ]}
                    >
                      {isAvailable ? "Available" : "Unavailable"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 28,
  },
  sectionLabel: {
    marginBottom: 12,
  },
  slotsCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  daySublabel: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.text,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  slotsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 4,
  },
  slotButton: {
    minWidth: 108,
    height: 56,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  slotAvailable: {
    backgroundColor: Palette.surfaceRaised,
    borderColor: Palette.borderStrong,
  },
  slotUnavailable: {
    backgroundColor: "transparent",
    borderColor: Palette.border,
  },
  slotSelected: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  slotTimeText: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
  },
  slotTimeAvailableText: {
    color: Palette.text,
  },
  slotTimeUnavailableText: {
    color: Palette.textSubtle,
    textDecorationLine: "line-through",
  },
  slotStatusText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  slotStatusAvailableText: {
    color: Palette.accentFg,
  },
  slotStatusUnavailableText: {
    color: Palette.textSubtle,
  },
  slotTextSelected: {
    color: Palette.ink,
  },
  noSlotsText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
});
