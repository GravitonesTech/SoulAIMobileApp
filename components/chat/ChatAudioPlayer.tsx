import { SoundCover } from "@/components/soul/SoundCover";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type RecommendedSound = {
  id: number;
  sound: string;
  short_name: string;
  description: string;
  image: string;
};

interface ChatAudioPlayerProps {
  sound: RecommendedSound;
  sessionId?: string;
  therapy?: string;
  selected_therapy?: string;
  showNewChatButton?: string;
}

let activePlayer: any = null;

const safePlay = (player: any) => {
  if (!player) return;
  try {
    const res = player.play();
    if (res && typeof res.catch === "function") {
      res.catch((e: any) => {
        console.warn("[ChatAudioPlayer] Failed to play player:", e);
      });
    }
  } catch (e) {
    console.warn("[ChatAudioPlayer] Failed to play player synchronously:", e);
  }
};

const safePause = (player: any) => {
  if (!player) return;
  try {
    const res = player.pause();
    if (res && typeof res.catch === "function") {
      res.catch((e: any) => {
        console.warn("[ChatAudioPlayer] Failed to pause player:", e);
      });
    }
  } catch (e) {
    console.warn("[ChatAudioPlayer] Failed to pause player synchronously:", e);
  }
};

const safeSeekTo = (player: any, seconds: number) => {
  if (!player) return;
  try {
    const res = player.seekTo(seconds);
    if (res && typeof res.catch === "function") {
      res.catch((e: any) => {
        console.warn("[ChatAudioPlayer] Failed to seek player:", e);
      });
    }
  } catch (e) {
    console.warn("[ChatAudioPlayer] Failed to seek player synchronously:", e);
  }
};

export const ChatAudioPlayer = ({
  sound,
  sessionId,
  therapy,
  selected_therapy,
  showNewChatButton,
}: ChatAudioPlayerProps) => {
  const router = useRouter();
  const player = useAudioPlayer(sound.sound);
  const status = useAudioPlayerStatus(player);
  const isFocused = useIsFocused();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!isFocused) {
      safePause(player);
      if (activePlayer === player) {
        activePlayer = null;
      }
    }
  }, [isFocused, player]);

  useEffect(() => {
    // When this player starts playing, pause any other active player
    if (status.playing) {
      if (activePlayer && activePlayer !== player) {
        safePause(activePlayer);
      }
      activePlayer = player;
    }
  }, [status.playing, player]);

  useEffect(() => {
    // Cleanup on unmount: pause player and clear activePlayer reference if it is this player
    return () => {
      if (player) {
        safePause(player);
      }
      if (activePlayer === player) {
        activePlayer = null;
      }
    };
  }, [player]);

  const handlePlayPause = () => {
    if (status.playing) {
      safePause(player);
    } else {
      // Safeguard: seek to 0 if near the end of track
      if (status.duration > 0 && status.currentTime >= status.duration - 0.5) {
        safeSeekTo(player, 0);
      }
      safePlay(player);
    }
  };

  const handleCardPress = () => {
    if (player) {
      safePause(player);
    }
    router.push({
      pathname: "/sound-healing-flow/now-playing",
      params: {
        id: String(sound.id),
        title: sound.short_name,
        artist_name: "Soul AI",
        image: sound.image,
        url: sound.sound,
        startTime: String(status.currentTime),
        from: "chat",
        sessionId: sessionId || "",
        therapy: therapy || "",
        selected_therapy: selected_therapy || "",
        showNewChatButton: showNewChatButton || "",
      },
    });
  };

  const handleDismiss = () => {
    safePause(player);
    if (activePlayer === player) {
      activePlayer = null;
    }
    setIsVisible(false);
  };

  const progressPercent = status.duration > 0 ? (status.currentTime / status.duration) * 100 : 0;

  if (!isVisible) return null;

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleDismiss}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Dismiss sound"
      >
        <Feather name="x" size={14} color={Palette.textMuted} />
      </TouchableOpacity>

      <View style={styles.mainRow}>
        <TouchableOpacity
          style={styles.contentPressable}
          activeOpacity={0.7}
          onPress={handleCardPress}
        >
          <View style={styles.textContainer}>
            <Text style={styles.label}>Listen to</Text>
            <Text style={styles.title} numberOfLines={1}>
              {(sound.short_name || "").trim()}
            </Text>
            <Text style={styles.description} numberOfLines={1}>
              {(sound.description || "").trim()}
            </Text>
          </View>
          <SoundCover
            id={sound.id}
            title={sound.short_name}
            image={sound.image}
            size={48}
            radius={14}
            style={styles.artwork}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.playButton}
          onPress={handlePlayPause}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={status.playing ? "Pause" : "Play"}
        >
          <Feather
            name={status.playing ? "pause" : "play"}
            size={20}
            color={Palette.ink}
            style={status.playing ? undefined : { marginLeft: 2 }}
          />
        </TouchableOpacity>
      </View>

      {/* Progress Bar Track */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    alignSelf: "flex-start",
    width: 290,
    marginBottom: 10,
    position: "relative",
    overflow: "hidden",
  },
  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Palette.textMuted,
    marginBottom: 2,
  },
  title: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
    marginBottom: 2,
  },
  description: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
  },
  contentPressable: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: Palette.surfaceRaised,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Palette.accent,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 28, // keeps clear of the dismiss button in the top-right corner
  },
  progressContainer: {
    height: 4,
    backgroundColor: Palette.surfaceRaised,
    width: "100%",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: Palette.accent,
  },
  closeButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
});
