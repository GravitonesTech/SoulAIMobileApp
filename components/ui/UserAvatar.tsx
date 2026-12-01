import { Palette } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { normalize } from "@/utils/responsive";
import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View, ViewStyle } from "react-native";
import { UserInitialsAvatar } from "./UserInitialsAvatar";

interface UserAvatarProps {
  size?: number;
  style?: ViewStyle | ViewStyle[];
}

/** The signed-in user's photo, or their initials if there's no photo or it fails to load. */
export const UserAvatar = ({ size = 36, style }: UserAvatarProps) => {
  const user = useAppSelector((state) => state.auth.user);
  const photo = user?.profile_photo || null;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);

  return (
    <View style={[styles.avatarContainer, { width: size, height: size, borderRadius: size / 2 }, style]}>
      {photo && !failed ? (
        <Image source={{ uri: photo }} style={styles.avatar} onError={() => setFailed(true)} />
      ) : (
        <UserInitialsAvatar name={user?.full_name || "User"} textSize={normalize(size * 0.4)} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  avatarContainer: {
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    overflow: "hidden",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
});
