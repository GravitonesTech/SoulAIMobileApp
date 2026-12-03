import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { Palette } from "@/constants/theme";
import { ProgressHeader } from "@/components/ui/ProgressHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { Typography } from "@/constants/Typography";
import { apiClient } from "@/utils/api";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { EntryAnimations } from "@/constants/Animations";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

export default function ExperienceScreen() {
  const router = useRouter();
  const [selectedExperience, setSelectedExperience] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [experienceLevels, setExperienceLevels] = useState<{ id: number; name: string }[]>([]);
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.users.metadata);
        if (response.success && response.data?.experiences) {
          setExperienceLevels(response.data.experiences);
        }
      } catch (error) {
        console.error("[ExperienceScreen] Failed to fetch metadata experiences:", error);
      }
    };
    fetchMetadata();
  }, []);

  return (
    <View style={styles.container}>
      <TopGlow height={280} />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ProgressHeader progress="65%" onBack={() => goBack()} />

            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
              {/* Header */}
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>Your Experience with {"\n"}Therapy?</Text>
                <Text style={styles.subtitleText}>Let us know more about you</Text>
              </Animated.View>

              {/* Experience Options & Next Button */}
              {experienceLevels.length > 0 ? (
                <Animated.View entering={EntryAnimations.formContainer} style={{ width: "100%" }}>
                  <View style={styles.optionsContainer}>
                    {experienceLevels.map((level) => {
                      const isSelected =
                        selectedExperience && String(selectedExperience.id) === String(level.id);
                      return (
                        <TouchableOpacity
                          key={level.id}
                          activeOpacity={0.8}
                          onPress={() => setSelectedExperience(level)}
                          style={[
                            styles.languageOption,
                            isSelected && styles.languageOptionSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.languageText,
                              { color: isSelected ? Palette.accentInk : Palette.text },
                            ]}
                          >
                            {level.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <AppButton
                    title="Next"
                    style={styles.nextButton}
                    onPress={() => {
                      if (!selectedExperience) {
                        toast.error("Error", "Please select your experience level");
                        return;
                      }
                      navigateWithFade({
                        pathname: "/response",
                        params: { experience_id: selectedExperience.id },
                      } as any);
                    }}
                  />
                </Animated.View>
              ) : (
                <ActivityIndicator
                  size="large"
                  color={Palette.accentFg}
                  style={{ marginTop: hp(10) }}
                />
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Animated.View>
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
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: moderateScale(28),
    paddingBottom: hp(5),
  },
  header: {
    alignItems: "center",
    marginBottom: hp(5),
  },
  titleText: {
    textAlign: "center",
    marginBottom: hp(1.5),
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(32),
    lineHeight: normalize(38),
    letterSpacing: -0.5,
    color: Palette.text,
  },
  subtitleText: {
    textAlign: "center",
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(16),
    lineHeight: normalize(22),
    color: Palette.textMuted,
  },
  optionsContainer: {
    width: "100%",
    marginBottom: hp(2),
  },
  languageOption: {
    width: "100%",
    minHeight: 56,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: 999,
    justifyContent: "center",
    paddingHorizontal: moderateScale(22),
    marginBottom: hp(1.2),
  },
  languageOptionSelected: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  languageText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(16),
  },
  nextButton: {
    // marginTop: 10,
  },
});
