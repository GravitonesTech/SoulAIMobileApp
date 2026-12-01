import { PillButton } from "@/components/soul";
import { FontFamily, Palette, Radius, TextStyles } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import React, { useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export interface FilterState {
  therapy: string;
  availability: string;
  experience: number;
  rating: string;
}

interface TherapistFilterModalProps {
  visible: boolean;
  onClose: () => void;
  activeFilters: FilterState;
  onApply: (filters: FilterState) => void;
  therapyOptions: string[];
}

export const TherapistFilterModal = ({
  visible,
  onClose,
  activeFilters,
  onApply,
  therapyOptions,
}: TherapistFilterModalProps) => {
  const [tempFilters, setTempFilters] = useState<FilterState>(activeFilters);

  // Option Picker Modal State
  const [pickerConfig, setPickerConfig] = useState<{
    visible: boolean;
    title: string;
    options: string[];
    selectedValue: string;
    onSelect: (value: string) => void;
  } | null>(null);

  // Sync tempFilters when modal becomes visible
  useEffect(() => {
    if (visible) {
      setTempFilters(activeFilters);
    }
  }, [visible, activeFilters]);

  const AVAILABILITY_OPTIONS = [
    "Any time",
    "10 AM - 12 PM",
    "12 PM - 2 PM",
    "2 PM - 4 PM",
    "4 PM - 6 PM",
    "6 PM - 8 PM",
  ];

  const RATING_OPTIONS = [
    "Any rating",
    "5.0",
    "4.0 or above",
    "3.0 or above",
    "2.0 or above",
    "1.0 or above",
  ];

  const handleApply = () => {
    onApply(tempFilters);
  };

  const handleClearAll = () => {
    setTempFilters({
      therapy: "All Therapy Types",
      availability: "Any time",
      experience: 1,
      rating: "Any rating",
    });
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.filterContainer}>
          <SafeAreaView style={styles.filterSafeArea} edges={["top", "bottom"]}>
            {/* Header */}
            <View style={styles.filterHeader}>
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.7}
                hitSlop={12}
                accessibilityRole="button"
              >
                <Text style={styles.cancelTextBtn}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.filterTitle}>Filter</Text>
              <TouchableOpacity
                onPress={handleClearAll}
                activeOpacity={0.7}
                hitSlop={12}
                accessibilityRole="button"
              >
                <Text style={styles.clearTextBtn}>Clear All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.filterScrollContent}
            >
              {/* Therapy Filter */}
              <View style={styles.filterFieldContainer}>
                <Text style={styles.filterFieldLabel}>THERAPY</Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  activeOpacity={0.8}
                  onPress={() =>
                    setPickerConfig({
                      visible: true,
                      title: "Select Therapy Type",
                      options: therapyOptions,
                      selectedValue: tempFilters.therapy,
                      onSelect: (val) => setTempFilters((prev) => ({ ...prev, therapy: val })),
                    })
                  }
                >
                  <Text style={styles.dropdownValueText}>{tempFilters.therapy}</Text>
                  <Feather name="chevron-down" size={20} color={Palette.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Availability Filter */}
              <View style={styles.filterFieldContainer}>
                <Text style={styles.filterFieldLabel}>AVAILABILITY</Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  activeOpacity={0.8}
                  onPress={() =>
                    setPickerConfig({
                      visible: true,
                      title: "Select Availability",
                      options: AVAILABILITY_OPTIONS,
                      selectedValue: tempFilters.availability,
                      onSelect: (val) => setTempFilters((prev) => ({ ...prev, availability: val })),
                    })
                  }
                >
                  <Text style={styles.dropdownValueText}>{tempFilters.availability}</Text>
                  <Feather name="chevron-down" size={20} color={Palette.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Experience Level Filter */}
              <View style={styles.filterFieldContainer}>
                <Text style={styles.filterFieldLabel}>EXPERIENCE LEVEL</Text>
                <View style={styles.sliderContainer}>
                  <Slider
                    minimumValue={1}
                    maximumValue={10}
                    step={1}
                    value={tempFilters.experience}
                    onValueChange={(val) =>
                      setTempFilters((prev) => ({ ...prev, experience: val }))
                    }
                    minimumTrackTintColor={Palette.accent}
                    maximumTrackTintColor={Palette.borderStrong}
                    thumbTintColor={Palette.accent}
                    style={styles.slider}
                  />
                  <View style={styles.sliderLabelsRow}>
                    <Text style={styles.sliderLimitText}>1 year</Text>
                    <Text style={styles.sliderValueMiddle}>
                      {tempFilters.experience} {tempFilters.experience === 1 ? "year" : "years"}
                    </Text>
                    <Text style={styles.sliderLimitText}>10 years</Text>
                  </View>
                </View>
              </View>

              {/* Rating Filter */}
              <View style={styles.filterFieldContainer}>
                <Text style={styles.filterFieldLabel}>RATING</Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  activeOpacity={0.8}
                  onPress={() =>
                    setPickerConfig({
                      visible: true,
                      title: "Select Minimum Rating",
                      options: RATING_OPTIONS,
                      selectedValue: tempFilters.rating,
                      onSelect: (val) => setTempFilters((prev) => ({ ...prev, rating: val })),
                    })
                  }
                >
                  <Text style={styles.dropdownValueText}>{tempFilters.rating}</Text>
                  <Feather name="chevron-down" size={20} color={Palette.textMuted} />
                </TouchableOpacity>
              </View>
            </ScrollView>

            {/* Apply Filter Button */}
            <View style={styles.applyBar}>
              <PillButton
                title="Apply filters"
                icon="check"
                size="lg"
                fullWidth
                onPress={handleApply}
              />
            </View>
          </SafeAreaView>
        </View>
      </Modal>

      {/* OPTION PICKER BOTTOM SHEET */}
      {pickerConfig && (
        <Modal
          visible={pickerConfig.visible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setPickerConfig(null)}
        >
          <TouchableWithoutFeedback onPress={() => setPickerConfig(null)}>
            <View style={styles.pickerBackdrop}>
              <TouchableWithoutFeedback>
                <View style={styles.pickerContent}>
                  <View style={styles.pickerHeader}>
                    <Text style={styles.pickerTitle}>{pickerConfig.title}</Text>
                    <TouchableOpacity
                      onPress={() => setPickerConfig(null)}
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel="Close"
                    >
                      <Feather name="x" size={20} color={Palette.textMuted} />
                    </TouchableOpacity>
                  </View>
                  <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                    {pickerConfig.options.map((option) => {
                      const isSelected = option === pickerConfig.selectedValue;
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.pickerOption, isSelected && styles.pickerOptionSelected]}
                          onPress={() => {
                            pickerConfig.onSelect(option);
                            setPickerConfig(null);
                          }}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              isSelected && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {option}
                          </Text>
                          {isSelected && <Feather name="check" size={18} color={Palette.accentFg} />}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  filterContainer: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  filterSafeArea: {
    flex: 1,
  },
  filterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    minHeight: 56,
    marginBottom: 12,
  },
  filterTitle: {
    ...TextStyles.title,
    color: Palette.text,
  },
  cancelTextBtn: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.textMuted,
  },
  clearTextBtn: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.accentFg,
  },
  filterScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 24,
  },
  filterFieldContainer: {
    gap: 10,
  },
  filterFieldLabel: {
    ...TextStyles.caption,
    color: Palette.textMuted,
  },
  dropdownSelector: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 52,
    paddingHorizontal: 20,
  },
  dropdownValueText: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.text,
  },
  sliderContainer: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  slider: {
    width: "100%",
    height: 36,
  },
  sliderLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sliderLimitText: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textSubtle,
  },
  sliderValueMiddle: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.accentFg,
  },
  applyBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  pickerContent: {
    backgroundColor: Palette.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    maxHeight: "60%",
    paddingBottom: 32,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  pickerTitle: {
    ...TextStyles.h2,
    color: Palette.text,
  },
  pickerScroll: {
    paddingHorizontal: 24,
    marginTop: 8,
  },
  pickerOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  pickerOptionSelected: {},
  pickerOptionText: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: Palette.textSoft,
  },
  pickerOptionTextSelected: {
    fontFamily: FontFamily.semibold,
    color: Palette.accentFg,
  },
});
