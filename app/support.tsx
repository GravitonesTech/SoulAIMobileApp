import { AppButton } from "@/components/ui/AppButton";
import { AppHeader } from "@/components/ui/AppHeader";
import { ProgressHeader } from "@/components/ui/ProgressHeader";
import { EntryAnimations } from "@/constants/Animations";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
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

export default function SupportScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { experience_id, tone_id, from } = useLocalSearchParams<{
    experience_id: string;
    tone_id: string;
    from: string;
  }>();
  const user = useAppSelector((state) => state.auth.user);
  const { animatedStyle, navigateWithFade, goBackWithFade } = useFadeTransition(200);

  const userSupportTypeIds =
    Array.isArray(user?.support_types) && user.support_types.length > 0
      ? user.support_types.map((s: any) => s.id)
      : [];

  const [selectedSupportIds, setSelectedSupportIds] = useState<number[]>(() => {
    if (from === "profile") {
      return userSupportTypeIds;
    }
    return [];
  });
  const [supportOptions, setSupportOptions] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.users.metadata);
        if (response.success && response.data?.support_types) {
          setSupportOptions(response.data.support_types);
        }
      } catch (error) {
        console.error("[SupportScreen] Failed to fetch metadata support_types:", error);
      }
    };
    fetchMetadata();
  }, []);

  const toggleSupport = (id: number) => {
    const numId = Number(id);
    if (selectedSupportIds.includes(numId)) {
      setSelectedSupportIds(selectedSupportIds.filter((s) => s !== numId));
    } else {
      setSelectedSupportIds([...selectedSupportIds, numId]);
    }
  };

  const handleNext = async () => {
    if (selectedSupportIds.length === 0) {
      toast.error("Error", "Please select at least one area where you need support");
      return;
    }

    setIsLoading(true);

    if (from === "profile") {
      try {
        const result = await apiClient.patch(ENDPOINTS.users.me, {
          support_type_ids: selectedSupportIds,
        });
        if (result.success && result.data) {
          dispatch(updateUser(result.data));
          toast.success("Success", "Support areas updated successfully!");
          goBackWithFade();
        } else {
          toast.error("Update Failed", result.message || "Failed to update support areas");
        }
      } catch (error) {
        console.error("[SupportScreen] Error saving support types:", error);
        toast.error("Error", "A network error occurred. Please try again.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const result = await apiClient.patch(ENDPOINTS.users.me, {
      completed_step: 2,
      experience_id: experience_id ? Number(experience_id) : null,
      support_type_ids: selectedSupportIds,
      response_style_ids: tone_id ? [Number(tone_id)] : [],
    });

    if (result.success) {
      navigateWithFade("/onboarding_three", { replace: true });
    } else {
      if (result.status === 401) {
        toast.error("Session Expired", "Please login again.");
        navigateWithFade("/", { replace: true });
      } else {
        toast.error("Update Failed", result.message);
      }
    }

    setIsLoading(false);
  };

  return (
    <View style={styles.container}>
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
                title="Support Needed"
                onLeftPress={() => goBack()}
              />
            ) : (
              <ProgressHeader progress="91%" onBack={() => goBack()} />
            )}

            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
              {/* Header */}
              <Animated.View entering={EntryAnimations.header} style={styles.header}>
                <Text style={styles.titleText}>Where do you need {"\n"}support?</Text>
                <Text style={styles.subtitleText}>Same challenges you’re facing now</Text>
              </Animated.View>

              {/* Support Options & Next Button */}
              {supportOptions.length > 0 ? (
                <Animated.View entering={EntryAnimations.formContainer} style={{ width: "100%" }}>
                  <View style={styles.optionsContainer}>
                    {supportOptions.map((option) => {
                      const isSelected = selectedSupportIds.includes(Number(option.id));
                      return (
                        <TouchableOpacity
                          key={option.id}
                          activeOpacity={0.7}
                          onPress={() => toggleSupport(option.id)}
                          style={[styles.supportOption, isSelected && styles.supportOptionSelected]}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: isSelected }}
                        >
                          <Text
                            style={[
                              styles.supportText,
                              { color: isSelected ? Palette.text : Palette.textSoft },
                            ]}
                          >
                            {option.name}
                          </Text>
                          <View style={[styles.check, isSelected && styles.checkOn]}>
                            {isSelected && (
                              <Feather name="check" size={14} color={Palette.accentInk} />
                            )}
                          </View>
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
    paddingHorizontal: moderateScale(20),
    paddingBottom: hp(5),
  },
  header: {
    alignItems: "center",
    marginBottom: hp(4),
  },
  titleText: {
    fontFamily: FontFamily.regular,
    fontSize: normalize(30),
    lineHeight: normalize(36),
    letterSpacing: -0.4,
    color: Palette.text,
    textAlign: "center",
    marginBottom: hp(1.5),
  },
  subtitleText: {
    fontFamily: Typography.fonts.regular,
    fontSize: Typography.sizes.subtitle,
    color: Palette.textMuted,
    textAlign: "center",
  },
  optionsContainer: {
    width: "100%",
    marginBottom: hp(2),
    gap: moderateScale(10),
  },
  supportOption: {
    width: "100%",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.md,
    paddingHorizontal: moderateScale(18),
    paddingVertical: moderateScale(12),
  },
  supportOptionSelected: {
    borderColor: Palette.accent,
    backgroundColor: Palette.surfaceRaised,
  },
  supportText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: normalize(16),
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: moderateScale(12),
  },
  checkOn: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  nextButton: {},
});
