import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { useAppSelector } from "@/store/hooks";
import { moderateScale, normalize, wp } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, { SlideInRight } from "react-native-reanimated";
import { UserAvatar } from "./UserAvatar";
import { goBack } from "@/utils/navigation";

interface AppHeaderProps {
  leftIcon?: keyof typeof Feather.glyphMap;
  onLeftPress?: () => void;
  title?: string;
  titleColor?: string;
  iconColor?: string;
  showBadge?: boolean;
  showAvatar?: boolean;
  onAvatarPress?: () => void;
  onNewChatPress?: () => void;
  isNewChatDisabled?: boolean;
  rightContent?: React.ReactNode;
  animateTitle?: boolean;
  /** Makes the title tappable (e.g. to switch the chat approach); shows a small chevron. */
  onTitlePress?: () => void;
}

export const AppHeader = ({
  leftIcon = "arrow-left",
  onLeftPress,
  title,
  titleColor = Palette.text,
  iconColor = Palette.text,
  showBadge = false,
  showAvatar = true,
  onAvatarPress,
  onNewChatPress,
  isNewChatDisabled = false,
  rightContent,
  animateTitle = false,
  onTitlePress,
}: AppHeaderProps) => {
  const router = useRouter();
  const navigation = useNavigation();
  const user = useAppSelector((state) => state.auth.user);

  const handleLeftPress = () => {
    if (onLeftPress) {
      onLeftPress();
    } else {
      goBack();
    }
  };

  const handleAvatarPress = () => {
    if (onAvatarPress) {
      onAvatarPress();
    } else {
      router.push("/profile");
    }
  };

  return (
    <View style={styles.headerContainer}>
      <TouchableOpacity
        onPress={handleLeftPress}
        style={styles.iconButton}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={leftIcon === "arrow-left" ? "Go back" : "Menu"}
      >
        <Feather name={leftIcon} size={normalize(20)} color={iconColor} />
      </TouchableOpacity>

      <View style={styles.middleContainer}>
        {title ? (
          <Animated.View
            key={title}
            entering={animateTitle ? SlideInRight.duration(600) : undefined}
            style={styles.animatedTitleContainer}
          >
            {showBadge ? (
              <TouchableOpacity
                disabled={!onTitlePress}
                onPress={onTitlePress}
                activeOpacity={0.75}
                accessibilityRole={onTitlePress ? "button" : undefined}
                accessibilityLabel={onTitlePress ? `${title}. Change approach` : undefined}
                style={[styles.badge, { flexShrink: 1, maxWidth: wp(60), flexDirection: "row", alignItems: "center", gap: 6 }]}
              >
                <Text style={styles.badgeText} numberOfLines={1} ellipsizeMode="tail">
                  {title}
                </Text>
                {onTitlePress && <Feather name="chevron-down" size={normalize(14)} color={Palette.textMuted} />}
              </TouchableOpacity>
            ) : (
              <Text
                style={[styles.headerTitle, { color: titleColor, flexShrink: 1, maxWidth: wp(60) }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {title}
              </Text>
            )}
          </Animated.View>
        ) : null}
      </View>

      <View style={styles.rightSide}>
        {onNewChatPress && (
          <Animated.View entering={animateTitle ? SlideInRight.duration(600) : undefined}>
            <TouchableOpacity
              onPress={onNewChatPress}
              style={[styles.newChatButton, isNewChatDisabled && { opacity: 0.6 }]}
              activeOpacity={0.8}
              disabled={isNewChatDisabled}
            >
              <View style={styles.plusIconCircle}>
                <Feather name="plus" size={normalize(16)} color={Palette.ink} />
              </View>
              <Text style={styles.newChatText}>New chat</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {rightContent ? (
          <View style={styles.rightContentContainer}>{rightContent}</View>
        ) : showAvatar ? (
          <TouchableOpacity onPress={handleAvatarPress}>
            <UserAvatar size={normalize(38)} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(20),
    paddingVertical: moderateScale(15),
    backgroundColor: "transparent",
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  middleContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  animatedTitleContainer: {
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  headerTitle: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(18),
    lineHeight: normalize(38),
    color: Palette.text,
    textAlign: "center",
  },
  badge: {
    paddingHorizontal: moderateScale(15),
    paddingVertical: moderateScale(8),
    borderRadius: normalize(20),
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(14),
    color: Palette.textSoft,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  rightSide: {
    flexDirection: "row",
    alignItems: "center",
  },
  newChatButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.accent,
    paddingVertical: moderateScale(6),
    paddingLeft: moderateScale(6),
    paddingRight: moderateScale(16),
    borderRadius: normalize(25),
    marginRight: moderateScale(10),
  },
  plusIconCircle: {
    width: normalize(28),
    height: normalize(28),
    borderRadius: normalize(14),
    backgroundColor: "rgba(0,0,0,0.12)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: moderateScale(8),
  },
  newChatText: {
    fontFamily: Typography.fonts.medium,
    fontSize: normalize(14),
    color: Palette.ink,
  },
  rightContentContainer: {
    width: moderateScale(40),
    alignItems: "flex-end",
    justifyContent: "center",
  },
});
