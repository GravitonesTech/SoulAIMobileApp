import { ENDPOINTS } from "@/constants/endpoints";
import { store } from "@/store";
import { logout as logoutAction, setCredentials } from "@/store/slices/authSlice";
import { UserProfile } from "@/types/api";
import { apiClient } from "@/utils/api";
import { NotificationService } from "@/utils/notificationService";
import { storage } from "@/utils/storage";
import { toast } from "@/utils/toast";
import { router } from "expo-router";

export type SocialProvider = "google" | "apple";

/**
 * Verifies if the user is currently authenticated with a valid session
 */
async function checkAuth(): Promise<{ isAuthenticated: boolean; user?: UserProfile }> {
  const token = await storage.getAccessToken();
  if (!token) return { isAuthenticated: false };

  const result = await apiClient.get<UserProfile>(ENDPOINTS.users.me);

  if (result.success && result.data) {
    store.dispatch(setCredentials({ user: result.data }));

    // Automatically check / request notification permission and register FCM token
    NotificationService.requestPermissionAndRegister().catch((err) => {
      console.error("[Auth] Failed to register FCM token during checkAuth:", err);
    });

    return {
      isAuthenticated: true,
      user: result.data,
    };
  }

  return { isAuthenticated: false };
}

/**
 * Navigates the user to the appropriate screen based on their onboarding progress
 */
function navigateToCorrectScreen(user: UserProfile) {
  const { completed_step } = user;
  console.log(`[Auth] Navigating based on step: ${completed_step}`);

  if (router.canDismiss()) {
    router.dismissAll();
  }

  // Progressive onboarding: only name + date of birth (18+) are required up front.
  // Everything else is asked later from Home / in context.
  const needsWelcome = !completed_step && (!user.full_name || !user.date_of_birth);
  router.replace(needsWelcome ? "/welcome" : "/today");
}

export interface SocialLoginOptions {
  fullName?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
}

/**
 * Generic handler to exchange a social provider token for an app token
 */
async function loginWithSocialToken(
  provider: SocialProvider,
  token: string,
  extraData?: SocialLoginOptions
) {
  const body: Record<string, any> = { id_token: token };

  if (extraData) {
    if (extraData.fullName) {
      body.full_name = extraData.fullName;
      body.name = extraData.fullName;
    }
    if (extraData.givenName) body.given_name = extraData.givenName;
    if (extraData.familyName) body.family_name = extraData.familyName;
    if (extraData.email) body.email = extraData.email;
  }

  const result = await apiClient.post(ENDPOINTS.auth.social(provider), body);

  if (result.success && result.data) {
    const accessToken = result.data.access_token;
    const refreshToken = result.data.refresh_token;

    if (accessToken) {
      await storage.setAccessToken(accessToken);
      if (refreshToken) {
        await storage.setRefreshToken(refreshToken);
      }
      toast.success("Success", "Authenticated successfully!");

      const { isAuthenticated, user } = await checkAuth();
      if (isAuthenticated && user) {
        store.dispatch(setCredentials({ user }));
        navigateToCorrectScreen(user);
      } else {
        if (router.canDismiss()) {
          router.dismissAll();
        }
        router.replace("/welcome");
      }

      return { success: true, data: result.data };
    }
  }

  toast.error("Error", result.message || "Login failed");
  return { success: false, error: result.message };
}

async function forgotPassword(email: string) {
  return apiClient.post<null>(ENDPOINTS.auth.forgotPassword, { email: email.trim() });
}

async function resetPassword(params: { email: string; otp: string; new_password: string }) {
  return apiClient.post<null>(ENDPOINTS.auth.resetPassword, {
    email: params.email.trim(),
    otp: params.otp,
    new_password: params.new_password,
  });
}

async function resendOtp(email: string) {
  return apiClient.post<null>(ENDPOINTS.auth.resendOtp, { email: email.trim() });
}

/**
 * Clears session and redirects to login
 */
async function logout() {
  try {
    // Call the backend API to remove device token and clear local FCM token
    await NotificationService.unregister();
  } catch (error) {
    console.error("[Auth] Error unregistering notifications on logout:", error);
  }

  await storage.removeAccessToken();
  await storage.removeRefreshToken();
  store.dispatch(logoutAction());
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace("/?from=logout");
}

export const AuthService = {
  loginWithSocialToken,
  checkAuth,
  navigateToCorrectScreen,
  forgotPassword,
  resetPassword,
  resendOtp,
  logout,
};
