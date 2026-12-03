import { PillButton } from "@/components/soul";
import { AppInput } from "@/components/ui/AppInput";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { AvailabilityDay } from "@/types/therapist";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

interface PersonalInfoStepProps {
  fullName: string;
  setFullName: (val: string) => void;
  phoneNumber: string;
  setPhoneNumber: (val: string) => void;
  /** The number shown is the one saved on the user's profile. */
  phoneFromProfile?: boolean;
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
  phoneFromProfile,
  emailId,
  setEmailId,
  selectedSlot,
  setSelectedSlot,
  notes,
  setNotes,
  availability,
  onContinue,
}) => {
  const [triedContinue, setTriedContinue] = useState(false);
  const phoneError =
    phoneNumber.length === 0
      ? "Add a phone number so your therapist can reach you if the call drops."
      : phoneNumber.length < 10
        ? "Enter a 10-digit phone number."
        : null;
  const initials =
    (fullName || emailId || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <View style={styles.stepContent}>
      {/* Who the booking is for (from your profile) */}
      <View style={styles.forCard}>
        <View style={styles.forAvatar}>
          <Text style={styles.forInitials}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.forLabel}>Booking for</Text>
          <Text style={styles.forName} numberOfLines={1}>
            {fullName || "You"}
          </Text>
          {!!emailId && (
            <Text style={styles.forEmail} numberOfLines={1}>
              {emailId}
            </Text>
          )}
        </View>
      </View>

      {/* Phone */}
      <Text style={styles.label}>Phone number</Text>
      <AppInput
        placeholder="10-digit mobile number"
        value={phoneNumber}
        onChangeText={(text) => setPhoneNumber(text.replace(/\D/g, ""))}
        keyboardType="phone-pad"
        inputStyle={styles.inputField}
        placeholderTextColor={Palette.textSubtle}
        maxLength={10}
      />
      {triedContinue && phoneError ? (
        <Text style={styles.errorText}>{phoneError}</Text>
      ) : (
        <Text style={styles.helpText}>
          {phoneFromProfile
            ? "From your profile. Only shared with your therapist for this session."
            : "Only shared with your therapist. We’ll save it to your profile for next time."}
        </Text>
      )}

      {/* Notes */}
      <Text style={[styles.label, { marginTop: 24 }]}>
        Anything your therapist should know? <Text style={styles.optional}>(optional)</Text>
      </Text>
      <View style={styles.noteContainer}>
        <AppInput
          placeholder="e.g. what you'd like to focus on"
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

      <PillButton
        title="Continue to payment"
        iconRight="arrow-right"
        size="lg"
        fullWidth
        onPress={() => {
          setTriedContinue(true);
          if (!phoneError) onContinue();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  forCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 24,
  },
  forAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentA(0.14),
  },
  forInitials: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.accentFg },
  forLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textMuted },
  forName: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  forEmail: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  label: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text, marginBottom: 8 },
  optional: { fontFamily: FontFamily.regular, color: Palette.textMuted },
  helpText: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted, marginTop: 6 },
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
    marginTop: 6,
    marginLeft: 0,
  },
});
