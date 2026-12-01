import { Palette } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { normalize } from "@/utils/responsive";
import React from "react";
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from "react-native";

export interface AppButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: "primary" | "social";
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  isLoading?: boolean;
}

export const AppButton = ({
  title,
  variant = "primary",
  icon,
  style,
  textStyle,
  onPress,
  isLoading,
  disabled,
  ...props
}: AppButtonProps) => {
  const isSocial = variant === "social";
  const buttonDisabled = disabled || isLoading;

  const renderContent = () => {
    if (isLoading) {
      return <ActivityIndicator color={Palette.ink} />;
    }

    return (
      <>
        {icon &&
          React.cloneElement(icon as React.ReactElement<any>, {
            style: [styles.icon, (icon as React.ReactElement<any>).props.style],
          })}
        <Text
          style={[styles.baseText, isSocial ? styles.socialText : styles.primaryText, textStyle]}
        >
          {title}
        </Text>
      </>
    );
  };

  if (variant === "primary") {
    return (
      <TouchableOpacity
        {...props}
        style={[styles.baseButton, styles.primaryButton, buttonDisabled && { opacity: 0.55 }, style]}
        activeOpacity={0.8}
        onPress={onPress}
        disabled={buttonDisabled}
      >
        {renderContent()}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      {...props}
      style={[styles.baseButton, isSocial ? styles.socialButton : styles.primaryButton, style]}
      activeOpacity={0.8}
      onPress={onPress}
      disabled={buttonDisabled}
    >
      {renderContent()}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  baseButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: normalize(14),
    paddingHorizontal: normalize(16),
    height: normalize(52),
    width: "100%",
    borderRadius: 999,
    overflow: "hidden",
  },
  primaryButton: {
    backgroundColor: Palette.accent,
  },
  socialButton: {
    backgroundColor: Palette.mist,
  },
  icon: {
    position: "absolute",
    left: normalize(24), // Put icon on the left edge as shown in Apple/Google buttons
  },
  baseText: {
    fontFamily: Typography.fonts.semibold,
    fontSize: normalize(16),
  },
  primaryText: {
    color: Palette.ink,
  },
  socialText: {
    color: Palette.ink,
  },
});
