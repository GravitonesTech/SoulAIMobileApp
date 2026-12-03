/**
 * My notes: messages the user saved from Soul (affirmations, coping tips). Read, read aloud,
 * share or delete.
 */
import { EmptyState, SkeletonList } from "@/components/illustrations";
import { IconButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius, Space } from "@/constants/theme";
import { haptics } from "@/utils/haptics";
import { goBack } from "@/utils/navigation";
import { SavedNote, soulChat } from "@/utils/soulChat";
import { toast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

function when(s: string) {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function NotesScreen() {
  const [notes, setNotes] = useState<SavedNote[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await soulChat.listNotes();
    setNotes(res.success && res.data ? res.data : []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        Speech.stop();
        setSpeaking(null);
      };
    }, [load]),
  );

  const remove = (n: SavedNote) =>
    Alert.alert("Delete this note?", "It will be removed from My notes.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setNotes((prev) => prev?.filter((x) => x.id !== n.id) ?? prev);
          const res = await soulChat.deleteNote(n.id);
          if (!res.success) {
            toast.error("Couldn’t delete", "Please try again.");
            load();
          }
        },
      },
    ]);

  const speak = (n: SavedNote) => {
    haptics.selection();
    Speech.stop();
    if (speaking === n.id) {
      setSpeaking(null);
      return;
    }
    setSpeaking(n.id);
    Speech.speak(n.text, { language: "en-IN", rate: 0.95, onDone: () => setSpeaking(null), onStopped: () => setSpeaking(null) });
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => goBack("/profile")} />
          <SText variant="heading">My notes</SText>
          <View style={{ width: 44 }} />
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
          {notes === null ? (
            <SkeletonList count={4} />
          ) : notes.length === 0 ? (
            <EmptyState
              illustration="journey"
              title="Nothing saved yet"
              message="When Soul says something you want to keep, tap the bookmark under the message."
              actionLabel="Talk to Soul"
              actionIcon="message-circle"
              onAction={() => router.push("/(tabs)/talk" as any)}
            />
          ) : (
            notes.map((n, i) => (
              <Animated.View key={n.id} entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(240)} style={styles.card}>
                <Feather name="bookmark" size={16} color={Palette.accentFg} />
                <Text style={styles.text}>{n.text}</Text>
                <View style={styles.foot}>
                  <Text style={styles.date}>{when(n.created_at)}</Text>
                  <View style={styles.actions}>
                    <Pressable onPress={() => speak(n)} hitSlop={8} accessibilityRole="button" accessibilityLabel={speaking === n.id ? "Stop reading" : "Read aloud"}>
                      <Feather name={speaking === n.id ? "square" : "volume-2"} size={18} color={Palette.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => Share.share({ message: n.text }).catch(() => {})} hitSlop={8} accessibilityRole="button" accessibilityLabel="Share">
                      <Feather name="share" size={18} color={Palette.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => remove(n)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete">
                      <Feather name="trash-2" size={18} color={Palette.textMuted} />
                    </Pressable>
                  </View>
                </View>
              </Animated.View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Space.screen, paddingVertical: Space.sm },
  scroll: { padding: Space.screen, gap: Space.md, paddingBottom: 60, flexGrow: 1 },
  card: {
    padding: Space.lg,
    gap: 10,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  text: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 24, color: Palette.text },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  date: { fontFamily: FontFamily.medium, fontSize: 12, color: Palette.textSubtle },
  actions: { flexDirection: "row", gap: 18 },
});
