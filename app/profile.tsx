import { appearance } from "@/utils/appearance";
import { Card, PillButton, Segmented, SText } from "@/components/soul";
import { AppHeader } from "@/components/ui/AppHeader";
import { UserInitialsAvatar } from "@/components/ui/UserInitialsAvatar";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, type ThemeMode } from "@/constants/theme";
import { useAppConfirmation } from "@/hooks/useAppConfirmation";
import { useImagePicker } from "@/hooks/useImagePicker";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { AuthService } from "@/utils/auth";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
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
  const { imageUri, pickImage } = useImagePicker();
  const [isUploading, setIsUploading] = useState(false);
  const { showConfirmation } = useAppConfirmation();
  const user = useAppSelector((state) => state.auth.user);
  const [sessionCounts, setSessionCounts] = useState<{ past: number; upcoming: number } | null>(null);
  const [assessmentCompleted, setAssessmentCompleted] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);

  const userResponseStyle =
    Array.isArray(user?.response_styles) && user.response_styles.length > 0
      ? user.response_styles[0].name || "Warm and Nurturing"
      : typeof user?.response_styles === "string"
        ? user.response_styles
        : "Warm and Nurturing";

  const userSupportTypes =
    Array.isArray(user?.support_types) && user.support_types.length > 0
      ? user.support_types.map((s: any) => (s && typeof s === "object" ? s.name : s))
      : ["Stress"];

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

  const handlePickImage = () => {
    pickImage((data) => {
      if (data.base64) {
        handleUpdateProfilePhoto(data.base64);
      }
    });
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

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <AppHeader leftIcon="arrow-left" title="Profile" showAvatar={false} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Identity */}
          <View style={styles.identity}>
            <Pressable
              onPress={handlePickImage}
              disabled={isUploading}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              style={styles.avatarWrap}
            >
              <View style={styles.avatar}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.profileImage} />
                ) : (
                  <UserInitialsAvatar
                    name={user?.full_name || "User"}
                    style={styles.initials}
                    textSize={44}
                  />
                )}
                {isUploading && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={Palette.accentFg} />
                  </View>
                )}
              </View>
              <View style={styles.cameraBadge}>
                <Feather name="camera" size={16} color={Palette.accentInk} />
              </View>
            </Pressable>

            <SText variant="title" style={styles.centerText} numberOfLines={1}>
              {user?.full_name || "Profile"}
            </SText>
            {user?.email ? (
              <SText
                variant="bodySmall"
                color={Palette.textMuted}
                style={styles.centerText}
                numberOfLines={1}
              >
                {user.email}
              </SText>
            ) : null}

            <PillButton
              title="Change profile photo"
              variant="ghost"
              size="sm"
              icon="image"
              onPress={handlePickImage}
              disabled={isUploading}
              style={{ marginTop: Space.md }}
            />
          </View>

          {/* Therapy Info */}
          <Card style={styles.therapyCard}>
            <View style={styles.rowIcon}>
              <Feather name="heart" size={18} color={Palette.accentFg} />
            </View>
            <View style={{ flex: 1 }}>
              <SText variant="heading">{user?.experience?.name || "Your therapy journey"}</SText>
              <SText variant="caption" color={Palette.textMuted}>
                {sessionCounts === null
                  ? " "
                  : sessionCounts.past + sessionCounts.upcoming === 0
                    ? "No therapist sessions yet"
                    : [
                        sessionCounts.past > 0 &&
                          `${sessionCounts.past} session${sessionCounts.past === 1 ? "" : "s"} completed`,
                        sessionCounts.upcoming > 0 && `${sessionCounts.upcoming} upcoming`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
              </SText>
            </View>
          </Card>

          {/* Personality Results */}
          <Group title="Personality results">
            {personalityResults.length === 0 ? (
              <Row muted label="Take the personality test to discover how you connect best" />
            ) : (
              personalityResults.map((result: string, index: number) => (
                <Row key={index} icon="star" label={result} />
              ))
            )}
            <Row
              icon="compass"
              accent
              last
              label={
                isLoadingStatus
                  ? "Checking Status..."
                  : assessmentCompleted
                    ? "Retake Personality Test"
                    : "Take Personality Test"
              }
              onPress={() => router.push("/personality-test")}
              disabled={isLoadingStatus}
            />
          </Group>

          {/* Therapy Style */}
          <Group title="Therapy style" actionLabel="Edit" onAction={openEditTherapyStyle}>
            <Row
              icon="message-circle"
              label={userResponseStyle}
              onPress={openEditTherapyStyle}
              last
            />
          </Group>

          {/* Support Needed */}
          <Group title="Support needed" actionLabel="Edit" onAction={openEditSupportNeeded}>
            {userSupportTypes.map((item: string, index: number) => (
              <Row
                key={index}
                icon="life-buoy"
                label={item}
                last={index === userSupportTypes.length - 1}
              />
            ))}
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
            <Row icon="bell" label="Notification inbox" onPress={() => router.push("/notifications" as any)} last />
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
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  avatarWrap: {
    marginBottom: Space.md,
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    overflow: "hidden",
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  profileImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  initials: {
    borderRadius: 56,
  },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.accent,
    borderWidth: 3,
    borderColor: Palette.black,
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
