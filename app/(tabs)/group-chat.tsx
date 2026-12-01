import { CreateGroup } from "@/components/group-chat/CreateGroup";
import { GroupsList } from "@/components/group-chat/GroupsList";
import { GroupData } from "@/components/group-chat/types";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { apiClient } from "@/utils/api";
import { toast } from "@/utils/toast";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function GroupChatScreen() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState<"groups" | "create">("groups");

  // Groups list states
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);

  const fetchGroups = async () => {
    setIsLoadingGroups(true);
    try {
      const response = await apiClient.get<GroupData[]>(ENDPOINTS.chat.myGroups);
      if (response.success && response.data) {
        setGroups(response.data);
      } else {
        toast.error("Fetch Failed", response.message || "Failed to fetch groups.");
      }
    } catch (err: any) {
      console.error("Error fetching groups:", err);
      toast.error("Error", "Could not fetch groups.");
    } finally {
      setIsLoadingGroups(false);
    }
  };

  const handleRespondInvite = async (groupId: string, action: "ACCEPT" | "REJECT") => {
    try {
      const url = ENDPOINTS.chat.respondGroupInvite(groupId);
      const response = await apiClient.post<any>(url, { action });
      if (response.success) {
        toast.success("Success", response.message || `Successfully response sent.`);
        fetchGroups();
      } else {
        toast.error("Error", response.message || "Failed to respond to invite.");
      }
    } catch (err: any) {
      console.error("Error responding to invite:", err);
      toast.error("Error", "Something went wrong. Please try again.");
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (activeTab === "groups") {
        fetchGroups();
      }
    }, [activeTab]),
  );

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <AppHeader title="Groups" showAvatar={true} />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            refreshControl={
              activeTab === "groups" ? (
                <RefreshControl
                  refreshing={isLoadingGroups}
                  onRefresh={fetchGroups}
                  colors={[Palette.accentFg]}
                  tintColor={Palette.accentFg}
                  progressBackgroundColor={Palette.surface}
                />
              ) : undefined
            }
          >
            {/* Tab Selector */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === "groups" && styles.tabButtonActive]}
                onPress={() => {
                  setActiveTab("groups");
                  Keyboard.dismiss();
                }}
                activeOpacity={0.9}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "groups" }}
              >
                <Text style={[styles.tabText, activeTab === "groups" && styles.tabTextActive]}>
                  Groups
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === "create" && styles.tabButtonActive]}
                onPress={() => {
                  setActiveTab("create");
                  Keyboard.dismiss();
                }}
                activeOpacity={0.9}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "create" }}
              >
                <Text style={[styles.tabText, activeTab === "create" && styles.tabTextActive]}>
                  Create Group
                </Text>
              </TouchableOpacity>
            </View>

            {activeTab === "groups" ? (
              <GroupsList
                groups={groups}
                isLoading={isLoadingGroups}
                onCreatePress={() => setActiveTab("create")}
                onRespondInvite={handleRespondInvite}
              />
            ) : (
              <CreateGroup
                currentUser={currentUser}
                onGroupCreated={() => {
                  setActiveTab("groups");
                }}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 40,
  },
  tabContainer: {
    flexDirection: "row",
    gap: 4,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    borderRadius: Radius.pill,
    marginBottom: 24,
  },
  tabButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
  },
  tabButtonActive: {
    backgroundColor: Palette.mist,
  },
  tabText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.textMuted,
  },
  tabTextActive: {
    color: Palette.ink,
  },
});
