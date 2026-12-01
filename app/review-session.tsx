import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { ENDPOINTS } from "@/constants/endpoints";
import { GlowOrb, PillButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius, TextStyles } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { toast } from "@/utils/toast";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ReviewSessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    therapistId: string;
    therapistName: string;
    therapistSpecialization?: string;
    therapistPhoto?: string;
    bookingId?: string;
  }>();

  const therapistId = params.therapistId || "";
  const therapistName = params.therapistName || "your Therapist";
  const therapistSpecialization = params.therapistSpecialization || "";
  const therapistPhoto = params.therapistPhoto || "";
  const bookingId = params.bookingId || "";

  const [rating, setRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleStarPress = (selectedRating: number) => {
    setRating(selectedRating);
  };

  const handleSkip = () => {
    router.replace("/(tabs)/human-therapists");
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Rating Required", "Please select at least 1 star to submit.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        therapist_id: Number(therapistId),
        rating: rating,
        review_text: reviewText.trim(),
      };

      if (bookingId) {
        payload.appointment_id = Number(bookingId);
      }

      const response = await apiClient.post(ENDPOINTS.users.addReview, payload);

      if (response.success) {
        toast.success("Review Submitted", "Thank you for sharing your feedback!");
        router.replace("/(tabs)/human-therapists");
      } else {
        toast.error("Submission Failed", response.message || "Failed to submit your review.");
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Error", "Could not connect to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header with Skip Button */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Session Feedback</Text>
          <TouchableOpacity
            onPress={handleSkip}
            disabled={isSubmitting}
            style={styles.skipButton}
            accessibilityRole="button"
          >
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Sparkles / Celebration Icon */}
            <View style={styles.iconContainer}>
              <GlowOrb size={130} />
              <View style={styles.celebrationCircle}>
                <Feather name="check" size={36} color={Palette.accentInk} />
              </View>
            </View>

            {/* Title / Question */}
            <Text style={styles.title}>Hope that felt good!</Text>
            <Text style={styles.subtitle}>
              How was your session with your therapist? Please take a moment to rate and review your
              experience.
            </Text>

            {/* Therapist Profile Card */}
            <View style={styles.profileCard}>
              <View style={styles.avatarContainer}>
                {therapistPhoto ? (
                  <Image source={{ uri: therapistPhoto }} style={styles.avatar} />
                ) : (
                  <UserInitialsAvatar
                    name={therapistName}
                    textSize={18}
                    style={{ borderRadius: 24 }}
                  />
                )}
              </View>
              <View style={styles.profileDetails}>
                <Text style={styles.therapistName}>{therapistName}</Text>
                {therapistSpecialization ? (
                  <Text style={styles.specialization}>{therapistSpecialization}</Text>
                ) : (
                  <Text style={styles.specialization}>Human Therapist</Text>
                )}
              </View>
            </View>

            {/* Rating Stars Selector */}
            <SText variant="h2" style={styles.sectionLabel}>
              Tap to rate
            </SText>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((index) => (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.7}
                  onPress={() => handleStarPress(index)}
                  style={styles.starWrapper}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel={`${index} star${index > 1 ? "s" : ""}`}
                  accessibilityState={{ selected: rating >= index }}
                >
                  <FontAwesome
                    name={rating >= index ? "star" : "star-o"}
                    size={38}
                    color={rating >= index ? Palette.accentFg : Palette.textSubtle}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Written Review Input Box */}
            <SText variant="h2" style={styles.sectionLabel}>
              Write a review{" "}
              <SText variant="body" color={Palette.textMuted}>
                (optional)
              </SText>
            </SText>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.textInput}
                multiline={true}
                numberOfLines={4}
                maxLength={500}
                placeholder="Share your thoughts or thank your therapist..."
                placeholderTextColor={Palette.textSubtle}
                selectionColor={Palette.accent}
                value={reviewText}
                onChangeText={setReviewText}
                textAlignVertical="top"
                editable={!isSubmitting}
              />
              <Text style={styles.charCounter}>{reviewText.length}/500</Text>
            </View>

            {/* Submit Button */}
            <PillButton
              title="Submit review"
              size="lg"
              fullWidth
              loading={isSubmitting}
              onPress={handleSubmit}
            />

            {/* Alternate skip link at bottom */}
            <PillButton
              title="Maybe later"
              variant="ghost"
              size="lg"
              fullWidth
              disabled={isSubmitting}
              onPress={handleSkip}
              style={styles.skipLink}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    height: 56,
  },
  headerTitle: {
    ...TextStyles.heading,
    color: Palette.text,
  },
  skipButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  skipText: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.textMuted,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 48,
    alignItems: "center",
  },
  iconContainer: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  celebrationCircle: {
    position: "absolute",
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Palette.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    ...TextStyles.title,
    color: Palette.text,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
    textAlign: "center",
    marginBottom: 28,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.mist,
    borderRadius: Radius.lg,
    padding: 16,
    width: "100%",
    marginBottom: 28,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    marginRight: 14,
    backgroundColor: Palette.ink,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  profileDetails: {
    flex: 1,
  },
  therapistName: {
    fontFamily: FontFamily.semibold,
    fontSize: 17,
    color: Palette.ink,
  },
  specialization: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  sectionLabel: {
    marginBottom: 12,
    alignSelf: "flex-start",
  },
  starsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 28,
    width: "100%",
  },
  starWrapper: {
    padding: 6,
  },
  inputContainer: {
    width: "100%",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 28,
  },
  textInput: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 21,
    color: Palette.text,
    height: 110,
    padding: 0,
  },
  charCounter: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textSubtle,
    alignSelf: "flex-end",
    marginTop: 6,
  },
  skipLink: {
    marginTop: 12,
  },
});
