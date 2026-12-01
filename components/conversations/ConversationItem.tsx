import { type Conversation } from "@/constants/StaticData";
import { FontFamily, Palette } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { forwardRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ConversationItemProps {
  item: Conversation;
  isLast: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

export const ConversationItem = forwardRef<View, ConversationItemProps>(
  ({ item, isLast, onPress, onLongPress }, ref) => {
    return (
      <View ref={ref} style={!isLast && styles.spacing}>
        <TouchableOpacity
          style={styles.row}
          activeOpacity={0.8}
          onPress={onPress}
          onLongPress={onLongPress}
          delayLongPress={250}
          accessibilityRole="button"
          accessibilityHint="Long press to rename or delete"
        >
          <View style={styles.icon}>
            <Feather name="message-circle" size={18} color={Palette.textSoft} />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle} numberOfLines={1} ellipsizeMode="tail">
              {item.title}
            </Text>
            <Text style={styles.itemSubtitle} numberOfLines={1}>
              {item.subtitle}
            </Text>
          </View>
          <Text style={styles.itemTime}>{item.timestamp}</Text>
        </TouchableOpacity>
      </View>
    );
  },
);

ConversationItem.displayName = "ConversationItem";

const styles = StyleSheet.create({
  spacing: {
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 24,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  itemContent: {
    flex: 1,
    gap: 3,
  },
  itemTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  itemTime: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textSubtle,
  },
  itemSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
  },
});
