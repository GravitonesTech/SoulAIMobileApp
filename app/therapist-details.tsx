import { SlotPicker } from "@/components/therapist/SlotPicker";
import { RatingsSummary } from "@/components/therapist/RatingsSummary";
import { Card, PillButton, SText } from "@/components/soul";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, TextStyles } from "@/constants/theme";
import { ReviewFromApi, Therapist } from "@/types/therapist";
import { apiClient } from "@/utils/api";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const formatReviewTime = (dateStr: string) => {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffHours < 24) {
      if (diffHours <= 0) {
        return "Just now";
      }
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    }
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) {
      return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "Some time ago";
  }
};

export default function TherapistDetailsScreen() {
  const router = useRouter();
  const { therapistJson, showReview, bookingId, hasReviewed } = useLocalSearchParams<{
    therapistJson?: string;
    showReview?: string;
    bookingId?: string;
    hasReviewed?: string;
  }>();

  const therapist = useMemo<Therapist | null>(() => {
    if (!therapistJson) return null;
    try {
      return JSON.parse(therapistJson);
    } catch {
      return null;
    }
  }, [therapistJson]);

  // State for selected slot
  const [selectedSlot, setSelectedSlot] = useState<{
    day: string;
    slot: string;
    date?: string;
  } | null>(null);

  // Fixed two-week booking window; the day strip replaces the old start/end date pickers.
  const [startDate] = useState<Date>(() => new Date());
  const [endDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 13);
    return d;
  });
  const [aboutOpen, setAboutOpen] = useState(false);

  const [loadedTherapist, setLoadedTherapist] = useState<Therapist | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const displayTherapist = loadedTherapist || therapist;

  useEffect(() => {
    if (therapist) {
      setLoadedTherapist(therapist);
    }
  }, [therapist]);

  useEffect(() => {
    if (!therapist?.id) return;
    const fetchTherapistDetails = async () => {
      setLoadingDetails(true);
      try {
        const formatDate = (date: Date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          return `${year}-${month}-${day}`;
        };

        const startStr = formatDate(startDate);
        const endStr = formatDate(endDate);

        const response = await apiClient.get<Therapist>(
          ENDPOINTS.users.therapistDetails(therapist.id),
          {
            params: {
              start_date: startStr,
              end_date: endStr,
            },
          },
        );
        if (response.success && response.data) {
          setLoadedTherapist(response.data);
        }
      } catch (err) {
        console.warn("Failed to fetch therapist details:", err);
      } finally {
        setLoadingDetails(false);
      }
    };
    fetchTherapistDetails();
  }, [therapist?.id, startDate, endDate]);

  const [reviews, setReviews] = useState<
    {
      author: string;
      time: string;
      rating: number;
      content: string;
      photo: string | null;
    }[]
  >([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  useEffect(() => {
    if (!displayTherapist) return;
    const fetchReviews = async () => {
      try {
        const response = await apiClient.get<ReviewFromApi[]>(
          ENDPOINTS.users.reviews(displayTherapist.id),
        );
        if (response.success && response.data) {
          const mappedReviews = response.data.map((r) => ({
            author: r.patient_name || "Anonymous User",
            time: formatReviewTime(r.created_at),
            rating: r.rating,
            content: r.review_text,
            photo: r.patient_photo,
          }));
          setReviews(mappedReviews);
        }
      } catch (err) {
        console.warn("Failed to fetch reviews:", err);
      } finally {
        setLoadingReviews(false);
      }
    };
    fetchReviews();
  }, [displayTherapist?.id]);

  // Generate reviews for presentation
  const reviewsToDisplay = useMemo(() => {
    if (loadingReviews || !displayTherapist || displayTherapist.total_reviews === 0) return [];
    return reviews;
  }, [reviews, loadingReviews, displayTherapist?.total_reviews]);

  if (!displayTherapist) {
    return (
      <SafeAreaView style={styles.loadingScreen} edges={["top"]}>
        <AppHeader leftIcon="arrow-left" title="Therapist Details" />
        <View style={styles.loadingContent}>
          <Text style={styles.errorText}>Therapist details could not be loaded.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <AppHeader leftIcon="arrow-left" title="Therapist" showAvatar={false} />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Profile */}
          <View style={styles.profile}>
            <View style={styles.photo}>
              {displayTherapist.profile_photo ? (
                <Image source={{ uri: displayTherapist.profile_photo }} style={StyleSheet.absoluteFill} />
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.photoFallback]}>
                  <Feather name="user" size={34} color={Palette.accentFg} />
                </View>
              )}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <SText variant="title" numberOfLines={2}>
                {displayTherapist.full_name}
              </SText>
              <View style={styles.metaRow}>
                <Feather name="star" size={13} color={Palette.accentFg} />
                <Text style={styles.meta}>
                  {displayTherapist.total_reviews
                    ? `${(displayTherapist.average_rating ?? 0).toFixed(1)} · ${displayTherapist.total_reviews} reviews`
                    : "New"}
                </Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.meta}>{displayTherapist.experience_years ?? 0}+ yrs</Text>
              </View>
              {displayTherapist.session_cost != null && (
                <Text style={styles.price}>
                  ₹{Math.round(displayTherapist.session_cost)}
                  <Text style={styles.priceUnit}> / session</Text>
                </Text>
              )}
            </View>
          </View>

          {!!displayTherapist.specialization?.length && (
            <View style={styles.tags}>
              {displayTherapist.specialization.map((t: string) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          {!!displayTherapist.bio && (
            <Pressable onPress={() => setAboutOpen((v) => !v)} accessibilityRole="button" style={styles.about}>
              <Text style={styles.aboutText} numberOfLines={aboutOpen ? undefined : 3}>
                {displayTherapist.bio}
              </Text>
              {displayTherapist.bio.length > 160 && (
                <Text style={styles.link}>{aboutOpen ? "Show less" : "Read more"}</Text>
              )}
            </Pressable>
          )}

          {/* Review prompts (after a session) */}
          {showReview === "true" && hasReviewed !== "true" && (
            <Card tone="accent" padding={18} style={styles.reviewPromptCard}>
              <View style={styles.reviewPromptHeader}>
                <Feather name="star" size={20} color={Palette.accentFg} />
                <SText variant="heading">Rate your recent session</SText>
              </View>
              <SText variant="bodySmall" color={Palette.textSoft}>
                How was your session with {displayTherapist.full_name}? Your feedback helps others.
              </SText>
              <PillButton
                title="Write a review"
                icon="edit-3"
                size="sm"
                style={{ alignSelf: "flex-start" }}
                onPress={() =>
                  router.push({
                    pathname: "/review-session",
                    params: {
                      therapistId: String(displayTherapist.id),
                      therapistName: displayTherapist.full_name,
                      bookingId: bookingId || "",
                      therapistPhoto: displayTherapist.profile_photo || "",
                      therapistSpecialization: (displayTherapist.specialization || []).join(", "),
                    },
                  } as any)
                }
              />
            </Card>
          )}
          {hasReviewed === "true" && (
            <Card style={styles.reviewPromptCard}>
              <View style={styles.reviewPromptHeader}>
                <Feather name="check-circle" size={20} color={Palette.accentFg} />
                <SText variant="heading">Review submitted</SText>
              </View>
              <SText variant="bodySmall" color={Palette.textMuted}>
                Thank you for sharing your experience.
              </SText>
            </Card>
          )}

          {/* Pick a time */}
          {showReview !== "true" && hasReviewed !== "true" && (
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <SText variant="h2">Pick a time</SText>
                <Text style={styles.sectionHint}>{displayTherapist.session_cost != null ? "30-min video session" : "Video session"}</Text>
              </View>
              <SlotPicker
                availability={displayTherapist.availability}
                loading={loadingDetails && !displayTherapist.availability}
                selected={selectedSlot}
                onSelect={setSelectedSlot}
              />
            </View>
          )}

          {/* Ratings & reviews */}
          <RatingsSummary
            averageRating={displayTherapist.average_rating}
            totalReviews={displayTherapist.total_reviews}
            reviews={reviewsToDisplay}
          />
        </ScrollView>

        {/* Sticky booking bar */}
        {showReview !== "true" && hasReviewed !== "true" && (
          <View style={styles.bar}>
            <View style={{ flex: 1 }}>
              {selectedSlot ? (
                <>
                  <Text style={styles.barTitle} numberOfLines={1}>
                    {new Date(`${selectedSlot.date}T00:00:00`).toLocaleDateString(undefined, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    · {selectedSlot.slot.split("-")[0].trim()}
                  </Text>
                  <Text style={styles.barSub}>
                    {displayTherapist.session_cost != null ? `₹${Math.round(displayTherapist.session_cost)} · ` : ""}Private video session
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.barTitle}>Choose a time</Text>
                  <Text style={styles.barSub}>Pick a day and a slot above</Text>
                </>
              )}
            </View>
            <PillButton
              title="Continue"
              iconRight="arrow-right"
              disabled={!selectedSlot}
              onPress={() =>
                selectedSlot &&
                router.push({
                  pathname: "/book-session",
                  params: {
                    therapistJson: JSON.stringify(displayTherapist),
                    selectedSlotJson: JSON.stringify(selectedSlot),
                  },
                })
              }
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 4 },
  photo: { width: 92, height: 92, borderRadius: 28, overflow: "hidden", backgroundColor: Palette.surfaceRaised },
  photoFallback: { alignItems: "center", justifyContent: "center" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  meta: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted },
  metaDot: { color: Palette.textSubtle, fontSize: 12 },
  price: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text, marginTop: 2 },
  priceUnit: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 18 },
  tag: { paddingHorizontal: 12, height: 30, justifyContent: "center", borderRadius: 15, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border },
  tagText: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textSoft },
  about: { marginTop: 18, gap: 6 },
  aboutText: { ...TextStyles.body, color: Palette.textSoft },
  link: { fontFamily: FontFamily.semibold, fontSize: 14, color: Palette.accentFg },
  section: { marginTop: 28, marginBottom: 28, gap: 14 },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  sectionHint: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  barTitle: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  barSub: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted, marginTop: 1 },
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  loadingContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  errorText: {
    ...TextStyles.body,
    color: Palette.danger,
    textAlign: "center",
  },
  dateSelectorContainer: {
    marginBottom: 24,
    gap: 12,
  },
  dateButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  datePickerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.surface,
    borderRadius: Radius.pill,
    minHeight: 56,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    gap: 10,
  },
  dateButtonTextContainer: {
    flex: 1,
  },
  dateButtonSublabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textMuted,
  },
  dateButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.text,
    marginTop: 1,
  },
  reviewPromptCard: {
    marginBottom: 24,
    gap: 8,
  },
  reviewPromptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
