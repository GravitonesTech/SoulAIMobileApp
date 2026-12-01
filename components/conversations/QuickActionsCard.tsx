import { CONVERSATIONS_QUICK_ACTIONS } from "@/constants/StaticData";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export function QuickActionsCard() {
  const router = useRouter();
  const quickActions = CONVERSATIONS_QUICK_ACTIONS;

  return (
    <View style={styles.quickActionsCard}>
      {quickActions.map((action, index) => {
        const isSos = action.id === "sos";
        return (
          <TouchableOpacity
            key={action.id}
            style={[styles.quickActionRow, index === quickActions.length - 1 && styles.noBorder]}
            activeOpacity={0.7}
            onPress={() => action.route && router.push(action.route as any)}
            accessibilityRole="button"
          >
            <View style={styles.quickActionLeft}>
              <View style={[styles.iconWrap, isSos && styles.iconWrapSos]}>
                <Feather
                  name={action.icon as any}
                  size={17}
                  color={isSos ? Palette.sos : Palette.textSoft}
                />
              </View>
              <Text style={[styles.quickActionText, isSos && styles.sosActionText]}>
                {action.label}
              </Text>
            </View>
            <Feather
              name="chevron-right"
              size={18}
              color={isSos ? Palette.sos : Palette.textSubtle}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  quickActionsCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  quickActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 60,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.border,
  },
  noBorder: {
    borderBottomWidth: 0,
  },
  quickActionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapSos: {
    backgroundColor: Palette.sosBg,
  },
  quickActionText: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.text,
  },
  sosActionText: {
    color: Palette.sosText,
  },
});
