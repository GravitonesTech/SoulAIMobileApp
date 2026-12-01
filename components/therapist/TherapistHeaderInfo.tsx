import { SText } from "@/components/soul";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Therapist } from "@/types/therapist";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface TherapistHeaderInfoProps {
  therapist: Therapist;
  hideSpecialization?: boolean;
}

export const TherapistHeaderInfo = ({
  therapist,
  hideSpecialization = false,
}: TherapistHeaderInfoProps) => {
  return (
    <View style={styles.container}>
      {/* Large Therapist Image */}
      <View style={styles.imageCard}>
        {therapist.profile_photo ? (
          <Image source={{ uri: therapist.profile_photo }} style={styles.profileImage} />
        ) : (
          <UserInitialsAvatar
            name={therapist.full_name}
            textSize={64}
            style={{ borderRadius: Radius.lg }}
          />
        )}
      </View>

      {/* Rating and Experience Summary */}
      <View style={styles.summaryBlock}>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Feather name="star" size={14} color={Palette.accentFg} />
            <Text style={styles.statText}>
              {therapist.total_reviews > 0
                ? `${therapist.average_rating.toFixed(1)} rating`
                : "No ratings yet"}
            </Text>
          </View>
          <View style={styles.stat}>
            <Feather name="award" size={14} color={Palette.accentFg} />
            <Text style={styles.statText}>{therapist.experience_years}+ years experience</Text>
          </View>
        </View>
        {!hideSpecialization && (
          <SText variant="body" color={Palette.textMuted}>
            {therapist.specialization && therapist.specialization.length > 0
              ? `Specialized in ${therapist.specialization.join(", ")}`
              : "General Practitioner"}
          </SText>
        )}
      </View>

      {/* Bio */}
      <View style={styles.bioCard}>
        <SText variant="caption" color={Palette.textMuted}>
          About
        </SText>
        <SText variant="body" color={Palette.textSoft}>
          {therapist.bio ||
            `${therapist.full_name} is a licensed therapist dedicated to helping you navigate life's challenges with clarity and compassion.`}
        </SText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 28,
    gap: 16,
  },
  imageCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    overflow: "hidden",
    aspectRatio: 1.1,
    alignSelf: "center",
    width: "100%",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  summaryBlock: {
    gap: 10,
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  statText: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
    color: Palette.textSoft,
  },
  bioCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 18,
    gap: 6,
  },
});
