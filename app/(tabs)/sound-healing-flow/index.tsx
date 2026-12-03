import { EmptyState } from "@/components/illustrations";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { SText } from "@/components/soul";
import { SoundCover } from "@/components/soul/SoundCover";
import { Palette, Space, TextStyles, fgA } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { moderateScale, wp } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { goBack } from "@/utils/navigation";

const getSubcategoryName = (
  subcategoryId: number | string | null | undefined,
  subcategories: any[],
) => {
  if (!subcategoryId) return "";
  const sub = subcategories.find((s) => String(s.id) === String(subcategoryId));
  return sub ? (sub.name || "").trim() : "";
};

type Sound = {
  id: number;
  short_name: string;
  description: string;
  image: string;
  sound: string;
  category_id: number;
  artist_name?: string | null;
  subcategory_id?: number | null;
};

type Category = {
  id: number;
  name: string;
  description: string;
  image: string;
  status: boolean;
  sounds?: Sound[];
};

export default function SoundHealingScreen() {
  const router = useRouter();
  const { from, sessionId, therapy, selected_therapy, showNewChatButton } = useLocalSearchParams<{
    from?: string;
    sessionId?: string;
    therapy?: string;
    selected_therapy?: string;
    showNewChatButton?: string;
  }>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isFocused = useIsFocused();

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

  const fetchData = useCallback(async (showLoadingIndicator = true) => {
    try {
      if (showLoadingIndicator) setLoading(true);
      const subRes = await apiClient.get(ENDPOINTS.master.soundSubcategories);
      if (subRes.success && subRes.data) {
        setSubcategories(subRes.data);
      }

      const catRes = await apiClient.get(ENDPOINTS.master.soundCategories);
      if (catRes.success && catRes.data) {
        const fetchedCats: Category[] = catRes.data;

        if (fetchedCats.length > 0) {
          const catsWithSounds = await Promise.all(
            fetchedCats.map(async (cat) => {
              const soundRes = await apiClient.get(ENDPOINTS.master.categorySounds(cat.id));
              let sounds: Sound[] = [];
              if (soundRes.success && soundRes.data) {
                sounds = soundRes.data;
              }
              return { ...cat, sounds };
            }),
          );

          // Filter out categories that have no sounds
          const categoriesWithMusic = catsWithSounds.filter(
            (cat) => cat.sounds && cat.sounds.length > 0,
          );
          setCategories(categoriesWithMusic);
        } else {
          setCategories([]);
        }
      }
    } catch (error) {
      console.error("Error fetching sound categories:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData(true);
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData(false);
  }, [fetchData]);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <View style={styles.flex1}>
          <AppHeader
            title="Sound Healing"
            leftIcon="arrow-left"
            onLeftPress={() => {
              if (from === "chat") {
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
              } else {
                goBack();
              }
            }}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              (loading || categories.length === 0) && { flexGrow: 1, justifyContent: "center" },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Palette.accentFg}
                colors={[Palette.accentFg]}
                progressBackgroundColor={Palette.surface}
              />
            }
          >
            {loading ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Palette.accentFg} />
              </View>
            ) : categories.length === 0 ? (
              <EmptyState
                illustration="sound"
                title="Your sound library is warming up"
                message="Calming soundscapes will appear here soon. Pull down to refresh."
              />
            ) : (
              <>
                <View style={styles.intro}>
                  <SText variant="title">Sounds to settle into</SText>
                  <SText variant="bodySmall" color={Palette.textMuted}>
                    Put on headphones, breathe, and let it play.
                  </SText>
                </View>
                {categories.map((category, catIndex) => (
                  <View key={category.id} style={styles.sectionContainer}>
                    <TouchableOpacity
                      style={styles.sectionHeader}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel={`See all ${category.name || ""} sounds`}
                      onPress={() =>
                        router.push({
                          pathname: "/sound-healing-flow/sound-category",
                          params: { title: category.name, id: category.id },
                        })
                      }
                    >
                      <Text style={styles.sectionTitle} numberOfLines={1}>
                        {category.name || ""}
                      </Text>
                      <View style={styles.sectionArrow}>
                        <Feather name="arrow-right" size={18} color={Palette.text} />
                      </View>
                    </TouchableOpacity>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.horizontalScrollContent}
                    >
                      {category.sounds && category.sounds.length > 0 ? (
                        category.sounds.map((sound, soundIndex) => {
                          const sub = getSubcategoryName(sound.subcategory_id, subcategories);
                          const artist = sound.artist_name;
                          const subtitle =
                            sub && artist ? `${sub} • ${artist}` : sub || artist || "";
                          return (
                            <TouchableOpacity
                              key={sound.id}
                              style={styles.card}
                              activeOpacity={0.9}
                              accessibilityRole="button"
                              accessibilityLabel={`Play ${sound.short_name}`}
                              onPress={() =>
                                router.push({
                                  pathname: "/sound-healing-flow/now-playing",
                                  params: {
                                    id: sound.id,
                                    url: sound.sound,
                                    title: sound.short_name,
                                    artist: sound.artist_name || category.name,
                                    image: sound.image || category.image,
                                    categoryId: category.id,
                                    artist_name: sound.artist_name || "",
                                    subcategory_id: sound.subcategory_id
                                      ? String(sound.subcategory_id)
                                      : "",
                                  },
                                })
                              }
                            >
                              <View>
                                <SoundCover
                                  id={sound.id}
                                  title={sound.short_name}
                                  subcategory={sub}
                                  category={category.name}
                                  image={sound.image}
                                />
                                <View style={styles.playDot}>
                                  <Feather name="play" size={15} color={Palette.accentInk} />
                                </View>
                              </View>
                              <View style={styles.tileText}>
                                <Text style={styles.cardTitle} numberOfLines={1}>
                                  {sound.short_name}
                                </Text>
                                {subtitle ? (
                                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                                    {subtitle}
                                  </Text>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })
                      ) : (
                        <Text style={styles.noSoundsText}>No sounds available</Text>
                      )}
                    </ScrollView>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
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
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: moderateScale(40),
  },
  intro: {
    paddingHorizontal: Space.screen,
    paddingTop: Space.sm,
    gap: 4,
  },
  sectionContainer: {
    marginTop: Space.xxl,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.screen,
    marginBottom: Space.md,
    minHeight: 44,
  },
  sectionTitle: {
    ...TextStyles.h2,
    color: Palette.text,
    flex: 1,
    marginRight: Space.md,
  },
  sectionArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  horizontalScrollContent: {
    paddingHorizontal: Space.screen,
    gap: Space.md,
  },
  card: {
    width: wp(42),
  },
  tile: {
    minHeight: 170,
    padding: 14,
    justifyContent: "space-between",
  },
  tileTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: fgA(0.08),
  },
  playDot: {
    position: "absolute",
    right: 10,
    bottom: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 2,
  },
  tileText: {
    gap: 2,
    marginTop: 10,
  },
  cardTitle: {
    ...TextStyles.heading,
    color: Palette.text,
  },
  cardSubtitle: {
    ...TextStyles.caption,
    color: Palette.textMuted,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  nothingFoundText: {
    ...TextStyles.body,
    color: Palette.textMuted,
  },
  noSoundsText: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
    paddingVertical: Space.xl,
  },
});
