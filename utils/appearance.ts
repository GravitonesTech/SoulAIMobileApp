/**
 * Appearance (theme) switching. Styles are built from the palette chosen at launch, so a
 * change is applied by saving the choice and reloading the JS app (~1s).
 */
import { APPEARANCE_KEY, isDark, ThemeMode, themeMode } from "@/constants/theme";
import * as SecureStore from "expo-secure-store";
import { Appearance, DevSettings } from "react-native";

function reloadApp(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RNRestart = require("react-native-restart").default;
    if (RNRestart?.restart) {
      RNRestart.restart();
      return true;
    }
  } catch {}
  if (__DEV__) {
    DevSettings.reload();
    return true;
  }
  return false; // caller tells the user to reopen the app
}

export const appearance = {
  mode: themeMode,
  isDark,
  /** Save the choice and reload. Returns false if the app must be reopened manually. */
  set(mode: ThemeMode): boolean {
    try {
      SecureStore.setItem(APPEARANCE_KEY, mode);
    } catch {}
    return reloadApp();
  },
  /** In "system" mode, follow the phone when its light/dark setting changes. */
  followSystem() {
    if (themeMode !== "system") return () => {};
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      const nowDark = colorScheme !== "light";
      if (nowDark !== isDark) reloadApp();
    });
    return () => sub.remove();
  },
};
