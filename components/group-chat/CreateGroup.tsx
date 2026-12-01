import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { toast } from "@/utils/toast";
import { apiClient } from "@/utils/api";
import { ENDPOINTS } from "@/constants/endpoints";
import { UserData } from "./types";

interface CreateGroupProps {
  currentUser: any;
  onGroupCreated: () => void;
}

export const CreateGroup: React.FC<CreateGroupProps> = ({ currentUser, onGroupCreated }) => {
  const [groupName, setGroupName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<UserData[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedUser, setSearchedUser] = useState<UserData | null>(null);
  const [searchInitiated, setSearchInitiated] = useState(false);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  const handleSearch = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Validation Error", "Please enter an email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Validation Error", "Please enter a valid email address.");
      return;
    }

    Keyboard.dismiss();
    setIsSearching(true);
    setSearchInitiated(true);
    setSearchedUser(null);

    try {
      const response = await apiClient.get<UserData>(ENDPOINTS.users.searchUser, {
        params: { email: trimmedEmail },
      });

      if (response.success && response.data) {
        setSearchedUser(response.data);
      } else {
        toast.error("Not Found", response.message || "User not found");
      }
    } catch (err: any) {
      console.error("Error searching user:", err);
      toast.error("Error", "An error occurred while searching for the user.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddMember = (user: UserData) => {
    if (selectedMembers.some((m) => m.email === user.email)) {
      toast.error("Already Added", "This user is already in the list.");
      return;
    }
    if (selectedMembers.length >= 1) {
      toast.error("Limit Reached", "Only one member can be added at max.");
      return;
    }
    setSelectedMembers([...selectedMembers, user]);
    setSearchedUser(null);
    setEmail("");
    setSearchInitiated(false);
  };

  const handleRemoveMember = (memberEmail: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.email !== memberEmail));
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      toast.error("Validation Error", "Please enter a group name.");
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error("Validation Error", "Please add at least one member to your group.");
      return;
    }
    if (!currentUser?.email) {
      toast.error("Auth Error", "Could not find your user account email.");
      return;
    }

    setIsCreatingGroup(true);
    try {
      const response = await apiClient.post<any>(ENDPOINTS.chat.createGroup, {
        emails: [currentUser.email, selectedMembers[0].email],
        title: groupName.trim(),
      });

      if (response.success) {
        toast.success("Success", response.message || "Group created successfully!");
        setGroupName("");
        setSelectedMembers([]);
        onGroupCreated();
      } else {
        toast.error("Create Failed", response.message || "Failed to create group.");
      }
    } catch (err: any) {
      console.error("Error creating group:", err);
      toast.error("Error", "An unexpected error occurred while creating group.");
    } finally {
      setIsCreatingGroup(false);
    }
  };

  return (
    <View style={styles.formContainer}>
      <Text style={styles.sectionTitle}>Group Name</Text>
      <View style={styles.inputContainer}>
        <Feather name="edit-2" size={18} color={Palette.textMuted} style={styles.inputIcon} />
        <TextInput
          placeholder="Enter group name"
          placeholderTextColor={Palette.textSubtle}
          selectionColor={Palette.accent}
          style={styles.textInput}
          value={groupName}
          onChangeText={setGroupName}
          autoCorrect={false}
        />
      </View>

      {selectedMembers.length === 0 ? (
        <>
          <Text style={styles.sectionTitle}>Add Member</Text>
          <View style={styles.searchSection}>
            <View style={styles.searchBar}>
              <Feather name="mail" size={18} color={Palette.textMuted} />
              <TextInput
                placeholder="Enter member's email address"
                placeholderTextColor={Palette.textSubtle}
                selectionColor={Palette.accent}
                style={styles.searchInput}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              {email.length > 0 && (
                <TouchableOpacity
                  onPress={() => setEmail("")}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Clear email"
                >
                  <Feather name="x" size={18} color={Palette.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.searchButton, isSearching && styles.searchButtonDisabled]}
              onPress={handleSearch}
              activeOpacity={0.8}
              disabled={isSearching}
            >
              <Text style={styles.searchButtonText}>Search</Text>
            </TouchableOpacity>
          </View>

          {/* Search Result Box */}
          <View style={styles.resultBox}>
            {isSearching ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={Palette.accentFg} />
                <Text style={styles.loadingText}>Searching...</Text>
              </View>
            ) : searchedUser ? (
              <View style={styles.userCard}>
                <View style={styles.avatarWrapper}>
                  {searchedUser.profile_photo ? (
                    <Image source={{ uri: searchedUser.profile_photo }} style={styles.userAvatar} />
                  ) : (
                    <View style={[styles.userAvatar, styles.initialsAvatar]}>
                      <Text style={styles.initialsText}>
                        {searchedUser.full_name?.charAt(0).toUpperCase() || "U"}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{searchedUser.full_name}</Text>
                  <Text style={styles.userEmail}>{searchedUser.email}</Text>
                </View>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => handleAddMember(searchedUser)}
                  activeOpacity={0.7}
                >
                  <Feather name="plus" size={16} color={Palette.ink} />
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>
            ) : searchInitiated ? (
              <Text style={styles.infoText}>No user found with that email.</Text>
            ) : null}
          </View>
        </>
      ) : null}

      {/* Selected Members Section */}
      {selectedMembers.length > 0 && (
        <View style={styles.membersContainer}>
          <Text style={styles.sectionTitle}>Selected Member ({selectedMembers.length})</Text>
          <View style={styles.membersList}>
            {selectedMembers.map((member) => (
              <View key={member.email} style={styles.memberRow}>
                <View style={styles.memberLeft}>
                  <View style={styles.memberAvatarWrapper}>
                    {member.profile_photo ? (
                      <Image source={{ uri: member.profile_photo }} style={styles.memberAvatar} />
                    ) : (
                      <View style={[styles.memberAvatar, styles.initialsAvatar]}>
                        <Text style={styles.memberInitials}>
                          {member.full_name?.charAt(0).toUpperCase() || "U"}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View>
                    <Text style={styles.memberName}>{member.full_name}</Text>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleRemoveMember(member.email)}
                  style={styles.removeButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Remove member"
                >
                  <Feather name="trash-2" size={18} color={Palette.danger} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Action Button */}
      <TouchableOpacity
        style={[styles.primaryButton, isCreatingGroup && styles.primaryButtonDisabled]}
        onPress={handleCreateGroup}
        activeOpacity={0.8}
        disabled={isCreatingGroup}
      >
        {isCreatingGroup ? (
          <ActivityIndicator size="small" color={Palette.ink} />
        ) : (
          <Text style={styles.primaryButtonText}>Create Group</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  formContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.textSoft,
    marginBottom: 10,
    marginLeft: 4,
  },
  inputContainer: {
    height: 52,
    backgroundColor: Palette.surfaceRaised,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    marginBottom: 22,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    fontFamily: FontFamily.regular,
    color: Palette.text,
  },
  searchSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    height: 52,
    backgroundColor: Palette.surfaceRaised,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    fontFamily: FontFamily.regular,
    color: Palette.text,
  },
  searchButton: {
    backgroundColor: Palette.mist,
    height: 52,
    paddingHorizontal: 20,
    borderRadius: Radius.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  searchButtonDisabled: {
    opacity: 0.5,
  },
  searchButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.ink,
  },
  resultBox: {
    marginBottom: 22,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Palette.textMuted,
  },
  infoText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    paddingVertical: 8,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.surface,
    padding: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    marginRight: 12,
  },
  userAvatar: {
    width: "100%",
    height: "100%",
  },
  initialsAvatar: {
    backgroundColor: Palette.accentDeep,
    justifyContent: "center",
    alignItems: "center",
  },
  initialsText: {
    fontFamily: FontFamily.semibold,
    fontSize: 17,
    color: Palette.accentFg,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  userEmail: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 2,
  },
  addButton: {
    backgroundColor: Palette.accent,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: Radius.pill,
  },
  addButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.ink,
  },
  membersContainer: {
    marginBottom: 24,
  },
  membersList: {
    backgroundColor: Palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 6,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
  },
  memberLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
  },
  memberAvatarWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
  },
  memberAvatar: {
    width: "100%",
    height: "100%",
  },
  memberInitials: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.accentFg,
  },
  memberName: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.text,
  },
  memberEmail: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 2,
  },
  removeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.sosBg,
  },
  primaryButton: {
    backgroundColor: Palette.accent,
    height: 56,
    borderRadius: Radius.pill,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.ink,
  },
});
