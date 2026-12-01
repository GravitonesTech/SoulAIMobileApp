import { SoundCover } from "@/components/soul/SoundCover";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { GlowOrb } from "@/components/soul";
import { Gradients, Palette, Radius, Space, TextStyles, fgA } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { moderateScale, wp } from "@/utils/responsive";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useIsFocused } from "@react-navigation/native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const getSubcategoryName = (
  subcategoryId: number | string | null | undefined,
  subcategories: any[],
) => {
  if (!subcategoryId) return "";
  const sub = subcategories.find((s) => String(s.id) === String(subcategoryId));
  return sub ? (sub.name || "").trim() : "";
};

export default function NowPlayingScreen() {
  const router = useRouter();
  const {
    title,
    artist,
    image,
    url,
    id,
    categoryId,
    artist_name,
    subcategory_id,
    startTime,
    from,
    sessionId,
    therapy,
    selected_therapy,
    showNewChatButton,
  } = useLocalSearchParams<{
    title?: string;
    artist?: string;
    image?: string;
    url?: string;
    id?: string;
    categoryId?: string;
    artist_name?: string;
    subcategory_id?: string;
    startTime?: string;
    from?: string;
    sessionId?: string;
    therapy?: string;
    selected_therapy?: string;
    showNewChatButton?: string;
  }>();

  const [sounds, setSounds] = useState<any[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);

  useEffect(() => {
    const fetchSubcategoriesAndSounds = async () => {
      try {
        const subRes = await apiClient.get(ENDPOINTS.master.soundSubcategories);
        if (subRes.success && subRes.data) {
          setSubcategories(subRes.data);
        }
      } catch (error) {
        console.error("Error fetching subcategories:", error);
      }

      if (!categoryId) return;
      try {
        const res = await apiClient.get(ENDPOINTS.master.categorySounds(Number(categoryId)));
        if (res.success && res.data) {
          setSounds(res.data);
        }
      } catch (error) {
        console.error("Error fetching category sounds:", error);
      }
    };
    fetchSubcategoriesAndSounds();
  }, [categoryId]);

  const handleNext = () => {
    if (!sounds.length) return;
    const currentIndex = sounds.findIndex((s) => String(s.id) === String(id));
    if (currentIndex !== -1 && currentIndex < sounds.length - 1) {
      const nextTrack = sounds[currentIndex + 1];
      router.setParams({
        id: String(nextTrack.id),
        url: nextTrack.sound,
        title: nextTrack.short_name,
        image: nextTrack.image,
        artist: nextTrack.artist_name || artist,
        artist_name: nextTrack.artist_name || "",
        subcategory_id: nextTrack.subcategory_id ? String(nextTrack.subcategory_id) : "",
      });
    }
  };

  const handlePrev = () => {
    if (!sounds.length) return;
    const currentIndex = sounds.findIndex((s) => String(s.id) === String(id));
    if (currentIndex > 0) {
      const prevTrack = sounds[currentIndex - 1];
      router.setParams({
        id: String(prevTrack.id),
        url: prevTrack.sound,
        title: prevTrack.short_name,
        image: prevTrack.image,
        artist: prevTrack.artist_name || artist,
        artist_name: prevTrack.artist_name || "",
        subcategory_id: prevTrack.subcategory_id ? String(prevTrack.subcategory_id) : "",
      });
    }
  };

  const currentTrack = sounds.find((s) => String(s.id) === String(id));
  const displayTitle = title ? String(title) : currentTrack?.short_name || "Unknown Title";
  const displayArtistName = currentTrack?.artist_name || (artist_name ? String(artist_name) : "");
  const subId = currentTrack?.subcategory_id || (subcategory_id ? Number(subcategory_id) : null);
  const subName = getSubcategoryName(subId, subcategories);
  const displaySubtitle =
    subName && displayArtistName
      ? `${subName} by ${displayArtistName}`
      : subName || (displayArtistName ? `by ${displayArtistName}` : "Soul AI");
  const displayImage = image ? String(image) : currentTrack?.image || null;

  const player = useAudioPlayer(url ? String(url) : null);
  const status = useAudioPlayerStatus(player);

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused && player) {
      try {
        player.pause();
      } catch (e) {
        console.warn("Failed to pause player on blur:", e);
      }
    }
  }, [isFocused, player]);

  useEffect(() => {
    if (isFocused && from === "chat") {
      const backAction = () => {
        router.replace({
          pathname: "/chat",
          params: {
            from: "chat",
            sessionId: sessionId || "",
            therapy: therapy || "",
            selected_therapy: selected_therapy || "",
            showNewChatButton: showNewChatButton || "",
          },
        } as any);
        return true;
      };

      const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
      return () => backHandler.remove();
    }
  }, [isFocused, from, sessionId, therapy, selected_therapy, showNewChatButton]);

  const hasSoughtRef = useRef(false);

  useEffect(() => {
    if (player && url) {
      if (startTime && !hasSoughtRef.current) {
        hasSoughtRef.current = true;
        console.log("[NowPlaying] Received startTime parameter:", startTime);
        try {
          player.seekTo(Number(startTime));
        } catch (e) {
          console.warn("Failed to seek to startTime:", e);
        }
      }
      player.play();
    }
  }, [player, url, startTime]);

  const handlePlayPause = () => {
    if (player.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (!url) {
      Toast.show({ type: "error", text1: "Error", text2: "No audio URL available." });
      return;
    }
    try {
      setIsDownloading(true);
      const safeTitle = displayTitle.replace(/[^a-zA-Z0-9]/g, "_");
      const fileName = `${safeTitle}.mp3`;

      const localUri = FileSystem.cacheDirectory + fileName;
      const downloadRes = await FileSystem.downloadAsync(String(url), localUri);

      if (downloadRes.status !== 200) {
        throw new Error("Download failed");
      }

      const soulAiDir = FileSystem.documentDirectory + "SoulAI/";
      const dirInfo = await FileSystem.getInfoAsync(soulAiDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(soulAiDir, { intermediates: true });
      }

      const destUri = soulAiDir + fileName;
      await FileSystem.moveAsync({ from: localUri, to: destUri });

      Toast.show({
        type: "success",
        text1: "Success",
        text2: "Audio saved to internal storage!",
      });
    } catch (error) {
      console.error(error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Something went wrong while downloading.",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const totalSeconds = Math.floor(seconds || 0);
    const minutes = Math.floor(totalSeconds / 60);
    const sec = totalSeconds % 60;
    return `${minutes}:${sec < 10 ? "0" : ""}${sec}`;
  };

  const [isSeeking, setIsSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [sliderValueProp, setSliderValueProp] = useState(0);

  useEffect(() => {
    if (!isSeeking) {
      setSliderValueProp(status.currentTime);
    }
  }, [status.currentTime, isSeeking]);

  const currentDisplayValue = isSeeking ? seekValue : status.currentTime;
  const progressPercent = status.duration > 0 ? (currentDisplayValue / status.duration) * 100 : 0;

  const currentIndex = sounds.findIndex((s) => String(s.id) === String(id));
  const hasPrev = sounds.length > 0 && currentIndex > 0;
  const hasNext = sounds.length > 0 && currentIndex !== -1 && currentIndex < sounds.length - 1;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={Gradients.accentHero}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.7 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <View style={styles.flex1}>
          {/* Header */}
          <AppHeader
            title="Now Playing"
            leftIcon="arrow-left"
            titleColor={Palette.text}
            iconColor={Palette.text}
            onLeftPress={() => {
              if (from === "chat") {
                router.replace({
                  pathname: "/sound-healing-flow",
                  params: {
                    from: "chat",
                    sessionId: sessionId || "",
                    therapy: therapy || "",
                    selected_therapy: selected_therapy || "",
                    showNewChatButton: showNewChatButton || "",
                  },
                } as any);
              } else {
                router.back();
              }
            }}
          />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Artwork lit by a soft lime glow */}
            <View style={styles.artworkContainer}>
              <GlowOrb size={ORB_SIZE} pulse style={styles.orb} />
              <SoundCover
                id={String(currentTrack?.id ?? displayTitle)}
                title={displayTitle}
                subcategory={subName}
                image={displayImage}
                size={wp(52)}
                style={styles.artwork}
              />
            </View>

            {/* Title and Subtitle */}
            <View style={styles.infoContainer}>
              <Text style={styles.title} numberOfLines={2}>
                {displayTitle}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {displaySubtitle}
              </Text>
            </View>

            {/* Slider */}
            <View style={styles.sliderContainer}>
              <View style={{ justifyContent: "center", height: 40 }}>
                <View style={styles.sliderTrack}>
                  <View style={[styles.sliderFill, { width: `${progressPercent}%` }]} />
                  <View style={styles.sliderThumb} />
                </View>
                <Slider
                  style={{ position: "absolute", width: "100%", height: 40 }}
                  minimumValue={0}
                  maximumValue={status.duration > 0 ? status.duration : 1}
                  value={sliderValueProp}
                  minimumTrackTintColor="transparent"
                  maximumTrackTintColor="transparent"
                  thumbTintColor="transparent"
                  onSlidingStart={() => {
                    setIsSeeking(true);
                    setSeekValue(sliderValueProp);
                  }}
                  onValueChange={(value) => {
                    setSeekValue(value);
                  }}
                  onSlidingComplete={(value) => {
                    player.seekTo(value);
                    setTimeout(() => {
                      setIsSeeking(false);
                    }, 200);
                  }}
                />
              </View>
              <View style={styles.timeContainer}>
                <Text style={styles.timeText}>{formatTime(currentDisplayValue)}</Text>
                <Text style={styles.timeText}>{formatTime(status.duration)}</Text>
              </View>
            </View>

            {/* Controls */}
            <View style={styles.controlsContainer}>
              <TouchableOpacity style={styles.sideButton} accessibilityLabel="Audio effects">
                <MaterialCommunityIcons name="dolby" size={20} color={Palette.textSoft} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handlePrev}
                disabled={!hasPrev}
                style={[styles.skipButton, { opacity: hasPrev ? 1 : 0.35 }]}
                accessibilityRole="button"
                accessibilityLabel="Previous track"
              >
                <Feather name="skip-back" size={26} color={Palette.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.playButton}
                activeOpacity={0.85}
                onPress={handlePlayPause}
                accessibilityRole="button"
                accessibilityLabel={player.playing ? "Pause" : "Play"}
              >
                <Feather
                  name={player.playing ? "pause" : "play"}
                  size={30}
                  color={Palette.ink}
                  style={!player.playing ? { marginLeft: 4 } : {}}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleNext}
                disabled={!hasNext}
                style={[styles.skipButton, { opacity: hasNext ? 1 : 0.35 }]}
                accessibilityRole="button"
                accessibilityLabel="Next track"
              >
                <Feather name="skip-forward" size={26} color={Palette.text} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDownload}
                disabled={isDownloading}
                style={styles.sideButton}
                accessibilityRole="button"
                accessibilityLabel="Download"
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color={Palette.accentFg} />
                ) : (
                  <Feather name="download" size={19} color={Palette.textSoft} />
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </View>
  );
}

