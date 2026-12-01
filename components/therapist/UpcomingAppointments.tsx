import { Illustration, Skeleton } from "@/components/illustrations";
import { Card, SText } from "@/components/soul";
import { FontFamily, Gradients, Palette, Radius, fgA } from "@/constants/theme";
import { Appointment } from "@/types/therapist";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

interface UpcomingAppointmentsProps {
  appointments: Appointment[];
  isLoading: boolean;
  onJoinSession: (appointment: Appointment) => void;
  onCancelSession: (appointment: Appointment) => void;
}

const initialsOf = (name: string) =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

export const UpcomingAppointments = ({
  appointments,
  isLoading,
  onJoinSession,
  onCancelSession,
}: UpcomingAppointmentsProps) => {
  if (isLoading) {
    return (
      <Skeleton height={112} radius={24} />
    );
  }

  if (appointments.length === 0) {
    return (
      <Card style={styles.emptyCard}>
        <Illustration name="calendar" size={84} glow={false} />
        <View style={{ flex: 1, gap: 4 }}>
          <SText variant="label">Nothing booked yet</SText>
          <SText variant="caption" color={Palette.textMuted}>
            When you&apos;re ready, pick a therapist below — sessions are private and online.
          </SText>
        </View>
      </Card>
    );
  }

  return (
    <View style={styles.list}>
      {appointments.map((appointment) => (
        <View key={appointment.id} style={styles.card}>
          <LinearGradient
            colors={Gradients.session}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.glow} />

          <View style={styles.header}>
            <View style={styles.avatar}>
              {appointment.therapist_photo ? (
                <Image source={{ uri: appointment.therapist_photo }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarText}>{initialsOf(appointment.therapist_name)}</Text>
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.eyebrow}>Upcoming</Text>
              <Text style={styles.name} numberOfLines={1}>
                {appointment.therapist_name}
              </Text>
              <Text style={styles.spec} numberOfLines={1}>
                {appointment.therapist_specialization &&
                appointment.therapist_specialization.length > 0
                  ? appointment.therapist_specialization.join(", ")
                  : "Therapy session"}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", maxWidth: "36%" }}>
              <Text style={styles.when}>{appointment.appointment_date}</Text>
              <Text style={styles.when} numberOfLines={1}>
                {appointment.time_slot}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onCancelSession(appointment)}
              style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.btnGhostText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onJoinSession(appointment)}
              style={({ pressed }) => [styles.btn, styles.btnSolid, pressed && { opacity: 0.85 }]}
            >
              <Feather name="video" size={16} color={Palette.white} />
              <Text style={styles.btnSolidText}>Join video</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    paddingVertical: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.accentDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: Radius.lg,
    overflow: "hidden",
    padding: 18,
    gap: 16,
    borderWidth: 1,
    borderColor: "rgba(219,239,144,0.2)",
  },
  glow: {
    position: "absolute",
    right: -50,
    bottom: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(219,239,144,0.22)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.white,
  },
  eyebrow: {
    fontFamily: FontFamily.semibold,
    fontSize: 13,
    color: "#E1EDB4",
  },
  name: {
    fontFamily: FontFamily.semibold,
    fontSize: 18,
    color: Palette.white,
  },
  spec: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: "#E1EDB4",
  },
  when: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: Palette.white,
    textAlign: "right",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnGhost: {
    borderWidth: 1,
    borderColor: fgA(0.3),
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  btnGhostText: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.white,
  },
  btnSolid: {
    backgroundColor: Palette.black,
  },
  btnSolidText: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    color: Palette.white,
  },
});
