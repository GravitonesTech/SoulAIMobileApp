import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { hp, moderateScale, normalize } from "@/utils/responsive";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

export default function CustomerSupportScreen() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    Keyboard.dismiss();

    if (!subject.trim()) {
      toast.error("Validation Error", "Please enter a subject.");
      return;
    }
    if (!description.trim()) {
      toast.error("Validation Error", "Please enter a description of your issue.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulate API call to submit ticket
      await new Promise((resolve) => setTimeout(resolve, 1500));
      toast.success(
        "Ticket Submitted",
        "We have received your request and will get back to you shortly.",
      );
      goBack();
    } catch (err) {
      toast.error("Error", "Failed to submit support ticket. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.content}>
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => goBack()}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                >
                  <Feather name="arrow-left" size={normalize(20)} color={Palette.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Customer Support</Text>
                <View style={styles.headerPlaceholder} />
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                {/* Intro Title */}
                <Text style={styles.introTitle}>How can we help you today?</Text>
                <Text style={styles.introSubtitle}>
                  Please fill out the form below or reach out directly via our contact channels.
                </Text>

                {/* Direct Contact Cards */}
                <View style={styles.contactContainer}>
                  <View style={styles.contactCard}>
                    <View style={styles.contactIcon}>
                      <Feather name="mail" size={normalize(18)} color={Palette.accentFg} />
                    </View>
                    <View style={styles.contactDetails}>
                      <Text style={styles.contactLabel}>Email Us</Text>
                      <Text style={styles.contactValue}>support@soulai.com</Text>
                    </View>
                  </View>

                  <View style={styles.contactCard}>
                    <View style={styles.contactIcon}>
                      <Feather name="phone" size={normalize(18)} color={Palette.accentFg} />
                    </View>
                    <View style={styles.contactDetails}>
                      <Text style={styles.contactLabel}>Call Us</Text>
                      <Text style={styles.contactValue}>+1 (800) 123-4567</Text>
                    </View>
                  </View>
                </View>

                {/* Support Form */}
                <View style={styles.formContainer}>
                  <Text style={styles.formLabel}>Subject</Text>
                  <AppInput
                    placeholder="Brief summary of the issue"
                    value={subject}
                    onChangeText={setSubject}
                    iconName="info"
                    style={styles.inputMargin}
                  />

                  <Text style={styles.formLabel}>Description</Text>
                  <View style={styles.textareaContainer}>
                    <TextInput
                      placeholder="Explain your problem or question in detail..."
                      value={description}
                      onChangeText={setDescription}
                      multiline
                      numberOfLines={6}
                      placeholderTextColor={Palette.textSubtle}
                      style={styles.textarea}
                      textAlignVertical="top"
                    />
                  </View>

                  <AppButton
                    title="Submit Ticket"
                    onPress={handleSubmit}
                    isLoading={isSubmitting}
                    style={styles.submitButton}
                  />
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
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
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(20),
    paddingVertical: moderateScale(12),
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: normalize(18),
    color: Palette.text,
    textAlign: "center",
  },
  headerPlaceholder: {
    width: 44,
  },
  scrollContent: {
    paddingHorizontal: moderateScale(20),
    paddingBottom: hp(4),
  },
  introTitle: {
    fontFamily: FontFamily.regular,
    fontSize: normalize(30),
    lineHeight: normalize(36),
    letterSpacing: -0.4,
    color: Palette.text,
    marginTop: hp(1.5),
    marginBottom: hp(1),
  },
  introSubtitle: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(15),
    color: Palette.textMuted,
    lineHeight: normalize(21),
    marginBottom: hp(3),
  },
  contactContainer: {
    gap: moderateScale(10),
    marginBottom: hp(3),
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.md,
    paddingVertical: moderateScale(12),
    paddingHorizontal: moderateScale(14),
    gap: moderateScale(12),
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  contactDetails: {
    flex: 1,
  },
  contactLabel: {
    fontFamily: FontFamily.medium,
    fontSize: normalize(12),
    color: Palette.textMuted,
  },
  contactValue: {
    fontFamily: FontFamily.semibold,
    fontSize: normalize(15),
    color: Palette.text,
    marginTop: 2,
  },
  formContainer: {
    width: "100%",
  },
  formLabel: {
    fontFamily: FontFamily.semibold,
    fontSize: normalize(14),
    color: Palette.textSoft,
    marginBottom: hp(1),
    marginTop: hp(1.5),
  },
  inputMargin: {
    marginBottom: hp(1.5),
  },
  textareaContainer: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: moderateScale(16),
    paddingVertical: moderateScale(14),
    height: normalize(150),
    marginBottom: hp(3),
  },
  textarea: {
    flex: 1,
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(16),
    color: Palette.text,
    height: "100%",
  },
  submitButton: {
    marginTop: hp(1),
  },
});
