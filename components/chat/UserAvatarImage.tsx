/** A round photo with an initials fallback (for people other than the signed-in user). */
import { FontFamily, Palette } from "@/constants/theme";
import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const initialsOf = (name: string) =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

export function UserAvatarImage({ uri, name, size = 40 }: { uri?: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={styles.img} onError={() => setFailed(true)} />
      ) : (
        <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initialsOf(name)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: "hidden",
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  img: { width: "100%", height: "100%" },
  text: { fontFamily: FontFamily.semibold, color: Palette.accentInk },
});
