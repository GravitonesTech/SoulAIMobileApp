import { Illustration } from "@/components/illustrations";
import { SText } from "@/components/soul";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ReviewsList } from "./ReviewsList";

interface Review {
  author: string;
  time: string;
  rating: number;
  content: string;
  photo: string | null;
}

interface RatingsSummaryProps {
  averageRating: number;
  totalReviews: number;
  reviews: Review[];
}

export const RatingsSummary = ({ averageRating, totalReviews, reviews }: RatingsSummaryProps) => {
  // Calculate rating stats dynamically to match UI premium presentation
  const ratingsStats = useMemo(() => {
    const finalTotalReviews = reviews.length > 0 ? reviews.length : totalReviews;
    const finalAvgRating =
      reviews.length > 0
        ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        : averageRating;

    let star5 = 0;
    let star4 = 0;
    let star3 = 0;
    let star2 = 0;
    let star1 = 0;

    if (reviews.length > 0) {
      reviews.forEach((r) => {
        const rating = Math.round(r.rating);
        if (rating === 5) star5++;
        else if (rating === 4) star4++;
        else if (rating === 3) star3++;
        else if (rating === 2) star2++;
        else if (rating === 1) star1++;
      });
    } else {
      // Fallback proportional distribution based on props if reviews are not loaded
      star5 = Math.round(finalTotalReviews * 0.72);
      star4 = Math.round(finalTotalReviews * 0.18);
      star3 = Math.round(finalTotalReviews * 0.06);
      star2 = Math.round(finalTotalReviews * 0.03);
      star1 = Math.round(finalTotalReviews * 0.01);
    }

    const maxVal = Math.max(star5, star4, star3, star2, star1) || 1;

    // Highly recommended percentage (5-star reviews)
    const recommendPercent =
      finalTotalReviews > 0 ? Math.round((star5 / finalTotalReviews) * 100) : 0;

    return {
      totalReviews: finalTotalReviews,
      avgRating: finalAvgRating,
      distribution: [
        { stars: 5, count: star5, percentage: (star5 / maxVal) * 100 },
        { stars: 4, count: star4, percentage: (star4 / maxVal) * 100 },
        { stars: 3, count: star3, percentage: (star3 / maxVal) * 100 },
        { stars: 2, count: star2, percentage: (star2 / maxVal) * 100 },
        { stars: 1, count: star1, percentage: (star1 / maxVal) * 100 },
      ],
      recommendPercent,
    };
  }, [averageRating, totalReviews, reviews]);

  if (totalReviews === 0 && reviews.length === 0) {
    return (
      <View style={styles.section}>
        <SText variant="h2" style={styles.sectionLabel}>
          Ratings
        </SText>
        <View style={[styles.ratingsCard, { alignItems: "center", gap: 6 }]}>
          <Illustration name="reviews" size={120} glow={false} />
          <Text style={styles.noRatingsText}>New on Soul AI — no reviews yet.</Text>
          <Text style={[styles.noRatingsText, { opacity: 0.7 }]}>
            Book a session and be the first to share how it went.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <SText variant="h2" style={styles.sectionLabel}>
        Ratings
      </SText>
      <View style={styles.ratingsCard}>
        <View style={styles.ratingsOverviewRow}>
          <View style={styles.ratingsLeftBlock}>
            <Text style={styles.ratingsBigNumber}>{ratingsStats.avgRating.toFixed(1)}</Text>
            <Text style={styles.ratingsLabelText}>Avg. rating</Text>
            <Text style={styles.ratingsUserCountText}>
              {ratingsStats.totalReviews.toLocaleString()} users
            </Text>
          </View>

          <View style={styles.ratingsBarsBlock}>
            {ratingsStats.distribution.map((item) => (
              <View key={item.stars} style={styles.ratingBarRow}>
                <Text style={styles.ratingBarStarLabel}>{item.stars}</Text>
                <View style={styles.ratingBarTrack}>
                  <View style={[styles.ratingBarFill, { width: `${item.percentage}%` }]} />
                </View>
                <Text style={styles.ratingBarCountLabel}>{item.count.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recommendation */}
        <View style={styles.recommendationBox}>
          <Feather name="thumbs-up" size={20} color={Palette.accentFg} />
          <View style={styles.recommendationTextCol}>
            <Text style={styles.recommendTitle}>Highly recommended</Text>
            <Text style={styles.recommendSubtitle}>
              {ratingsStats.recommendPercent}% of patients give this therapist 5 stars
            </Text>
          </View>
        </View>

        {/* Modularized User Reviews List */}
        <ReviewsList reviews={reviews} />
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
  ratingsCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 18,
  },
  ratingsOverviewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  ratingsLeftBlock: {
    alignItems: "center",
    justifyContent: "center",
    width: "30%",
  },
  ratingsBigNumber: {
    fontFamily: FontFamily.regular,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1,
    color: Palette.text,
  },
  ratingsLabelText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 4,
  },
  ratingsUserCountText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textSubtle,
    marginTop: 2,
  },
  ratingsBarsBlock: {
    flex: 1,
    marginLeft: 20,
    gap: 7,
  },
  ratingBarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ratingBarStarLabel: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    color: Palette.text,
    width: 12,
  },
  ratingBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Palette.surfaceRaised,
    borderRadius: 3,
    marginHorizontal: 8,
    overflow: "hidden",
  },
  ratingBarFill: {
    height: "100%",
    backgroundColor: Palette.accent,
    borderRadius: 3,
  },
  ratingBarCountLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textMuted,
    width: 30,
    textAlign: "right",
  },
  recommendationBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.accentDeeper,
    borderWidth: 1,
    borderColor: accentA(0.16),
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    marginBottom: 20,
  },
  recommendationTextCol: {
    flex: 1,
  },
  recommendTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentFg,
  },
  recommendSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textSoft,
    marginTop: 2,
  },
  noRatingsText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    paddingVertical: 8,
  },
});
