import { FontFamily, Palette, Radius } from "@/constants/theme";
import { hp } from "@/utils/responsive";
import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface RenameModalProps {
  visible: boolean;
  value: string;
  onChangeText: (text: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function RenameModal({ visible, value, onChangeText, onClose, onSave }: RenameModalProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.menuBackdrop} onPress={onClose}>
        <Pressable style={styles.renameCard} onPress={() => {}}>
          <Text style={styles.renameTitle}>Rename conversation</Text>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder="Enter a new name"
            placeholderTextColor={Palette.textSubtle}
            selectionColor={Palette.accent}
            style={styles.renameInput}
            autoFocus
          />
          <View style={styles.renameButtons}>
            <TouchableOpacity
              style={[styles.renameBtn, styles.renameBtnSecondary]}
              activeOpacity={0.7}
              onPress={onClose}
            >
              <Text style={[styles.renameBtnText, styles.renameBtnTextSecondary]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.renameBtn, styles.renameBtnPrimary]}
              activeOpacity={0.7}
              onPress={onSave}
            >
              <Text style={styles.renameBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  renameCard: {
    marginHorizontal: 20,
    marginTop: hp(27),
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    padding: 20,
  },
  renameTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 20,
    color: Palette.text,
    marginBottom: 14,
  },
  renameInput: {
    height: 52,
    borderRadius: Radius.pill,
    paddingHorizontal: 20,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: Palette.text,
  },
  renameButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 18,
  },
  renameBtn: {
    height: 48,
    paddingHorizontal: 22,
    borderRadius: Radius.pill,
    minWidth: 96,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  renameBtnPrimary: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  renameBtnSecondary: {
    backgroundColor: Palette.surface,
    borderColor: Palette.borderStrong,
  },
  renameBtnText: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.ink,
  },
  renameBtnTextSecondary: {
    color: Palette.text,
  },
});
