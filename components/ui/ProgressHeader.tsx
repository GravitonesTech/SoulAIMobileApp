import { Palette, fgA } from "@/constants/theme";
import { moderateScale, normalize, wp } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import { DimensionValue, Platform, StyleSheet, TouchableOpacity, View } from "react-native";

interface ProgressHeaderProps {
  /**
   * Progress value as a percentage (e.g., "13%" or 13)
   */
  progress?: string | number;
  /**
   * Callback function when back button is pressed
   */
  onBack: () => void;
  /**
   * Whether to hide the progress track entirely
   */
  hideProgress?: boolean;
}

export const ProgressHeader = ({ progress, onBack, hideProgress = false }: ProgressHeaderProps) => {
  return (
    <View style={styles.topNavContainer}>
      <TouchableOpacity
        onPress={onBack}
        style={styles.backButton}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Feather name="arrow-left" size={normalize(20)} color={Palette.text} />
      </TouchableOpacity>
      {!hideProgress && progress && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: (typeof progress === "number" ? `${progress}%` : progress) as DimensionValue,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  topNavContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: moderateScale(20),
    paddingTop: Platform.OS === "android" ? moderateScale(36) : moderateScale(16),
    paddingBottom: moderateScale(24),
    width: "100%",
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginRight: wp(4),
  },
  progressTrack: {
    flex: 1,
    height: normalize(6),
    backgroundColor: fgA(0.12),
    borderRadius: normalize(3),
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: Palette.accent,
    borderRadius: normalize(10),
  },
});
