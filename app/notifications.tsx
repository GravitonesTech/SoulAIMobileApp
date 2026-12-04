/**
 * Notification inbox: session updates, reminders, reviews and announcements in one place.
 * Tapping an item marks it read and opens the relevant screen.
 */
import { EmptyState, SkeletonList } from "@/components/illustrations";
import { IconButton, SText } from "@/components/soul";
import { ErrorView } from "@/components/ui/ErrorView";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius, Space, TextStyles } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { notificationEvents } from "@/utils/notificationEvents";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

interface InboxItem {
  id: number;
  title: string;
  message: string;
  notification_type: string;
  booking_id?: string | null;
  is_read: boolean;
  created_at: string;
}

type FeatherName = keyof typeof Feather.glyphMap;
const TYPE_STYLE: Record<string, { icon: FeatherName; tint: string }> = {
  BOOKING: { icon: "calendar", tint: Palette.accentFg },
  REMINDER: { icon: "clock", tint: Palette.accentFg },
  SOUL_CHECKIN: { icon: "heart", tint: Palette.accentFg },
  SOUL_REMINDER: { icon: "bell", tint: Palette.accentFg },
  FEEDBACK: { icon: "star", tint: Palette.accentFg },
  REVIEW: { icon: "star", tint: Palette.accentFg },
  CANCELLATION: { icon: "x-circle", tint: Palette.sos },
  PAYMENT_FAILED: { icon: "alert-circle", tint: Palette.sos },
  ADMIN_BROADCAST: { icon: "volume-2", tint: Palette.textSoft },
  SYSTEM: { icon: "info", tint: Palette.textSoft },
};
const styleFor = (t: string) => TYPE_STYLE[t] ?? { icon: "bell" as FeatherName, tint: Palette.textSoft };

/** Where tapping a notification should take the user. */
function routeFor(n: InboxItem): string | null {
  switch (n.notification_type) {
    // Sessions: bookings, session reminders, cancellations, payments, reviews
    case "BOOKING":
    case "REMINDER":
    case "CANCELLATION":
    case "FEEDBACK":
    case "REVIEW":
    case "PAYMENT_FAILED":
    case "SESSION_COMPLETED":
      return "/(tabs)/human-therapists";
    // Soul
    case "SOUL_CHECKIN":
      return "/(tabs)/talk";
    case "SOUL_REMINDER":
      return "/reminders";
    case "WELLNESS_CHECKIN":
      return "/(tabs)/today";
    default:
      return null; // announcements / system: reading is the action
  }
}

/** Server timestamps are naive UTC. */
function parseTs(s: string) {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
}

function relativeTime(d: Date) {
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function isToday(d: Date) {
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

export default function NotificationsScreen() {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient.get<{ notifications: InboxItem[] }>(ENDPOINTS.users.notifications, {
      showToastOnError: false,
    });
    if (res.success && res.data) {
      setItems(res.data.notifications ?? []);
      setError(null);
    } else {
      setError(res.message || "Couldn't load notifications");
      setItems((prev) => prev ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => notificationEvents.subscribe(load), [load]);

  const unread = items?.filter((n) => !n.is_read).length ?? 0;

  const sections = useMemo(() => {
    const today: InboxItem[] = [];
    const earlier: InboxItem[] = [];
    (items ?? []).forEach((n) => (isToday(parseTs(n.created_at)) ? today : earlier).push(n));
    return [
      { title: "Today", data: today },
      { title: "Earlier", data: earlier },
    ].filter((s) => s.data.length);
  }, [items]);

  const markRead = (n: InboxItem) => {
    if (n.is_read) return;
    setItems((prev) => prev?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? prev);
    apiClient.put(ENDPOINTS.users.markNotificationRead(n.id), {}, { showToastOnError: false });
  };

  const markAll = async () => {
    haptics.light();
    setItems((prev) => prev?.map((x) => ({ ...x, is_read: true })) ?? prev);
    await apiClient.put(ENDPOINTS.users.markAllNotificationsRead, {}, { showToastOnError: false });
  };

  const open = (n: InboxItem) => {
    haptics.selection();
    markRead(n);
    const r = routeFor(n);
    if (r) router.push(r as any);
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack()} />
          <SText variant="heading">Notifications</SText>
          <Pressable
            onPress={markAll}
            disabled={unread === 0}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Mark all as read"
            style={{ opacity: unread ? 1 : 0.35, minWidth: 44, alignItems: "flex-end" }}
          >
            <Feather name="check-circle" size={22} color={Palette.accentFg} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
              tintColor={Palette.accentFg}
              colors={[Palette.accentFg]}
              progressBackgroundColor={Palette.surface}
            />
          }
        >
          {items === null ? (
            <SkeletonList count={5} />
          ) : error && items.length === 0 ? (
            <ErrorView message={error} onRetry={load} />
          ) : items.length === 0 ? (
            <EmptyState
              illustration="bell"
              title="You're all caught up"
              message="Session updates, reminders and messages from Soul will appear here."
              actionLabel="Set a daily check-in"
              actionIcon="clock"
              onAction={() => router.push("/reminders" as any)}
            />
          ) : (
            sections.map((section) => (
              <View key={section.title} style={{ gap: Space.sm }}>
                <Text style={styles.sectionLabel}>{section.title.toUpperCase()}</Text>
                <View style={styles.group}>
                  {section.data.map((n, i) => {
                    const st = styleFor(n.notification_type);
                    return (
                      <Animated.View key={n.id} entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(260)}>
                        <Pressable
                          onPress={() => open(n)}
                          accessibilityRole="button"
                          accessibilityLabel={`${n.is_read ? "" : "Unread. "}${n.title}. ${n.message}`}
                          style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { opacity: 0.75 }]}
                        >
                          <View style={[styles.icon, { backgroundColor: `${st.tint}1F` }]}>
                            <Feather name={st.icon} size={18} color={st.tint} />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={styles.titleRow}>
                              <Text style={[styles.title, !n.is_read && styles.titleUnread]} numberOfLines={1}>
                                {n.title}
                              </Text>
                              <Text style={styles.time}>{relativeTime(parseTs(n.created_at))}</Text>
                            </View>
                            <Text style={styles.message} numberOfLines={3}>
                              {n.message}
                            </Text>
                          </View>
                          <View style={styles.trail}>
                            {!n.is_read && <View style={styles.dot} />}
                            {!!routeFor(n) && <Feather name="chevron-right" size={16} color={Palette.textSubtle} />}
                          </View>
                        </Pressable>
                      </Animated.View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  trail: { alignItems: "center", gap: 8, alignSelf: "center" },
  root: { flex: 1, backgroundColor: Palette.black },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.screen,
    paddingVertical: Space.sm,
  },
  scroll: { padding: Space.screen, gap: Space.xl, paddingBottom: 60, flexGrow: 1 },
  sectionLabel: { ...TextStyles.micro, color: Palette.textSubtle, letterSpacing: 1 },
  group: {
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Space.lg,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: Space.md, paddingVertical: Space.lg },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  title: { flex: 1, fontFamily: FontFamily.medium, fontSize: 15, color: Palette.textSoft },
  titleUnread: { fontFamily: FontFamily.semibold, color: Palette.text },
  time: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textSubtle },
  message: { ...TextStyles.bodySmall, color: Palette.textMuted },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.accent, marginTop: 6 },
});
