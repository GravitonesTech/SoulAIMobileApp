import { EmptyState } from "@/components/illustrations";
import { FontFamily, Palette, Radius, accentA } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { GroupData } from "./types";

interface GroupsListProps {
  groups: GroupData[];
  isLoading: boolean;
  onCreatePress: () => void;
  onRespondInvite?: (groupId: string, action: "ACCEPT" | "REJECT") => Promise<void>;
}

const INITIAL_TONES = [
  { bg: Palette.accent, fg: Palette.accentInk },
  { bg: Palette.mist, fg: Palette.ink },
  { bg: Palette.accentDeep, fg: Palette.accent },
];

export const GroupsList: React.FC<GroupsListProps> = ({
  groups,
  isLoading,
  onCreatePress,
  onRespondInvite,
}) => {
  const router = useRouter();
  const currentUser = useAppSelector((state) => state.auth.user);
  const myEmail = currentUser?.email || "";

  return (
    <View style={styles.groupsContainer}>
      {isLoading && groups.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Palette.accentFg} />
          <Text style={styles.loadingText}>Fetching groups...</Text>
        </View>
      ) : groups.length === 0 ? (
        <EmptyState
          illustration="community"
          title="Heal together"
          message="Start a private group with people you trust — Soul AI joins to guide the conversation."
          actionLabel="Create a group"
          actionIcon="plus"
          onAction={onCreatePress}
        />
      ) : (
        <View style={styles.groupsList}>
          {groups.map((group, index) => {
            const isReady = group.status === "READY";
            const isJoined = group.my_status === "JOINED";

            return (
              <View key={group.group_id} style={styles.groupCard}>
                <View style={styles.groupCardHeader}>
                  <View
                    style={[
                      styles.groupInitial,
                      { backgroundColor: INITIAL_TONES[index % INITIAL_TONES.length].bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.groupInitialText,
                        { color: INITIAL_TONES[index % INITIAL_TONES.length].fg },
                      ]}
                    >
                      {(group.title || "?").trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.groupTitle} numberOfLines={1}>
                    {group.title}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      isReady ? styles.statusReady : styles.statusWaiting,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isReady ? styles.statusTextReady : styles.statusTextWaiting,
                      ]}
                    >
                      {isReady ? "Ready" : "Waiting"}
                    </Text>
                  </View>
                </View>

                <View style={styles.groupMembersSection}>
                  <Feather name="users" size={14} color={Palette.textSubtle} />
                  <Text style={styles.groupMembersText} numberOfLines={2}>
                    {[...group.members]
                      .sort((a, b) => {
                        if (a === myEmail) return -1;
                        if (b === myEmail) return 1;
                        return 0;
                      })
                      .map((member) =>
                        member === myEmail ? "You" : group.members_names?.[member] || member,
                      )
                      .join(", ")}
                  </Text>
                </View>

                <View style={styles.groupCardFooter}>
                  <View style={styles.myStatusWrapper}>
                    <Text style={styles.myStatusLabel}>Your Status: </Text>
                    <Text
                      style={[
                        styles.myStatusValue,
                        isJoined ? styles.myStatusJoined : styles.myStatusPending,
                      ]}
                    >
                      {group.my_status}
                    </Text>
                  </View>

                  {isReady && isJoined ? (
                    <TouchableOpacity
                      style={styles.chatNowButton}
                      onPress={() => {
                        router.push({
                          pathname: "/group-chat-room",
                          params: {
                            groupId: group.group_id,
                            title: group.title,
                          },
                        } as any);
                      }}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                    >
                      <Text style={styles.chatNowButtonText}>Chat</Text>
                      <Feather name="chevron-right" size={16} color={Palette.ink} />
                    </TouchableOpacity>
                  ) : group.my_status?.toUpperCase() === "PENDING" ? (
                    <View style={styles.inviteButtonsContainer}>
                      <TouchableOpacity
                        style={[styles.inviteButton, styles.rejectButton]}
                        onPress={() => onRespondInvite?.(group.group_id, "REJECT")}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.rejectButtonText}>Reject</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.inviteButton, styles.acceptButton]}
                        onPress={() => onRespondInvite?.(group.group_id, "ACCEPT")}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.acceptButtonText}>Accept</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.waitingPlaceholderBadge}>
                      <Feather name="clock" size={13} color={Palette.textMuted} />
                      <Text style={styles.waitingPlaceholderText}>Waiting</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  groupsContainer: {
    flex: 1,
  },
  centerContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textMuted,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 22,
    color: Palette.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
  },
  groupsList: {
    gap: 12,
  },
  groupCard: {
    backgroundColor: Palette.surface,
    borderRadius: 24,
    borderColor: Palette.border,
    borderWidth: 1,
    padding: 14,
  },
  groupCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 12,
  },
  groupInitial: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  groupInitialText: {
    fontFamily: FontFamily.semibold,
    fontSize: 17,
  },
  groupTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    height: 26,
    justifyContent: "center",
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  statusReady: {
    backgroundColor: accentA(0.12),
    borderColor: accentA(0.3),
  },
  statusWaiting: {
    backgroundColor: Palette.surfaceRaised,
    borderColor: Palette.borderStrong,
  },
  statusText: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
  },
  statusTextReady: {
    color: Palette.accentFg,
  },
  statusTextWaiting: {
    color: Palette.textMuted,
  },
  groupMembersSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  groupMembersText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
    flex: 1,
  },
  groupCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Palette.borderStrong,
    paddingTop: 12,
  },
  myStatusWrapper: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  myStatusLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textSubtle,
  },
  myStatusValue: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
  },
  myStatusJoined: {
    color: Palette.accentFg,
  },
  myStatusPending: {
    color: Palette.textSoft,
  },
  chatNowButton: {
    backgroundColor: Palette.accent,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 18,
    paddingRight: 14,
    height: 44,
    borderRadius: Radius.pill,
  },
  chatNowButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.ink,
  },
  waitingPlaceholderBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Palette.surfaceRaised,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: Radius.pill,
  },
  waitingPlaceholderText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textMuted,
  },
  inviteButtonsContainer: {
    flexDirection: "row",
    gap: 8,
  },
  inviteButton: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  rejectButton: {
    backgroundColor: Palette.surface,
    borderColor: Palette.borderStrong,
  },
  acceptButton: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  rejectButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.text,
  },
  acceptButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.ink,
  },
});
