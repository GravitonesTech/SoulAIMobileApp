import { PillButton } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { store } from "@/store";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearConfirmation, setConfirmation } from "@/store/slices/confirmationSlice";
import { Feather } from "@expo/vector-icons";
import React, { useCallback } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";

let confirmationCallback: (() => void) | undefined;
let cancelCallback: (() => void) | undefined;

export const AppConfirmation = () => {
  const dispatch = useAppDispatch();
  const { visible, title, message, cancelLabel, confirmLabel } = useAppSelector(
    (state) => state.confirmation,
  );

  const hideConfirmation = useCallback(() => {
    dispatch(clearConfirmation());
  }, [dispatch]);

  // Presentation only: destructive-sounding actions get the danger treatment.
  const isDestructive = /delete|remove|log\s?out|sign\s?out/i.test(
    `${confirmLabel ?? ""} ${title ?? ""}`,
  );

  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.confirmationCard} accessibilityViewIsModal>
          <View
            style={[
              styles.iconContainer,
              isDestructive
                ? { backgroundColor: Palette.sosBg, borderColor: Palette.sosBorder }
                : null,
            ]}
          >
            <Feather
              name={isDestructive ? "alert-triangle" : "help-circle"}
              size={28}
              color={isDestructive ? Palette.sos : Palette.accent}
            />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonContainer}>
            <PillButton
              title={cancelLabel ?? "Cancel"}
              variant="ghost"
              style={styles.button}
              onPress={() => {
                cancelCallback?.();
                hideConfirmation();
              }}
            />
            <PillButton
              title={confirmLabel ?? "Confirm"}
              variant={isDestructive ? "danger" : "primary"}
              style={styles.button}
              onPress={() => {
                confirmationCallback?.();
                hideConfirmation();
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export const showConfirmationGlobal = (
  title: string,
  message: string,
  onConfirm?: () => void,
  options?: { cancelLabel?: string; confirmLabel?: string; onCancel?: () => void },
) => {
  confirmationCallback = onConfirm;
  cancelCallback = options?.onCancel;
  store.dispatch(
    setConfirmation({
      title,
      message,
      cancelLabel: options?.cancelLabel,
      confirmLabel: options?.confirmLabel,
    }),
  );
};

export const useAppConfirmation = () => {
  const dispatch = useAppDispatch();

  const showConfirmation = useCallback(
    (
      title: string,
      message: string,
      onConfirm?: () => void,
      options?: { cancelLabel?: string; confirmLabel?: string; onCancel?: () => void },
    ) => {
      confirmationCallback = onConfirm;
      cancelCallback = options?.onCancel;
      dispatch(
        setConfirmation({
          title,
          message,
          cancelLabel: options?.cancelLabel,
          confirmLabel: options?.confirmLabel,
        }),
      );
    },
    [dispatch],
  );

  const hideConfirmation = useCallback(() => {
    dispatch(clearConfirmation());
  }, [dispatch]);

  return { showConfirmation, hideConfirmation };
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  confirmationCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    borderRadius: Radius.lg,
    padding: 24,
    alignItems: "center",
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  title: {
    fontFamily: FontFamily.regular,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
    color: Palette.text,
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
  },
  buttonContainer: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  button: {
    flex: 1,
    paddingHorizontal: 12,
  },
});
