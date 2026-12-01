import { FontFamily, Palette } from "@/constants/theme";
import { moderateScale } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ContextMenuModalProps {
  visible: boolean;
  anchor: { top: number; left: number };
  onClose: () => void;
  onRename: () => void;
  onDelete: () => void;
}

export function ContextMenuModal({
  visible,
  anchor,
  onClose,
  onRename,
  onDelete,
}: ContextMenuModalProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.menuBackdrop} onPress={onClose}>
        <View style={styles.menuLayer} pointerEvents="box-none">
          <Pressable
            style={[styles.contextMenu, { top: anchor.top, left: anchor.left }]}
            onPress={() => {}}
          >
            <TouchableOpacity
              style={styles.menuAction}
              activeOpacity={0.7}
              onPress={onRename}
              accessibilityRole="button"
            >
              <Feather name="edit-2" size={18} color={Palette.text} />
              <Text style={styles.menuActionText}>Rename</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity
              style={styles.menuAction}
              activeOpacity={0.7}
              onPress={onDelete}
              accessibilityRole="button"
            >
              <Feather name="trash-2" size={18} color={Palette.danger} />
              <Text style={[styles.menuActionText, styles.deleteText]}>Delete</Text>
            </TouchableOpacity>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  menuLayer: {
    flex: 1,
  },
  contextMenu: {
    position: "absolute",
    // Width must match the menuW used for positioning in conversations.tsx
    width: moderateScale(240),
    backgroundColor: Palette.surfaceRaised,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingVertical: 10,
  },
  menuAction: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  menuActionText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.text,
  },
  deleteText: {
    color: Palette.danger,
  },
  menuDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: Palette.border,
  },
});
