import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { Palette } from "@/constants/theme";
import { AppHeader } from "@/components/ui/AppHeader";
import { ProgressHeader } from "@/components/ui/ProgressHeader";
import { EntryAnimations } from "@/constants/Animations";
import { ENDPOINTS } from "@/constants/endpoints";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

export default function ResponseScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { experience_id, from } = useLocalSearchParams<{ experience_id: string; from: string }>();
  const user = useAppSelector((state) => state.auth.user);
  const { animatedStyle, navigateWithFade, goBackWithFade } = useFadeTransition(200);

  const [selectedTone, setSelectedTone] = useState<{ id: number; name: string } | null>(() => {
    if (
      from === "profile" &&
      Array.isArray(user?.response_styles) &&
      user.response_styles.length > 0
    ) {
      return user.response_styles[0];
    }
    return null;
  });
  const [toneOptions, setToneOptions] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.users.metadata);
        if (response.success && response.data?.response_styles) {
          setToneOptions(response.data.response_styles);
        }
      } catch (error) {
        console.error("[ResponseScreen] Failed to fetch metadata response_styles:", error);
      }
    };
    fetchMetadata();
  }, []);

  const handleNext = async () => {
    if (!selectedTone) {
      toast.error("Error", "Please select your preferred response tone");
      return;
    }

    if (from === "profile") {
      setIsLoading(true);
      try {
        const result = await apiClient.patch(ENDPOINTS.users.me, {
          response_style_ids: [selectedTone.id],
        });
        if (result.success && result.data) {
          dispatch(updateUser(result.data));
          toast.success("Success", "Therapy style updated successfully!");
          goBackWithFade();
        } else {
          toast.error("Update Failed", result.message || "Failed to update response style");
        }
      } catch (error) {
        console.error("[ResponseScreen] Error saving response style:", error);
        toast.error("Error", "A network error occurred. Please try again.");
      } finally {
        setIsLoading(false);
      }
    } else {
      navigateWithFade({
        pathname: "/support",
        params: { experience_id, tone_id: selectedTone.id },
      } as any);
    }
  };

  return (
    <View style={styles.container}>
      <TopGlow height={280} />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {from === "profile" ? (
              <AppHeader
                leftIcon="arrow-left"
                // showAvatar={false}
                title="Therapy Style"
                onLeftPress={() => goBack()}
              />
            ) : (
              <ProgressHeader progress="78%" onBack={() => goBack()} />
            )}

            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
              {/* Header */}
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>How should I respond{"\n"}to you?</Text>
                <Text style={styles.subtitleText}>Choose your preferred tone</Text>
              </Animated.View>

              {/* Tone Options & Button */}
              {toneOptions.length > 0 ? (
                <Animated.View entering={EntryAnimations.formContainer} style={{ width: "100%" }}>
                  <View style={styles.optionsContainer}>
                    {toneOptions.map((tone) => {
                      const isSelected =
                        selectedTone && String(selectedTone.id) === String(tone.id);
                      return (
                        <TouchableOpacity
                          key={tone.id}
                          activeOpacity={0.8}
                          onPress={() => setSelectedTone(tone)}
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
                            {tone.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <AppButton
                    title={isLoading ? "" : from === "profile" ? "Save" : "Next"}
                    style={styles.nextButton}
                    onPress={handleNext}
                    disabled={isLoading}
                    icon={isLoading ? <ActivityIndicator color={Palette.ink} /> : undefined}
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
    paddingBottom: moderateScale(40),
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
