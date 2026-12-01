import { SText } from "@/components/soul";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Therapist } from "@/types/therapist";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

interface TherapistListItemProps {
  therapist: Therapist;
  onPress: () => void;
}

export const TherapistListItem = ({ therapist, onPress }: TherapistListItemProps) => {
  const specs = therapist.specialization ?? [];
  const role =
    specs.length > 0
      ? `${specs[0]} · ${therapist.experience_years} yrs`
      : `General practitioner · ${therapist.experience_years} yrs`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${therapist.full_name}, view profile`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          {therapist.profile_photo ? (
            <Image source={{ uri: therapist.profile_photo }} style={styles.avatarImg} />
          ) : (
            <UserInitialsAvatar
              name={therapist.full_name}
              textSize={18}
              style={{ borderRadius: 27 }}
            />
          )}
        </View>
        <View style={styles.info}>
          <SText variant="heading" color={Palette.ink} style={styles.name} numberOfLines={1}>
            {therapist.full_name}
          </SText>
          <SText variant="bodySmall" color={Palette.inkMuted} numberOfLines={1}>
            {role}
          </SText>
        </View>
      </View>

      {specs.length > 0 && (
        <View style={styles.tags}>
          {specs.slice(0, 3).map((t) => (
            <View key={t} style={styles.tag}>
              <SText variant="caption" color="#2A2A30" style={styles.tagText}>
                {t}
              </SText>
            </View>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        <View style={{ flex: 1, gap: 1 }}>
          <View style={styles.ratingRow}>
            {therapist.total_reviews > 0 ? (
              <>
                <Feather name="star" size={13} color={Palette.accentText} />
                <SText variant="caption" color={Palette.accentText} style={styles.bold}>
                  {`${therapist.average_rating.toFixed(1)} · ${therapist.total_reviews} reviews`}
                </SText>
              </>
            ) : (
              <SText variant="caption" color={Palette.accentText} style={styles.bold}>
                New on Soul
              </SText>
            )}
          </View>
          <SText variant="bodySmall" color={Palette.inkMuted}>
            {`Rs. ${therapist.session_cost ?? 100} / session`}
          </SText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Book ${therapist.full_name}`}
          onPress={onPress}
          hitSlop={4}
          style={({ pressed }) => [styles.book, pressed && { opacity: 0.85 }]}
        >
          <SText variant="label" color={Palette.white} style={{ fontSize: 15 }}>
            Book
          </SText>
        </Pressable>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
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
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: "hidden",
    backgroundColor: Palette.ink,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontSize: 18,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Palette.white,
  },
  tagText: {
    fontFamily: FontFamily.semibold,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E4E4EA",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  bold: {
    fontFamily: FontFamily.bold,
  },
  book: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: Radius.pill,
    backgroundColor: Palette.ink,
    alignItems: "center",
    justifyContent: "center",
  },
});
