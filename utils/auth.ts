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

  if (completed_step === 0) {
    router.replace("/onboarding_one");
  } else if (completed_step === 1) {
    router.replace("/onboarding_two");
  } else {
    router.replace("/chatstarter");
  }
}

export interface SocialLoginOptions {
  fullName?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
}

/**
 * Stores tokens from a login response. Returns false if it carried no access token.
 */
async function saveTokens(data: any): Promise<boolean> {
  const accessToken = data?.access_token;
  const refreshToken = data?.refresh_token;
  if (!accessToken) return false;

  await storage.setAccessToken(accessToken);
  if (refreshToken) {
    await storage.setRefreshToken(refreshToken);
  }
  return true;
}

/**
 * Loads the profile for the stored session and routes to onboarding or chat.
 */
async function routeAfterLogin() {
  toast.success("Success", "Authenticated successfully!");

  const { isAuthenticated, user } = await checkAuth();
  if (isAuthenticated && user) {
    store.dispatch(setCredentials({ user }));
    navigateToCorrectScreen(user);
  } else {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace("/onboarding_one");
  }
}

/**
 * Stores tokens from a login response, loads the profile and routes the user.
 * Returns false if the response carried no access token.
 */
async function startSession(data: any): Promise<boolean> {
  if (!(await saveTokens(data))) return false;
  await routeAfterLogin();
  return true;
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

  if (result.success && (await startSession(result.data))) {
    return { success: true, data: result.data };
  }

  toast.error("Error", result.message || "Login failed");
  return { success: false, error: result.message };
}

/**
 * Verifies the phone OTP, saves the user's email on their profile
 * (the backend relies on email), then routes to onboarding or chat.
 */
async function verifyMobileOtp(phone: string, otp: string, email: string) {
  const result = await apiClient.post(ENDPOINTS.auth.verifyMobileOtp, {
    phone: phone.trim(),
    otp,
  });

  if (!result.success || !(await saveTokens(result.data))) {
    toast.error("Invalid OTP", result.message || "OTP verification failed. Please try again.");
    return { success: false, error: result.message };
  }

  const patchResult = await apiClient.patch(ENDPOINTS.users.me, { email: email.trim() });
  if (!patchResult.success) {
    // Without an email the account can't be used, so don't leave a half-finished session
    await storage.removeAccessToken();
    await storage.removeRefreshToken();
    toast.error(
      "Couldn't save email",
      patchResult.message || "Please go back, check your email and try again."
    );
    return { success: false, error: patchResult.message };
  }

  await routeAfterLogin();
  return { success: true, data: result.data };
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

async function sendPhoneOtp(phone: string) {
  return apiClient.post<null>(ENDPOINTS.auth.sendOtp, { phone: phone.trim() });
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
  sendPhoneOtp,
  verifyMobileOtp,
  logout,
};
