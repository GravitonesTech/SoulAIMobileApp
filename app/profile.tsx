import { appearance } from "@/utils/appearance";
import { Card, PillButton, Segmented, SText } from "@/components/soul";
import { AppHeader } from "@/components/ui/AppHeader";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, type ThemeMode } from "@/constants/theme";
import { useAppConfirmation } from "@/hooks/useAppConfirmation";
import { useAppActionSheet } from "@/hooks/useAppActionSheet";
import { useImagePicker } from "@/hooks/useImagePicker";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import Constants from "expo-constants";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type FeatherName = keyof typeof Feather.glyphMap;

/** Grouped settings-style section: small heading above a dark card of rows. */
function Group({
  title,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupTitle}>{title}</Text>
        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`${actionLabel} ${title}`}
          >
            <Text style={styles.groupAction}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <Card padding={0}>{children}</Card>
    </View>
  );
}

/** A single row inside a Group card. Pressable when `onPress` is given. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
      <SText variant="h2">{value}</SText>
      <SText variant="micro" color={Palette.textMuted}>
        {label}
      </SText>
    </View>
  );
}

function Row({
  icon,
  label,
  subtitle,
  onPress,
  last,
  disabled,
  accent,
  muted,
  right,
}: {
  icon?: FeatherName;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  last?: boolean;
  disabled?: boolean;
  accent?: boolean;
  muted?: boolean;
  right?: React.ReactNode;
}) {
  const content = (
    <>
      {icon ? (
        <View style={styles.rowIcon}>
          <Feather name={icon} size={18} color={accent ? Palette.accentFg : Palette.textSoft} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Text
          style={[
            styles.rowLabel,
            accent && { color: Palette.accentFg },
            muted && { color: Palette.textMuted },
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ??
        (onPress ? <Feather name="chevron-right" size={20} color={Palette.textSubtle} /> : null)}
    </>
  );

  const rowStyle = [styles.row, !last && styles.rowDivider];

  if (!onPress) {
    return <View style={rowStyle}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        rowStyle,
        pressed && { backgroundColor: Palette.surfaceRaised },
        disabled && { opacity: 0.5 },
      ]}
    >
      {content}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { imageUri, setImageUri, handleTakePhoto, handleChooseFromLibrary } = useImagePicker();
  const { showActionSheet } = useAppActionSheet();
  const [isUploading, setIsUploading] = useState(false);
  const { showConfirmation } = useAppConfirmation();
  const user = useAppSelector((state) => state.auth.user);
  const [sessionCounts, setSessionCounts] = useState<{ past: number; upcoming: number } | null>(null);
  const [assessmentCompleted, setAssessmentCompleted] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);

  const userResponseStyle =
    Array.isArray(user?.response_styles) && user.response_styles.length > 0
      ? user.response_styles[0].name || ""
      : typeof user?.response_styles === "string"
        ? user.response_styles
        : "";

  const userSupportTypes =
    Array.isArray(user?.support_types) && user.support_types.length > 0
      ? user.support_types.map((s: any) => (s && typeof s === "object" ? s.name : s))
      : [];

  const openEditTherapyStyle = () => {
    router.push({ pathname: "/personalize", params: { q: "style" } } as any);
  };

  const openEditSupportNeeded = () => {
    router.push({ pathname: "/personalize", params: { q: "support" } } as any);
  };

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const fetchStatus = async () => {
        try {
          const response = await apiClient.get<
            {
              form_code: string;
              submitted: boolean;
              is_onboarding?: boolean;
            }[]
          >(ENDPOINTS.users.assessmentStatus);

          if (response.success && response.data && isMounted) {
            const allOnboardingSubmitted =
              response.data.length > 0 &&
              response.data.every((f) => {
                if (f.is_onboarding) {
                  return f.submitted;
                }
                return true;
              });
            setAssessmentCompleted(allOnboardingSubmitted);
          }
        } catch (error) {
          console.error("[ProfileScreen] Error fetching assessment status:", error);
        } finally {
          if (isMounted) {
            setIsLoadingStatus(false);
          }
        }
      };

      const fetchUserProfile = async () => {
        try {
          const response = await apiClient.get(ENDPOINTS.users.me);
          if (response.success && response.data && isMounted) {
            dispatch(updateUser(response.data));
          }
        } catch (error) {
          console.error("[ProfileScreen] Error fetching user profile:", error);
        }
      };

      const fetchSavedPaymentMethods = async () => {
        try {
          const response = await apiClient.get<any[]>(ENDPOINTS.users.getSavedPaymentMethods);
          if (response.success && response.data && isMounted) {
            setPaymentMethods(response.data);
          }
        } catch (error) {
          console.error("[ProfileScreen] Error fetching saved payment methods:", error);
        }
      };

      const fetchSessionCounts = async () => {
        const response = await apiClient.get<{ past: any[]; upcoming: any[] }>(
          ENDPOINTS.users.myAppointments,
          { showToastOnError: false },
        );
        if (response.success && response.data && isMounted) {
          setSessionCounts({
            past: (response.data.past ?? []).filter((a) => a.appointment_status === "COMPLETED").length,
            upcoming: response.data.upcoming?.length ?? 0,
          });
        }
      };

      fetchStatus();
      fetchUserProfile();
      fetchSavedPaymentMethods();
      fetchSessionCounts();
      return () => {
        isMounted = false;
      };
    }, [dispatch]),
  );

  const handleUpdateProfilePhoto = async (base64: string) => {
    setIsUploading(true);
    try {
      const response = await apiClient.patch(ENDPOINTS.users.me, {
        profile_photo: `data:image/jpeg;base64,${base64}`,
      });

      if (response.success && response.data) {
        toast.success("Success", "Profile photo updated successfully!");
        dispatch(updateUser(response.data));
      } else {
        console.error("[ProfileScreen] API Error updating photo:", response.message, response);
        toast.error("Update Failed", response.message || "Failed to update profile photo");
      }
    } catch (error) {
      console.error("[ProfileScreen] Error uploading photo:", error);
      toast.error("Error", "A network error occurred. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setIsUploading(true);
    const response = await apiClient.patch(ENDPOINTS.users.me, { profile_photo: "" });
    setIsUploading(false);
    if (response.success && response.data) {
      setImageUri(null);
      dispatch(updateUser(response.data));
      toast.success("Photo removed", "Your initials will show instead.");
    } else {
      toast.error("Couldn't remove photo", response.message || "Please try again.");
    }
  };

  const handlePickImage = () => {
    const onPicked = (data: { base64?: string }) => {
      if (data.base64) handleUpdateProfilePhoto(data.base64);
    };
    const options: { label: string; icon: string; onPress: () => void }[] = [
      { label: "Take photo", icon: "camera", onPress: () => void handleTakePhoto(onPicked) },
      { label: "Choose from library", icon: "image", onPress: () => void handleChooseFromLibrary(onPicked) },
    ];
    if (user?.profile_photo || imageUri) {
      options.push({ label: "Remove photo", icon: "trash-2", onPress: () => void handleRemovePhoto() });
    }
    showActionSheet("Profile photo", options);
  };

  const handleDeletePaymentMethod = (id: string | number) => {
    showConfirmation(
      "Delete Payment Method",
      "Are you sure you want to delete this payment method?",
      async () => {
        try {
          const response = await apiClient.delete<any>(ENDPOINTS.users.deletePaymentMethod(id));
          if (response.success) {
            toast.success("Success", response.message || "Payment method deleted successfully");
            setPaymentMethods((prev) => prev.filter((item) => item.id !== id));
          } else {
            toast.error("Error", response.message || "Failed to delete payment method");
          }
        } catch (error) {
          console.error("[ProfileScreen] Error deleting payment method:", error);
          toast.error("Error", "A network error occurred. Please try again.");
        }
      },
      {
        confirmLabel: "Delete",
      },
    );
  };

  const personalityResults =
    Array.isArray(user?.personality_results) && user.personality_results.length > 0
      ? user.personality_results.map((r: any) =>
          r && typeof r === "object" ? r.name || r.title || String(r) : String(r),
        )
      : [];

  const handleLogout = () => {
    showConfirmation(
      "Logout",
      "Are you sure you want to logout?",
      async () => {
        await AuthService.logout();
      },
      {
        confirmLabel: "Logout",
      },
    );
  };

  const go = (href: string) => router.push(href as any);

  const photoUri = imageUri || user?.profile_photo;
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => setPhotoFailed(false), [photoUri]);

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <AppHeader leftIcon="arrow-left" title="Profile" showAvatar={false} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Hero: photo, name, stats */}
          <Card tone="accent" padding={Space.xl} style={styles.hero}>
            <View style={styles.heroTop}>
              <Pressable
                onPress={handlePickImage}
                disabled={isUploading}
                accessibilityRole="button"
                accessibilityLabel="Change profile photo"
                style={styles.avatarWrap}
              >
                <View style={styles.avatar}>
                  {photoUri && !photoFailed ? (
                    <Image source={{ uri: photoUri }} style={styles.profileImage} onError={() => setPhotoFailed(true)} />
                  ) : (
                    <UserInitialsAvatar name={user?.full_name || "User"} style={styles.initials} textSize={30} />
                  )}
                  {isUploading && (
                    <View style={styles.loadingOverlay}>
                      <ActivityIndicator color={Palette.accent} />
                    </View>
                  )}
                </View>
                <View style={styles.cameraBadge}>
                  <Feather name="camera" size={13} color={Palette.accentInk} />
                </View>
              </Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <SText variant="title" numberOfLines={1}>
                  {user?.full_name || "Your profile"}
                </SText>
                {(user?.email || user?.phone) ? (
                  <SText variant="caption" color={Palette.textMuted} numberOfLines={1}>
                    {user?.email || user?.phone}
                  </SText>
                ) : null}
              </View>
            </View>

            <View style={styles.stats}>
              <Stat value={sessionCounts ? String(sessionCounts.past) : "–"} label="Sessions done" />
              <View style={styles.statDivider} />
              <Stat value={sessionCounts ? String(sessionCounts.upcoming) : "–"} label="Upcoming" />
              <View style={styles.statDivider} />
              <Stat value={isLoadingStatus ? "–" : assessmentCompleted ? "Done" : "To do"} label="Check-in" />
            </View>
          </Card>

          {/* Your preferences — how Soul personalises support */}
          <Group title="Your preferences">
            <Row
              icon="message-circle"
              label="How Soul talks to you"
              subtitle={userResponseStyle || "Not set yet"}
              onPress={openEditTherapyStyle}
            />
            <Row
              icon="life-buoy"
              label="What you'd like help with"
              subtitle={userSupportTypes.length ? userSupportTypes.join(", ") : "Not set yet"}
              onPress={openEditSupportNeeded}
            />
            <Row
              icon="compass"
              label="Experience with therapy"
              subtitle={user?.experience?.name || "Not set yet"}
              onPress={() => router.push({ pathname: "/personalize", params: { q: "experience" } } as any)}
            />
            <Row
              icon="star"
              label="Personality"
              subtitle={
                personalityResults.length
                  ? personalityResults.join(" · ")
                  : "Take the 2-minute check-in"
              }
              onPress={() => router.push("/personality-test")}
              last
            />
          </Group>

          {/* Appearance */}
          <Group title="Appearance">
            <View style={{ padding: Space.md, gap: Space.sm }}>
              <Segmented
                options={[
                  { value: "system", label: "System" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
                value={appearance.mode}
                onChange={(mode) => {
                  if (mode === appearance.mode) return;
                  const reloaded = appearance.set(mode as ThemeMode);
                  if (!reloaded) toast.success("Saved", "Close and reopen Soul AI to apply the new look.");
                }}
              />
              <SText variant="caption" color={Palette.textMuted}>
                System follows your phone&apos;s light or dark setting.
              </SText>
            </View>
          </Group>

          {/* Notifications */}
          <Group title="Notifications">
            <Row
              icon="clock"
              label="Daily check-in reminder"
              subtitle={
                (user as any)?.reminder_enabled && (user as any)?.reminder_time
                  ? `On · ${(user as any).reminder_time}`
                  : "Off"
              }
              onPress={() => router.push("/reminders" as any)}
            />
            <Row icon="sliders" label="What Soul can send me" subtitle="Morning, evening, check-ins, quiet hours" onPress={() => router.push("/notification-settings" as any)} />
            <Row icon="bell" label="Notification inbox" onPress={() => router.push("/notifications" as any)} last />
          </Group>

          {/* Saved from Soul */}
          <Group title="From your chats">
            <Row icon="bookmark" label="My notes" subtitle="Messages you saved from Soul" onPress={() => router.push("/notes" as any)} />
            <Row
              icon="user"
              label="About you"
              subtitle="Your work, routines and interests, so Soul knows you"
              onPress={() => router.push("/about-you" as any)}
            />
            <Row
              icon="activity"
              label="Check-ups"
              subtitle="A 2-minute check-in every two weeks, and how you're doing over time"
              onPress={() => router.push("/checkup" as any)}
            />
            <Row
              icon="cpu"
              label="What Soul remembers"
              subtitle="See, edit or delete Soul's notes about you"
              onPress={() => router.push("/memory" as any)}
            />
            <Row
              icon="compass"
              label="Life right now"
              subtitle={user?.life_moments?.length ? `${user.life_moments.length} selected · helps Soul understand you` : "Going through something big? Tell Soul"}
              onPress={() => router.push("/life-moments" as any)}
              last
            />
          </Group>

          {/* Saved Payment Methods */}
          <Group title="Saved payment methods">
            {paymentMethods.length === 0 ? (
              <Row muted label="No cards saved — you can add one at checkout" />
            ) : (
              paymentMethods.map((method) => (
                <Row
                  key={method.id}
                  icon="credit-card"
                  label={method.card_network || method.method_type || method.type || "Card"}
                  subtitle={`Ends in **** ${method.last4}`}
                  right={
                    <Pressable
                      onPress={() => handleDeletePaymentMethod(method.id)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Delete payment method"
                      style={styles.trashButton}
                    >
                      <Feather name="trash-2" size={18} color={Palette.danger} />
                    </Pressable>
                  }
                />
              ))
            )}
            <Row
              icon="plus"
              accent
              last
              label="Add payment method"
              onPress={() => router.push("/add-payment-method")}
            />
          </Group>

          {/* Activity */}
          <Group title="Activity">
            <Row
              icon="message-square"
              label="Your conversations"
              onPress={() => go("/conversations")}
            />
            <Row icon="users" label="Groups" onPress={() => go("/group-chat")} last />
          </Group>

          {/* Help & legal (formerly in the drawer menu) */}
          <Group title="Help & legal">
            <Row icon="help-circle" label="FAQ" onPress={() => go("/faq")} />
            <Row
              icon="headphones"
              label="Customer support"
              onPress={() => go("/customer-support")}
            />
            <Row icon="shield" label="Privacy policy" onPress={() => go("/privacy-policy")} />
            <Row icon="file-text" label="Terms of service" onPress={() => go("/terms")} last />
          </Group>

          {/* Logout */}
          <PillButton
            title="Log out"
            variant="danger"
            icon="log-out"
            fullWidth
            onPress={handleLogout}
            style={{ marginTop: Space.sm }}
          />
          <SText variant="micro" color={Palette.textSubtle} style={{ textAlign: "center", marginTop: Space.md }}>
            Soul AI {Constants.expoConfig?.version ?? ""}
          </SText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Space.lg,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.lg,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Space.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Palette.border,
  },
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  scrollContent: {
    paddingHorizontal: Space.screen,
    paddingBottom: 48,
    gap: Space.xxl,
  },
  identity: {
    alignItems: "center",
    gap: Space.xs,
    paddingTop: Space.sm,
  },
  avatarWrap: {},
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    overflow: "hidden",
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 2,
    borderColor: Palette.accent,
  },
  profileImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  initials: {
    borderRadius: 38,
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Palette.accent,
    borderWidth: 2,
    borderColor: Palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  centerText: {
    textAlign: "center",
  },
  therapyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
  },
  group: {
    gap: Space.sm + 2,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.xs,
  },
  groupTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: Palette.textMuted,
  },
  groupAction: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentFg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    minHeight: 64,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Palette.text,
  },
  rowSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  trashButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
