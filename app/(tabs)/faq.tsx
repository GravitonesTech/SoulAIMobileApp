import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles, accentA } from "@/constants/theme";
import { FaqItem, FaqResponseData } from "@/types/api";
import { apiClient } from "@/utils/api";
import { moderateScale } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

export default function FAQScreen() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    fetchFaqs();
  }, []);

  const fetchFaqs = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<FaqResponseData>(ENDPOINTS.master.getAllFaqs);
      if (response.success && response.data) {
        // Sort FAQs by order
        const sortedFaqs = (response.data.faqs || []).sort((a, b) => a.order - b.order);
        setFaqs(sortedFaqs);
      } else {
        Toast.show({
          type: "error",
          text1: "Failed to load FAQs",
          text2: response.message || "An error occurred",
          position: "bottom",
        });
      }
    } catch (error) {
      console.error("[FAQ] Error fetching FAQs:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to connect to the server",
        position: "bottom",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Toast.show({
      type: "success",
      text1: "Copied to clipboard",
      position: "bottom",
    });
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <AppHeader leftIcon="arrow-left" title="FAQ" />

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Palette.accentFg} />
          </View>
        ) : (
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.intro}>
              <Text style={styles.introTitle}>Questions, answered</Text>
              <Text style={styles.introBody}>Tap a question to see the answer.</Text>
            </View>

            {faqs.map((item) => {
              const isExpanded = expandedId === item.id;
              const sortedAnswers = (item.answers || []).sort((a, b) => a.order - b.order);
              const isList = sortedAnswers.length > 1;

              return (
                <Animated.View
                  layout={LinearTransition}
                  key={item.id}
                  style={[styles.faqItem, isExpanded && styles.faqItemOpen]}
                >
                  <TouchableOpacity
                    style={styles.questionRow}
                    onPress={() => toggleExpand(item.id)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                  >
                    <Text style={styles.questionText}>{item.question}</Text>
                    <View style={[styles.chevron, isExpanded && styles.chevronOpen]}>
                      <Feather
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={isExpanded ? Palette.ink : Palette.textSoft}
                      />
                    </View>
                  </TouchableOpacity>

                  {isExpanded && (
                    <Animated.View
                      entering={FadeIn.duration(200)}
                      exiting={FadeOut.duration(200)}
                      style={styles.answerContainer}
                    >
                      {isList ? (
                        <View style={styles.promptListContainer}>
                          {sortedAnswers.map((ans, aIndex) => (
                            <View key={ans.id} style={styles.promptRow}>
                              <Text style={[styles.answerText, { flex: 1 }]}>
                                {`${aIndex + 1}. ${ans.answer_text}`}
                              </Text>
                              <TouchableOpacity
                                onPress={() => copyToClipboard(ans.answer_text)}
                                style={styles.inlineCopyButton}
                                activeOpacity={0.8}
                                accessibilityRole="button"
                                accessibilityLabel="Copy prompt"
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              >
                                <Feather name="copy" size={14} color={Palette.accentFg} />
                                <Text style={styles.inlineCopyButtonText}>Copy</Text>
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <View>
                          <Text style={styles.answerText}>
                            {sortedAnswers[0]?.answer_text || "No answer available."}
                          </Text>
                        </View>
                      )}
                    </Animated.View>
                  )}
                </Animated.View>
              );
            })}
          </ScrollView>
        )}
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
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.screen,
    paddingTop: Space.sm,
    paddingBottom: moderateScale(40),
    gap: Space.md,
  },
  intro: {
    gap: 4,
    marginBottom: Space.md,
  },
  introTitle: {
    ...TextStyles.display,
    color: Palette.text,
  },
  introBody: {
    ...TextStyles.body,
    color: Palette.textMuted,
  },
  faqItem: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Space.xl,
  },
  faqItemOpen: {
    borderColor: Palette.borderStrong,
  },
  questionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
    paddingVertical: Space.lg,
    gap: Space.md,
  },
  questionText: {
    flex: 1,
    ...TextStyles.heading,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.text,
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  chevronOpen: {
    backgroundColor: Palette.accent,
  },
  answerContainer: {
    paddingBottom: Space.xl,
  },
  answerText: {
    ...TextStyles.bodySmall,
    lineHeight: 22,
    color: Palette.textMuted,
  },
  promptListContainer: {
    gap: Space.sm,
  },
  promptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.surfaceRaised,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Space.md,
  },
  inlineCopyButton: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    paddingHorizontal: Space.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: accentA(0.35),
    gap: Space.xs,
  },
  inlineCopyButtonText: {
    ...TextStyles.micro,
    color: Palette.accentFg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
