import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { FontFamily, Palette } from "@/constants/theme";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";

interface Review {
  author: string;
  time: string;
  rating: number;
  content: string;
  photo: string | null;
}

interface ReviewsListProps {
  reviews: Review[];
}

export const ReviewsList = ({ reviews }: ReviewsListProps) => {
  return (
    <View style={styles.reviewsList}>
      {reviews.map((rev, index) => (
        <View key={index} style={styles.reviewItem}>
          <View style={styles.reviewHeader}>
            <View style={styles.reviewAvatarContainer}>
              {rev.photo ? (
                <Image source={{ uri: rev.photo }} style={styles.reviewAvatar} />
              ) : (
                <UserInitialsAvatar name={rev.author} textSize={15} style={{ borderRadius: 20 }} />
              )}
            </View>
            <View style={styles.reviewMeta}>
              <Text style={styles.reviewAuthor}>{rev.author}</Text>
              <Text style={styles.reviewTime}>
                {rev.time} • <Text style={styles.reviewRatingHighlight}>{rev.rating} Rating</Text>
              </Text>
            </View>
          </View>
          <Text style={styles.reviewContent}>{rev.content}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  reviewsList: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 18,
    gap: 18,
  },
  reviewItem: {
    backgroundColor: "transparent",
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  reviewAvatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.surfaceRaised,
    overflow: "hidden",
  },
  reviewAvatar: {
    width: "100%",
    height: "100%",
  },
  reviewMeta: {
    flex: 1,
  },
  reviewAuthor: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.text,
  },
  reviewTime: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Palette.textSubtle,
    marginTop: 2,
  },
  reviewRatingHighlight: {
    fontFamily: FontFamily.semibold,
    color: Palette.accentFg,
  },
  reviewContent: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.textSoft,
    paddingLeft: 52,
  },
});
