import { AvailabilitySlots } from "@/components/therapist/AvailabilitySlots";
import { PillButton, SText } from "@/components/soul";
import { AppInput } from "@/components/ui/AppInput";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { AvailabilityDay } from "@/types/therapist";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface PersonalInfoStepProps {
  fullName: string;
  setFullName: (val: string) => void;
  phoneNumber: string;
  setPhoneNumber: (val: string) => void;
  emailId: string;
  setEmailId: (val: string) => void;
  selectedSlot: { day: string; slot: string; date?: string } | null;
  setSelectedSlot: (slot: { day: string; slot: string; date?: string } | null) => void;
  notes: string;
  setNotes: (val: string) => void;
  availability?: AvailabilityDay[];
  onContinue: () => void;
}

export const PersonalInfoStep: React.FC<PersonalInfoStepProps> = ({
  fullName,
  setFullName,
  phoneNumber,
  setPhoneNumber,
  emailId,
  setEmailId,
  selectedSlot,
  setSelectedSlot,
  notes,
  setNotes,
  availability,
  onContinue,
}) => {
  return (
    <View style={styles.stepContent}>
      {/* Identification Section */}
      <SText variant="h2" style={styles.sectionTitle}>
        Your details
      </SText>
      <View style={styles.inputsGroup}>
        <AppInput
          placeholder="Full Name"
          value={fullName}
          onChangeText={setFullName}
          inputStyle={styles.inputField}
          placeholderTextColor={Palette.textSubtle}
          editable={false}
          style={styles.disabledInput}
        />
        <AppInput
          placeholder="Email ID"
          value={emailId}
          onChangeText={setEmailId}
          keyboardType="email-address"
          autoCapitalize="none"
          inputStyle={styles.inputField}
          placeholderTextColor={Palette.textSubtle}
          editable={false}
          style={styles.disabledInput}
        />
        <AppInput
          placeholder="Phone Number"
          value={phoneNumber}
          onChangeText={(text) => setPhoneNumber(text.replace(/\D/g, ""))}
          keyboardType="phone-pad"
          inputStyle={styles.inputField}
          placeholderTextColor={Palette.textSubtle}
          maxLength={10}
        />
        {phoneNumber.length === 0 ? (
          <Text style={styles.errorText}>Phone number is required</Text>
        ) : phoneNumber.length < 10 ? (
          <Text style={styles.errorText}>Phone number should be minimum 10 digits</Text>
        ) : null}
      </View>

      {/* Session Slots Selector */}
      <View style={styles.slotsSection}>
        <AvailabilitySlots
          availability={availability}
          selectedSlot={selectedSlot}
          onChangeSlot={setSelectedSlot}
        />
      </View>

      {/* Notes Input */}
      <SText variant="h2" style={styles.sectionTitle}>
        Notes for your therapist{" "}
        <SText variant="body" color={Palette.textMuted}>
          (optional)
        </SText>
      </SText>
      <View style={styles.noteContainer}>
        <AppInput
          placeholder="Describe any specifics you want the therapist to know..."
          value={notes}
          onChangeText={(text) => {
            if (text.length <= 300) setNotes(text);
          }}
          multiline
          maxLength={300}
          style={styles.noteInputWrapper}
          inputStyle={styles.noteInput}
          placeholderTextColor={Palette.textSubtle}
        />
        <View style={styles.noteFooter}>
          <Text style={styles.charCount}>{notes.length}/300</Text>
        </View>
      </View>

      {/* Submit Action */}
      <PillButton
        title="Continue to payment"
        iconRight="arrow-right"
        size="lg"
        fullWidth
        onPress={onContinue}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  stepContent: {
    width: "100%",
  },
  sectionTitle: {
    marginBottom: 12,
  },
  inputsGroup: {
    gap: 10,
    marginBottom: 28,
  },
  inputField: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
  },
  disabledInput: {
    backgroundColor: Palette.surfaceRaised,
    borderColor: Palette.border,
    opacity: 0.7,
  },
  slotsSection: {
    marginBottom: 0,
  },
  noteContainer: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    padding: 16,
    marginBottom: 28,
  },
  noteInputWrapper: {
    backgroundColor: "transparent",
    borderWidth: 0,
    borderRadius: 0,
    height: 110,
    paddingHorizontal: 0,
  },
  noteInput: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 21,
    textAlignVertical: "top",
    height: "100%",
  },
  noteFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 8,
    marginTop: 8,
  },
  charCount: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textSubtle,
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.danger,
    marginTop: -2,
    marginLeft: 18,
  },
});
