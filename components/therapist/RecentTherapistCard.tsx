import { Card, SText } from "@/components/soul";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

interface RecentTherapistCardProps {
  therapistName?: string;
  therapistPhoto?: string | null;
  specialization?: string[];
  rating?: number;
  onPress?: () => void;
  isEmpty?: boolean;
}

export const RecentTherapistCard = ({
  therapistName = "",
  therapistPhoto = null,
  specialization = [],
  rating,
  onPress = () => {},
  isEmpty = false,
}: RecentTherapistCardProps) => {
  // Nothing to rate yet — hide the whole section rather than show an empty card.
  if (isEmpty) return null;

  return (
    <View style={styles.section}>
      <SText variant="h2">Rate your last session</SText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Rate your session with ${therapistName}`}
        onPress={onPress}
        style={({ pressed }) => pressed && { opacity: 0.9 }}
      >
        <Card style={styles.card}>
          <View style={styles.avatar}>
            {therapistPhoto ? (
              <Image source={{ uri: therapistPhoto }} style={styles.avatarImg} />
            ) : (
              <UserInitialsAvatar name={therapistName} textSize={20} style={{ borderRadius: 27 }} />
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <SText variant="heading" numberOfLines={1}>
              {therapistName}
            </SText>
            <SText variant="caption" color={Palette.textMuted} numberOfLines={1}>
              {specialization && specialization.length > 0
                ? specialization.join(", ")
                : "General practitioner"}
              {rating !== undefined ? ` · ${rating.toFixed(1)} rating` : ""}
            </SText>
            <View style={styles.cta}>
              <Feather name="star" size={14} color={Palette.accentFg} />
              <SText variant="label" color={Palette.accentFg}>
                Leave a review
              </SText>
            </View>
          </View>
          <Feather name="chevron-right" size={20} color={Palette.textMuted} />
        </Card>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: "hidden",
    backgroundColor: Palette.surfaceRaised,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    alignSelf: "flex-start",
    borderRadius: Radius.pill,
  },
});
