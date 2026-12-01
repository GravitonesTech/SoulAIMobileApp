import { RecentTherapistCard } from "@/components/therapist/RecentTherapistCard";
import { TherapistFilterModal } from "@/components/therapist/TherapistFilterModal";
import { TherapistListItem } from "@/components/therapist/TherapistListItem";
import { TherapistSearchBar } from "@/components/therapist/TherapistSearchBar";
import { TopTherapistsList } from "@/components/therapist/TopTherapistsList";
import { UpcomingAppointments } from "@/components/therapist/UpcomingAppointments";
import { Chip, Screen, SText } from "@/components/soul";
import { ErrorView } from "@/components/ui/ErrorView";
import { ENDPOINTS } from "@/constants/endpoints";
import { Palette } from "@/constants/theme";
import { useAppConfirmation } from "@/hooks/useAppConfirmation";
import { Appointment, Therapist } from "@/types/therapist";
import { apiClient } from "@/utils/api";
import { toast } from "@/utils/toast";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { EmptyState, SkeletonCard, SkeletonList } from "@/components/illustrations";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

export default function HumanTherapistsScreen() {
  const router = useRouter();
  // This screen is now a tab root (no back button), so the `from=chat` back-navigation
  // params are no longer consumed here.
  useLocalSearchParams<{
    from?: string;
    sessionId?: string;
    therapy?: string;
    selected_therapy?: string;
    showNewChatButton?: string;
  }>();
  const { showConfirmation } = useAppConfirmation();
  const [searchText, setSearchText] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [searchedTherapists, setSearchedTherapists] = useState<Therapist[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [pastAppointments, setPastAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isAppointmentsLoading, setIsAppointmentsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filter states
  const [activeFilters, setActiveFilters] = useState({
    therapy: "All Therapy Types",
    availability: "Any time",
    experience: 1,
    rating: "Any rating",
  });

  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [therapyOptions, setTherapyOptions] = useState<string[]>(["All Therapy Types"]);

  // Fetch therapy options on mount
  useEffect(() => {
    const fetchTherapies = async () => {
      try {
        const response = await apiClient.get<{ name: string }[]>(ENDPOINTS.master.therapies, {
          showToastOnError: false,
        });
        if (response.success && response.data) {
          const names = response.data.map((t) => t.name);
          setTherapyOptions(["All Therapy Types", ...names]);
        }
      } catch (err) {
        console.warn("Failed to fetch therapies master:", err);
      }
    };
    fetchTherapies();
  }, []);

  const handleOpenFilter = () => {
    setIsFilterVisible(true);
  };

  const handleCancelFilter = () => {
    setIsFilterVisible(false);
  };

  const handleApplyFilter = (filters: typeof activeFilters) => {
    setActiveFilters(filters);
    setIsFilterVisible(false);
  };

  const fetchTherapistsAndAppointments = useCallback(async () => {
    setIsLoading(true);
    setIsAppointmentsLoading(true);
    setError(null);

    const [therapistsRes, appointmentsRes] = await Promise.allSettled([
      apiClient.get<Therapist[]>(ENDPOINTS.users.topRatedTherapists, { showToastOnError: false }),
      apiClient.get<{ upcoming: Appointment[]; past: any[] }>(ENDPOINTS.users.myAppointments, {
        showToastOnError: false,
      }),
    ]);

    if (
      therapistsRes.status === "fulfilled" &&
      therapistsRes.value.success &&
      therapistsRes.value.data
    ) {
      setTherapists(therapistsRes.value.data);
    } else {
      const msg =
        therapistsRes.status === "fulfilled" ? therapistsRes.value.message : "Network error";
      setError(msg || "Failed to load therapists");
    }
    setIsLoading(false);

    if (
      appointmentsRes.status === "fulfilled" &&
      appointmentsRes.value.success &&
      appointmentsRes.value.data
    ) {
      setUpcomingAppointments(appointmentsRes.value.data.upcoming || []);
      setPastAppointments(appointmentsRes.value.data.past || []);
    }
    setIsAppointmentsLoading(false);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTherapistsAndAppointments();
    setRefreshing(false);
  }, [fetchTherapistsAndAppointments]);

  useFocusEffect(
    useCallback(() => {
      fetchTherapistsAndAppointments();
    }, [fetchTherapistsAndAppointments]),
  );

  const performSearch = useCallback(async (query: string, filters: typeof activeFilters) => {
    const trimmed = query.trim();
    const hasActiveFilters =
      filters.therapy !== "All Therapy Types" ||
      filters.availability !== "Any time" ||
      filters.experience > 1 ||
      filters.rating !== "Any rating";

    if (!trimmed && !hasActiveFilters) {
      setSearchedTherapists([]);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const params: any = {
        page: 1,
        page_size: 10,
      };

      if (trimmed) {
        params.search_query = trimmed;
      }
      if (filters.therapy !== "All Therapy Types") {
        params.therapy_type = filters.therapy;
      }
      if (filters.availability !== "Any time") {
        params.available_time = filters.availability;
      }
      if (filters.experience > 1) {
        params.experience_level = filters.experience;
      }
      if (filters.rating !== "Any rating") {
        const ratingVal = parseFloat(filters.rating.split(" ")[0]);
        if (!isNaN(ratingVal)) {
          params.min_rating = ratingVal;
        }
      }

      const response = await apiClient.get<{
        total_count: number;
        page: number;
        page_size: number;
        total_pages: number;
        therapists: Therapist[];
      }>(ENDPOINTS.users.getAllTherapists, { params, showToastOnError: false });

      if (response.success && response.data) {
        setSearchedTherapists(response.data.therapists || []);
      } else {
        setSearchError(response.message || "Failed to search therapists");
      }
    } catch {
      setSearchError("An unexpected network error occurred");
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const hasActiveFilters =
      activeFilters.therapy !== "All Therapy Types" ||
      activeFilters.availability !== "Any time" ||
      activeFilters.experience > 1 ||
      activeFilters.rating !== "Any rating";

    if (searchText.trim() || hasActiveFilters) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
      setSearchedTherapists([]);
      setSearchError(null);
    }

    const handler = setTimeout(() => {
      performSearch(searchText, activeFilters);
    }, 400);

    return () => {
      clearTimeout(handler);
    };
  }, [searchText, activeFilters, performSearch]);

  const hasActiveFilters =
    activeFilters.therapy !== "All Therapy Types" ||
    activeFilters.availability !== "Any time" ||
    activeFilters.experience > 1 ||
    activeFilters.rating !== "Any rating";

  const showSearchResults = searchText.length > 0 || hasActiveFilters;

  const navigateToTherapistDetails = (
    therapist: Therapist,
    extraParams?: Record<string, string>,
  ) => {
    setSearchText("");
    router.push({
      pathname: "/therapist-details",
      params: {
        id: therapist.id.toString(),
        therapistJson: JSON.stringify(therapist),
        ...extraParams,
      },
    } as any);
  };

  const handleJoinSession = (appointment: Appointment) => {
    router.push({
      pathname: "/call",
      params: {
        appointmentId: appointment.id.toString(),
        peerName: appointment.therapist_name,
        peerPhoto: appointment.therapist_photo || "",
      },
    } as any);
  };

  const handleCancelSession = (appointment: Appointment) => {
    showConfirmation(
      "Cancel Session",
      `Are you sure you want to cancel your session with ${appointment.therapist_name}?`,
      async () => {
        try {
          setIsAppointmentsLoading(true);
          const response = await apiClient.post<any>(
            ENDPOINTS.users.cancelAppointment(appointment.id),
            {},
            { showToastOnError: false },
          );
          if (response.success) {
            toast.success(
              "Cancelled",
              response.message || "Your appointment has been cancelled successfully.",
            );
            fetchTherapistsAndAppointments();
          } else {
            toast.error("Cancel Failed", response.message || "Failed to cancel appointment.");
          }
        } catch (err) {
          console.error("Error cancelling appointment:", err);
          toast.error("Error", "Could not connect to the server.");
        } finally {
          setIsAppointmentsLoading(false);
        }
      },
      {
        cancelLabel: "No",
        confirmLabel: "Yes, Cancel",
      },
    );
  };

  const handleRecentTherapistPress = async (appointment: Appointment) => {
    const extra = {
      showReview: appointment.has_reviewed_therapist ? "false" : "true",
      bookingId: appointment.id.toString(),
      hasReviewed: appointment.has_reviewed_therapist ? "true" : "false",
    };
    // 1. Check if the therapist is already in our loaded `therapists` list (top-rated)
    const existing = therapists.find((t) => t.id === appointment.therapist_id);
    if (existing) {
      navigateToTherapistDetails(existing, extra);
      return;
    }

    // 2. Otherwise, fetch/lookup from all therapists
    try {
      const params = {
        page: 1,
        page_size: 10,
        search_query: appointment.therapist_name.trim(),
      };
      const response = await apiClient.get<{
        therapists: Therapist[];
      }>(ENDPOINTS.users.getAllTherapists, { params, showToastOnError: false });

      if (response.success && response.data?.therapists) {
        const found = response.data.therapists.find((t) => t.id === appointment.therapist_id);
        if (found) {
          navigateToTherapistDetails(found, extra);
          return;
        }
      }
    } catch (err) {
      console.warn("Failed to lookup therapist details:", err);
    }

    // 3. Fallback: construct a partial Therapist object so it doesn't fail
    const fallbackTherapist: Therapist = {
      id: appointment.therapist_id,
      email: appointment.patient_email || "",
      full_name: appointment.therapist_name,
      phone: null,
      profile_photo: appointment.therapist_photo,
      license_number: null,
      specialization: appointment.therapist_specialization || [],
      experience_years: 1,
      bio: "Professional therapist specialized in supporting you.",
      clinic_address: null,
      is_approved: true,
      average_rating: 4.5,
      total_reviews: 0,
      schedules: [],
    };
    navigateToTherapistDetails(fallbackTherapist, extra);
  };

  const completedPastAppointments = pastAppointments.filter(
    (app) => app.appointment_status === "COMPLETED",
  );
  const latestCompleted = completedPastAppointments.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )[0];

  const completedPastAppointment =
    latestCompleted &&
    !(
      latestCompleted.has_reviewed_therapist === true ||
      (latestCompleted.has_reviewed_therapist as any) === 1 ||
      (latestCompleted.has_reviewed_therapist as any) === "true" ||
      (latestCompleted.has_reviewed_therapist as any) === "1" ||
      (latestCompleted.therapist_rating !== null &&
        latestCompleted.therapist_rating !== undefined &&
        Number(latestCompleted.therapist_rating) > 0)
    )
      ? latestCompleted
      : undefined;
  console.log("Completed Past Appointment:", completedPastAppointment);

  const clearFilters = () =>
    setActiveFilters({
      therapy: "All Therapy Types",
      availability: "Any time",
      experience: 1,
      rating: "Any rating",
    });

  // Quick therapy chips: "All" plus the first few therapy types from the master list.
  const quickTherapies = therapyOptions.filter((t) => t !== "All Therapy Types").slice(0, 6);
  if (
    activeFilters.therapy !== "All Therapy Types" &&
    !quickTherapies.includes(activeFilters.therapy)
  ) {
    quickTherapies.unshift(activeFilters.therapy);
  }

  const extraFilterLabels = [
    activeFilters.availability !== "Any time" ? activeFilters.availability : null,
    activeFilters.experience > 1 ? `>= ${activeFilters.experience} yrs` : null,
    activeFilters.rating !== "Any rating" ? activeFilters.rating : null,
  ].filter(Boolean) as string[];

  return (
    <View style={styles.container}>
      <Screen
        withTabBar
        contentStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Palette.accentFg]}
            tintColor={Palette.accentFg}
            progressBackgroundColor={Palette.surface}
          />
        }
      >
        {/* Title */}
        <View style={styles.titleBlock}>
          <SText variant="display" accessibilityRole="header">
            Therapists
          </SText>
          <SText variant="body" color={Palette.textMuted}>
            Certified professionals, on video, when you need more.
          </SText>
        </View>

        {/* Search Bar */}
        <TherapistSearchBar
          value={searchText}
          onChangeText={setSearchText}
          isFocused={isFocused}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onSubmit={() => performSearch(searchText, activeFilters)}
          showClear={searchText.length > 0}
          onClear={() => setSearchText("")}
          onFilterPress={handleOpenFilter}
        />

        {/* Filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsRow}
        >
          <Chip
            label="All"
            selected={activeFilters.therapy === "All Therapy Types"}
            onPress={() => setActiveFilters((f) => ({ ...f, therapy: "All Therapy Types" }))}
          />
          {quickTherapies.map((t) => (
            <Chip
              key={t}
              label={t}
              selected={activeFilters.therapy === t}
              onPress={() => setActiveFilters((f) => ({ ...f, therapy: t }))}
            />
          ))}
        </ScrollView>

        {hasActiveFilters && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chipsRow}
          >
            {extraFilterLabels.map((label) => (
              <Chip key={label} label={label} selected onPress={handleOpenFilter} />
            ))}
            <Chip label="Clear all" onPress={clearFilters} />
          </ScrollView>
        )}

        {isLoading && therapists.length === 0 && upcomingAppointments.length === 0 ? (
          <View style={styles.list}>
            <SkeletonCard height={120} />
            <SkeletonList count={4} />
          </View>
        ) : showSearchResults ? (
          /* Search Results */
          <View style={styles.list}>
            {isSearching ? (
              <SkeletonList count={3} />
            ) : searchError ? (
              <ErrorView
                message={searchError}
                onRetry={() => performSearch(searchText, activeFilters)}
              />
            ) : searchedTherapists.length === 0 ? (
              <>
                <EmptyState
                  illustration="search"
                  title="No matches yet"
                  message="Try a different name or specialty, or clear your filters to see everyone."
                  actionLabel={hasActiveFilters ? "Clear filters" : undefined}
                  actionIcon="x"
                  onAction={hasActiveFilters ? clearFilters : undefined}
                  compact
                />
                <TopTherapistsList
                  therapists={therapists}
                  isLoading={isLoading && therapists.length === 0 && !refreshing}
                  error={error}
                  onRetry={fetchTherapistsAndAppointments}
                  onTherapistPress={navigateToTherapistDetails}
                />
              </>
            ) : (
              searchedTherapists.map((therapist) => (
                <TherapistListItem
                  key={therapist.id}
                  therapist={therapist}
                  onPress={() => navigateToTherapistDetails(therapist)}
                />
              ))
            )}
          </View>
        ) : (
          <>
            {/* Upcoming Appointment */}
            <UpcomingAppointments
              appointments={upcomingAppointments}
              isLoading={isAppointmentsLoading && upcomingAppointments.length === 0 && !refreshing}
              onJoinSession={handleJoinSession}
              onCancelSession={handleCancelSession}
            />

            {/* Recent */}
            {completedPastAppointment && (
              <RecentTherapistCard
                therapistName={completedPastAppointment.therapist_name}
                therapistPhoto={completedPastAppointment.therapist_photo}
                specialization={completedPastAppointment.therapist_specialization}
                rating={
                  therapists.find((t) => t.id === completedPastAppointment.therapist_id)
                    ?.average_rating
                }
                onPress={() => handleRecentTherapistPress(completedPastAppointment)}
              />
            )}

            {/* Top Therapists */}
            <TopTherapistsList
              therapists={therapists}
              isLoading={isLoading && therapists.length === 0 && !refreshing}
              error={error}
              onRetry={fetchTherapistsAndAppointments}
              onTherapistPress={navigateToTherapistDetails}
            />
          </>
        )}
      </Screen>

      {/* FILTER MODAL */}
      <TherapistFilterModal
        visible={isFilterVisible}
        onClose={handleCancelFilter}
        activeFilters={activeFilters}
        onApply={handleApplyFilter}
        therapyOptions={therapyOptions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  scrollContent: {
    gap: 18,
    paddingTop: 16,
  },
  titleBlock: {
    gap: 4,
  },
  chipsScroll: {
    marginHorizontal: -20,
    flexGrow: 0,
  },
  chipsRow: {
    gap: 8,
    paddingHorizontal: 20,
  },
  list: {
    gap: 12,
  },
  noResultContainer: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 10,
  },
  loadingContainer: {
    paddingVertical: 32,
    justifyContent: "center",
    alignItems: "center",
  },
});
