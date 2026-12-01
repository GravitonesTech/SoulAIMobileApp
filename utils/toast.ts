import Toast from "react-native-toast-message";

/**
 * Status messages appear as a compact snackbar near the bottom (above the tab bar and bottom
 * action buttons); push notifications received in the foreground appear as a top banner.
 * Design lives in components/ToastConfig.tsx.
 */
const BOTTOM_OFFSET = 118; // clears the floating tab bar and bottom CTAs like "Book Session"

function show(type: "success" | "error" | "info", title: string, message?: string, ms = 3200) {
  Toast.show({
    type,
    text1: title,
    text2: message,
    position: "bottom",
    bottomOffset: BOTTOM_OFFSET,
    visibilityTime: ms,
    autoHide: true,
  });
}

export const toast = {
  success: (title: string, message?: string) => show("success", title, message),
  error: (title: string, message?: string) => {
    console.log(`🔴 [Toast Error] Title: "${title}" | Message: "${message || ""}"`);
    show("error", title, message, 4200); // errors stay a little longer
  },
  info: (title: string, message?: string) => show("info", title, message),
  inAppNotification: (title: string, message: string, onPress: () => void) => {
    Toast.show({
      type: "inAppNotification",
      text1: title,
      text2: message,
      position: "top",
      visibilityTime: 5000,
      autoHide: true,
      topOffset: 54,
      props: { onPress },
    });
  },
};
