import { SectionHeader } from "@/components/soul";
import { EmptyState, SkeletonList } from "@/components/illustrations";
import { ErrorView } from "@/components/ui/ErrorView";
import { Therapist } from "@/types/therapist";
import React from "react";
import { StyleSheet, View } from "react-native";
import { TherapistListItem } from "./TherapistListItem";

interface TopTherapistsListProps {
  therapists: Therapist[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onTherapistPress: (therapist: Therapist) => void;
}

export const TopTherapistsList = ({
  therapists,
  isLoading,
  error,
  onRetry,
  onTherapistPress,
}: TopTherapistsListProps) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="Recommended for you" />
      {isLoading ? (
        <SkeletonList count={3} />
      ) : error ? (
        <ErrorView message={error} onRetry={onRetry} />
      ) : therapists.length === 0 ? (
        <EmptyState
          illustration="therapist"
          title="Therapists are on their way"
          message="We're onboarding licensed therapists right now. Pull down to refresh, or check back soon."
          actionLabel="Refresh"
          actionIcon="refresh-cw"
          onAction={onRetry}
          compact
        />
      ) : (
        therapists.map((therapist) => (
          <TherapistListItem
            key={therapist.id}
            therapist={therapist}
            onPress={() => onTherapistPress(therapist)}
          />
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  loadingContainer: {
    paddingVertical: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    paddingVertical: 32,
    justifyContent: "center",
    alignItems: "center",
  },
});