const ORB_SIZE = wp(92);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Space.xxl,
    paddingBottom: moderateScale(30),
    justifyContent: "space-between",
  },
  safeArea: {
    flex: 1,
  },
  artworkContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: ORB_SIZE * 0.9,
    marginTop: Space.sm,
  },
  orb: {
    position: "absolute",
  },
  artwork: {
    width: wp(52),
    height: wp(52),
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: fgA(0.18),
    backgroundColor: Palette.surface,
  },
  infoContainer: {
    alignItems: "center",
    marginTop: Space.lg,
    gap: 6,
  },
  title: {
    ...TextStyles.title,
    color: Palette.text,
    textAlign: "center",
  },
  subtitle: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
    textAlign: "center",
  },
  sliderContainer: {
    marginTop: Space.xxl,
  },
  sliderTrack: {
    height: 4,
    backgroundColor: fgA(0.12),
    borderRadius: 2,
    flexDirection: "row",
    alignItems: "center",
  },
  sliderFill: {
    width: "15%",
    height: "100%",
    backgroundColor: Palette.accent,
    borderRadius: 2,
  },
  sliderThumb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Palette.accent,
    marginLeft: -6,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Space.sm,
  },
  timeText: {
    ...TextStyles.micro,
    color: Palette.textMuted,
  },
  controlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Space.xxl,
    paddingBottom: Space.md,
  },
  sideButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  skipButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Palette.mist,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 6,
  },
});
