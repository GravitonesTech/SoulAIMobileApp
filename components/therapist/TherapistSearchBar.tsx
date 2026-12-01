import { IconButton } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

interface TherapistSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  isFocused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
  showClear: boolean;
  onClear: () => void;
  onFilterPress?: () => void;
}

export const TherapistSearchBar = ({
  value,
  onChangeText,
  isFocused,
  onFocus,
  onBlur,
  onSubmit,
  showClear,
  onClear,
  onFilterPress,
}: TherapistSearchBarProps) => {
  return (
    <View style={styles.searchSection}>
      <View style={[styles.searchBar, isFocused && styles.searchBarActive]}>
        <Feather name="search" size={18} color={Palette.textMuted} />
        <TextInput
          placeholder="Search therapists"
          placeholderTextColor={Palette.textSubtle}
          selectionColor={Palette.accent}
          accessibilityLabel="Search therapists"
          style={styles.searchInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
        />
        {showClear && (
          <Pressable
            onPress={onClear}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Feather name="x" size={18} color={Palette.textMuted} />
          </Pressable>
        )}
      </View>
      {onFilterPress ? (
        <IconButton
          icon="sliders"
          size={52}
          accessibilityLabel="Filter therapists"
          onPress={onFilterPress}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  searchSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchBar: {
    flex: 1,
    height: 52,
    backgroundColor: Palette.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
  },
  searchBarActive: {
    borderColor: Palette.accent,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: Palette.text,
  },
});
