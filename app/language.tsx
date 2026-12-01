import { EntryAnimations } from "@/constants/Animations";
import { TopGlow } from "@/components/soul";
import { AppButton } from "@/components/ui/AppButton";
import { Palette } from "@/constants/theme";
import { ProgressHeader } from "@/components/ui/ProgressHeader";
import { LANGUAGES } from "@/constants/StaticData";
import { Typography } from "@/constants/Typography";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { useFadeTransition } from "@/hooks/useFadeTransition";
import { useRouter } from "expo-router";
import { useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LanguageScreen() {
  const router = useRouter();
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const { animatedStyle, navigateWithFade } = useFadeTransition(200);

  return (
    <View style={styles.container}>
      <TopGlow height={280} />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <SafeAreaView style={styles.safeArea}>
          <ProgressHeader progress="13%" onBack={() => BackHandler.exitApp()} />

          <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
            {/* Header */}
            <Animated.View entering={EntryAnimations.header} style={styles.header}>
              <Text style={styles.titleText}>Choose your{"\n"}preferred language</Text>
              <Text style={styles.subtitleText}>Customize the app experience</Text>
            </Animated.View>

            {/* Language Options & Next Button */}
            <Animated.View entering={EntryAnimations.formContainer} style={{ width: "100%" }}>
              <View style={styles.optionsContainer}>
                {LANGUAGES.map((lang) => {
                  const isSelected = selectedLanguage === lang;
                  return (
                    <TouchableOpacity
                      key={lang}
                      activeOpacity={0.8}
                      onPress={() => setSelectedLanguage(lang)}
                      style={[styles.languageOption, isSelected && styles.languageOptionSelected]}
                    >
                      <Text
                        style={[
                          styles.languageText,
                          { color: isSelected ? Palette.accentInk : Palette.text },
                        ]}
                      >
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Next Button */}
              <AppButton
                title="Next"
                style={styles.nextButton}
                onPress={() => {
                  if (!selectedLanguage) {
                    toast.error("Error", "Please select your preferred language");
                    return;
                  }
                  navigateWithFade({
                    pathname: "/userdetailinput",
                    params: { language: selectedLanguage },
                  } as any);
                }}
              />
            </Animated.View>
          </ScrollView>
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
