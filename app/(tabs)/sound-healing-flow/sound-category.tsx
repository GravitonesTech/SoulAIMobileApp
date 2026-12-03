import { SoundCover } from "@/components/soul/SoundCover";
import { EmptyState, Skeleton } from "@/components/illustrations";
import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { Palette, Space, TextStyles, fgA } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { moderateScale } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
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

export default function SoundCategoryScreen() {
  const { title, id } = useLocalSearchParams();
  const router = useRouter();
  const categoryTitle = title || "FOCUS & FLOW";
  const categoryId = id ? Number(id) : null;

  const [sounds, setSounds] = useState<Sound[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSounds = useCallback(
    async (showLoadingIndicator = true) => {
      if (!categoryId) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      try {
        if (showLoadingIndicator) setLoading(true);
        const subRes = await apiClient.get(ENDPOINTS.master.soundSubcategories);
        if (subRes.success && subRes.data) {
          setSubcategories(subRes.data);
        }

        const res = await apiClient.get(ENDPOINTS.master.categorySounds(categoryId));
        if (res.success && res.data) {
          setSounds(res.data);
        } else {
          setSounds([]);
        }
      } catch (error) {
        console.error("Error fetching category sounds:", error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [categoryId],
  );

  useEffect(() => {
    fetchSounds(true);
  }, [fetchSounds]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSounds(false);
  }, [fetchSounds]);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <View style={styles.flex1}>
          <AppHeader title="Sound Healing" leftIcon="arrow-left" />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              (loading || sounds.length === 0) && { flexGrow: 1 },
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
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{String(categoryTitle)}</Text>
              {!loading && sounds.length > 0 ? (
                <Text style={styles.sectionMeta}>
                  {sounds.length} {sounds.length === 1 ? "sound" : "sounds"}
                </Text>
              ) : null}
            </View>

            {loading ? (
              <View style={styles.gridContainer}>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} width="47%" height={180} radius={24} />
                ))}
              </View>
            ) : sounds.length === 0 ? (
              <EmptyState
                illustration="sound"
                title="New sounds coming soon"
                message="We're adding tracks to this collection. Explore another category in the meantime."
                actionLabel="Back to sounds"
                onAction={() => goBack()}
              />
            ) : (
              <View style={styles.gridContainer}>
                {sounds.map((item, index) => {
                  const sub = getSubcategoryName(item.subcategory_id, subcategories);
                  const artist = item.artist_name;
                  const subtitle = sub && artist ? `${sub} • ${artist}` : sub || artist || "";
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.card}
                      activeOpacity={0.9}
                      accessibilityRole="button"
                      accessibilityLabel={`Play ${item.short_name}`}
                      onPress={() =>
                        router.push({
                          pathname: "/sound-healing-flow/now-playing",
                          params: {
                            id: item.id,
                            url: item.sound,
                            title: item.short_name,
                            artist: item.artist_name || categoryTitle,
                            image: item.image,
                            categoryId: categoryId,
                            artist_name: item.artist_name || "",
                            subcategory_id: item.subcategory_id ? String(item.subcategory_id) : "",
                          },
                        })
                      }
                    >
                      <View>
                        <SoundCover
                          id={item.id}
                          title={item.short_name}
                          subcategory={sub}
                          category={categoryTitle ? String(categoryTitle) : undefined}
                          image={item.image}
                        />
                        <View style={styles.playDot}>
                          <Feather name="play" size={15} color={Palette.accentInk} />
                        </View>
                      </View>
                      <View style={styles.tileText}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {item.short_name}
                        </Text>
                        {subtitle ? (
                          <Text style={styles.cardSubtitle} numberOfLines={1}>
                            {subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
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
  sectionHeader: {
    paddingHorizontal: Space.screen,
    marginTop: Space.sm,
    marginBottom: Space.xl,
    gap: 4,
  },
  sectionTitle: {
    ...TextStyles.display,
    color: Palette.text,
  },
  sectionMeta: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: Space.screen,
  },
  card: {
    width: "48%",
    marginBottom: Space.md,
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
    marginTop: moderateScale(40),
  },
  nothingFoundText: {
    ...TextStyles.body,
    color: Palette.textMuted,
  },
});
