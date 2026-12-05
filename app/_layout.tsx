import "@/utils/polyfills";
import GlobalBackHandler from "@/components/GlobalBackHandler";
import { toastConfig } from "@/components/ToastConfig";
import { ReminderAlarm } from "@/components/ReminderAlarm";
import { ConfigGate } from "@/components/ConfigGate";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { Palette , isDark } from "@/constants/theme";
import { AppActionSheet } from "@/hooks/useAppActionSheet";
import { AppConfirmation } from "@/hooks/useAppConfirmation";
import { store } from "@/store";
import { NotificationService } from "@/utils/notificationService";
import { startOpenTracking } from "@/utils/notifEngine";
import {
  Urbanist_300Light,
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  useFonts,
} from "@expo-google-fonts/urbanist";
import { setAudioModeAsync } from "expo-audio";
import { DarkTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { appearance } from "@/utils/appearance";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import Toast from "react-native-toast-message";
import { Provider } from "react-redux";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const SoulTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Palette.accent,
    background: Palette.black,
    card: Palette.surface,
    text: Palette.text,
    border: Palette.border,
  },
};

export default function RootLayout() {
  const [loaded] = useFonts({
    Urbanist_300Light,
    Urbanist_400Regular,
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
  });

  useEffect(() => {
    // Initialize push notifications (permissions, listeners, etc.)
    NotificationService.init();
    const stopTracking = startOpenTracking();

    // In "System" appearance mode, follow the phone's light/dark setting.
    const stopFollowing = appearance.followSystem();

    // Enable audio playback when iPhone is in Silent Mode
    setAudioModeAsync({
      playsInSilentMode: true,
    }).catch((err) => {
      console.warn("Failed to set audio mode:", err);
    });
    return () => {
      stopFollowing();
      stopTracking();
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      const timer = setTimeout(() => {
        SplashScreen.hideAsync();
      }, 2000); // Delay hiding native splash screen by 2 seconds
      return () => clearTimeout(timer);
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Palette.black }}>
      <Provider store={store}>
        <ThemeProvider value={SoulTheme}>
          <Stack screenOptions={{ contentStyle: { backgroundColor: Palette.black } }}>
            {/* splash screen we built the primary initial route */}
            <Stack.Screen name="index" options={{ headerShown: false }} />
            {/* login screen full screen without the default header */}
            <Stack.Screen name="login" options={{ headerShown: false, animation: "fade" }} />
            {/* signup screen full screen without the default header */}
            <Stack.Screen name="signup" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen
              name="forgot-password"
              options={{ headerShown: false, animation: "fade" }}
            />
            <Stack.Screen
              name="reset-password"
              options={{ headerShown: false, animation: "fade" }}
            />
            {/* sendotp screen full screen without the default header */}
            <Stack.Screen name="sendotp" options={{ headerShown: false, animation: "fade" }} />
            {/* verification screen full screen without the default header */}
            <Stack.Screen name="verify" options={{ headerShown: false, animation: "fade" }} />
            {/* email verification screen full screen without the default header */}
            <Stack.Screen name="emailverify" options={{ headerShown: false, animation: "fade" }} />
            {/* language screen full screen without the default header */}
            <Stack.Screen name="language" options={{ headerShown: false, animation: "fade" }} />
            {/* detailinput screen full screen without the default header */}
            <Stack.Screen
              name="userdetailinput"
              options={{ headerShown: false, animation: "fade" }}
            />
            {/* experience screen full screen without the default header */}
            <Stack.Screen name="experience" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="response" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="support" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen
              name="onboarding_one"
              options={{ headerShown: false, animation: "fade" }}
            />
            <Stack.Screen
              name="onboarding_two"
              options={{ headerShown: false, animation: "fade" }}
            />
            <Stack.Screen
              name="onboarding_three"
              options={{ headerShown: false, animation: "fade" }}
            />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="profile" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false, animation: "fade", gestureEnabled: false }} />
            <Stack.Screen name="notifications" options={{ headerShown: false }} />
            <Stack.Screen name="reminders" options={{ headerShown: false }} />
            <Stack.Screen name="notification-settings" options={{ headerShown: false }} />
            <Stack.Screen name="notes" options={{ headerShown: false }} />
            <Stack.Screen name="voice-call" options={{ headerShown: false, gestureEnabled: false, animation: "fade" }} />
            <Stack.Screen name="life-moments" options={{ headerShown: false }} />
            <Stack.Screen name="memory" options={{ headerShown: false }} />
            <Stack.Screen name="about-you" options={{ headerShown: false }} />
            <Stack.Screen name="checkup" options={{ headerShown: false }} />
            <Stack.Screen
              name="personalize"
              options={{ headerShown: false, presentation: "modal", animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="privacy-policy"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="terms"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen name="personality-test" options={{ headerShown: false }} />
            <Stack.Screen name="therapist-details" options={{ headerShown: false }} />
            <Stack.Screen name="book-session" options={{ headerShown: false }} />
            <Stack.Screen name="add-payment-method" options={{ headerShown: false }} />
            <Stack.Screen name="booking-success" options={{ headerShown: false }} />
            <Stack.Screen name="payment-failed" options={{ headerShown: false }} />
            <Stack.Screen name="call" options={{ headerShown: false, gestureEnabled: false, animation: "fade" }} />
            <Stack.Screen name="customer-support" options={{ headerShown: false }} />
            <Stack.Screen name="review-session" options={{ headerShown: false }} />
            <Stack.Screen name="group-chat-room" options={{ headerShown: false }} />
          </Stack>
          <StatusBar style={isDark ? "light" : "dark"} />
          <Toast config={toastConfig} />
          <GlobalBackHandler />
          <ReminderAlarm />
          <OfflineBanner />
          <ConfigGate />
        </ThemeProvider>
        <AppConfirmation />
        <AppActionSheet />
      </Provider>
    </GestureHandlerRootView>
  );
}
