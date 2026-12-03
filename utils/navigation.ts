import { router } from "expo-router";

/**
 * Go back if there is a screen to go back to; otherwise go to a sensible place (Home).
 * Screens can be opened directly (tab, notification, deep link), so a plain router.back()
 * may have nothing to pop — which does nothing in release and shows a GO_BACK warning in dev.
 */
export function goBack(fallback: string = "/today") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as any);
}
