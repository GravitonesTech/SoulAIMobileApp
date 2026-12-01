import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Therapist } from "@/types/therapist";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface TherapistSummaryCardProps {
  therapist: Therapist;
  selectedSlot: { day: string; slot: string; date?: string } | null;
  /** Shown as a "Change" link next to the time. */
  onChangeTime?: () => void;
}

export const getSlotFormattedDate = (dayName: string, slotTime: string, dateStr?: string) => {
  if (dateStr) {
    try {
      const targetDate = new Date(dateStr);
      const monthStr = targetDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      return `${monthStr} at ${slotTime}`;
    } catch (e) {
      // Fallback
    }
  }

  const daysOfWeek = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const now = new Date();
  const currentDayIndex = now.getDay();

  const targetDayIndex = daysOfWeek.indexOf(dayName.toLowerCase());
  if (targetDayIndex === -1) return `${dayName} at ${slotTime}`;

  let diff = targetDayIndex - currentDayIndex;
  if (diff < 0) {
    diff += 7;
  }
  const targetDate = new Date(now);
  targetDate.setDate(now.getDate() + diff);

  const monthStr = targetDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return `${monthStr} at ${slotTime}`;
};

export const TherapistSummaryCard: React.FC<TherapistSummaryCardProps> = ({
  therapist,
  selectedSlot,
  onChangeTime,
}) => {
  return (
    <View style={styles.therapistCard}>
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          {therapist.profile_photo ? (
            <Image source={{ uri: therapist.profile_photo }} style={styles.avatarImg} />
          ) : (
            <UserInitialsAvatar
              name={therapist.full_name}
              textSize={18}
              style={{ borderRadius: 24 }}
            />
          )}
        </View>
        <View style={styles.therapistLeft}>
          <Text style={styles.therapistName} numberOfLines={1}>
            {therapist.full_name}
          </Text>
          <Text style={styles.sessionDuration}>30-min private video session</Text>
        </View>
      </View>
      {selectedSlot && (
        <View style={styles.slotRow}>
          <Feather name="calendar" size={16} color={Palette.accentText} />
          <Text style={[styles.slotText, { flex: 1 }]}>
            {getSlotFormattedDate(selectedSlot.day, selectedSlot.slot, selectedSlot.date)}
          </Text>
          {onChangeTime && (
            <Text onPress={onChangeTime} accessibilityRole="button" style={styles.changeLink}>
              Change
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  changeLink: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentText,
    textDecorationLine: "underline",
    paddingLeft: 8,
  },
  therapistCard: {
    backgroundColor: Palette.mist,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: Palette.ink,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  therapistLeft: {
    flex: 1,
    gap: 2,
  },
  therapistName: {
    fontFamily: FontFamily.semibold,
    fontSize: 18,
    color: Palette.ink,
  },
  sessionDuration: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.inkMuted,
  },
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E4E4EA",
  },
  slotText: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Palette.accentText,
  },
});
