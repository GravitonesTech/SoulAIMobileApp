import { Illustration, Skeleton } from "@/components/illustrations";
import { Card, SText } from "@/components/soul";
import { FontFamily, Gradients, Palette, Radius } from "@/constants/theme";
import { Appointment } from "@/types/therapist";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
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
  // re-render every 30s so "Starts in…" and the Join button stay current
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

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
      {[...appointments]
        .sort(
          (a, b) =>
            (sessionTimes(a)?.start.getTime() ?? Infinity) - (sessionTimes(b)?.start.getTime() ?? Infinity),
        )
        .map((appointment) => (
        <SessionCard
          key={appointment.id}
          appointment={appointment}
          now={now}
          onJoin={() => onJoinSession(appointment)}
          onCancel={() => onCancelSession(appointment)}
        />
      ))}
    </View>
  );
};


// The session card is always deep green, so its colours are fixed (not theme tokens).
const ON_GREEN = { text: "#FFFFFF", soft: "#E1EDB4", line: "rgba(255,255,255,0.22)", lime: "#DBEF90", ink: "#0E1300" };
const JOIN_EARLY_MIN = 15; // matches the backend call-token window

function minutesOf(t: string) {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + parseInt(m[2], 10);
}

export function sessionTimes(a: Appointment) {
  const [startStr, endStr] = (a.time_slot || "").split("-").map((x) => x.trim());
  const day = new Date(`${a.appointment_date}T00:00:00`);
  const sm = minutesOf(startStr || "");
  const em = endStr ? minutesOf(endStr) : null;
  if (isNaN(day.getTime()) || sm == null) return null;
  const start = new Date(day.getTime() + sm * 60000);
  const end = new Date(day.getTime() + (em ?? sm + 30) * 60000);
  return { start, end };
}

const fmtTime = (d: Date) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export function SessionCard({
  appointment,
  now: nowProp,
  onJoin,
  onCancel,
}: {
  appointment: Appointment;
  /** Current time; omit to let the card keep its own 30s clock. */
  now?: number;
  onJoin: () => void;
  /** Omit to hide the Cancel button (e.g. on Home). */
  onCancel?: () => void;
}) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (nowProp !== undefined) return;
    const id = setInterval(() => setTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, [nowProp]);
  const now = nowProp ?? tick;

  const t = sessionTimes(appointment);
  const opensAt = t ? t.start.getTime() - JOIN_EARLY_MIN * 60000 : 0;
  const canJoin = !!t && now >= opensAt && now <= t.end.getTime() + 30 * 60000;
  const live = !!t && now >= t.start.getTime() && now <= t.end.getTime();

  let status = "Upcoming";
  if (t) {
    const dayDiff = Math.round(
      (new Date(t.start).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000,
    );
    const mins = Math.round((t.start.getTime() - now) / 60000);
    if (live) status = "Live now";
    else if (mins > 0 && mins <= 60) status = `Starts in ${mins} min`;
    else if (dayDiff === 0) status = "Today";
    else if (dayDiff === 1) status = "Tomorrow";
    else if (dayDiff > 1) status = `In ${dayDiff} days`;
  }

  const dateLabel = t
    ? t.start.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })
    : appointment.appointment_date;
  const timeLabel = t ? `${fmtTime(t.start)} – ${fmtTime(t.end)}` : appointment.time_slot;
  const specs = (appointment.therapist_specialization || []).slice(0, 2).join(" · ");

  let joinLabel = "Join video";
  if (!canJoin && t) {
    const opens = new Date(opensAt);
    const sameDay = opens.toDateString() === new Date(now).toDateString();
    joinLabel = sameDay
      ? `Opens at ${fmtTime(opens)}`
      : `Opens ${opens.toLocaleDateString(undefined, { weekday: "short" })}`;
  }

  return (
    <View style={styles.card}>
      <LinearGradient colors={Gradients.session} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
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
          <View style={styles.statusRow}>
            {live && <View style={styles.liveDot} />}
            <Text style={styles.eyebrow}>{status}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {appointment.therapist_name}
          </Text>
          {!!specs && (
            <Text style={styles.spec} numberOfLines={1}>
              {specs}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.whenRow}>
        <View style={styles.whenItem}>
          <Feather name="calendar" size={14} color={ON_GREEN.soft} />
          <Text style={styles.when}>{dateLabel}</Text>
        </View>
        <View style={styles.whenDivider} />
        <View style={styles.whenItem}>
          <Feather name="clock" size={14} color={ON_GREEN.soft} />
          <Text style={styles.when}>{timeLabel}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        {onCancel && (
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.btnGhostText}>Cancel</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canJoin }}
          disabled={!canJoin}
          onPress={onJoin}
          style={({ pressed }) => [styles.btn, styles.btnJoin, !canJoin && styles.btnJoinOff, pressed && { opacity: 0.85 }]}
        >
          <Feather name={canJoin ? "video" : "lock"} size={16} color={canJoin ? ON_GREEN.ink : ON_GREEN.soft} />
          <Text style={[styles.btnJoinText, !canJoin && { color: ON_GREEN.soft }]}>{joinLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#7CFF8A" },
  whenRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  whenItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  whenDivider: { width: 1, height: 16, backgroundColor: ON_GREEN.line },
  btnJoin: { backgroundColor: ON_GREEN.lime },
  btnJoinOff: { backgroundColor: "rgba(255,255,255,0.12)" },
  btnJoinText: { fontFamily: FontFamily.bold, fontSize: 15, color: ON_GREEN.ink },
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
  avatarText: { fontFamily: FontFamily.semibold, fontSize: 16, color: ON_GREEN.text },
  eyebrow: { fontFamily: FontFamily.semibold, fontSize: 13, color: ON_GREEN.lime },
  name: { fontFamily: FontFamily.semibold, fontSize: 18, color: ON_GREEN.text },
  spec: { fontFamily: FontFamily.regular, fontSize: 13, color: ON_GREEN.soft },
  when: { fontFamily: FontFamily.semibold, fontSize: 14, color: ON_GREEN.text },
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
  btnGhost: { borderWidth: 1, borderColor: ON_GREEN.line, backgroundColor: "rgba(0,0,0,0.18)", flex: 0.7 },
  btnGhostText: { fontFamily: FontFamily.semibold, fontSize: 15, color: ON_GREEN.text },
  btnSolid: { backgroundColor: ON_GREEN.lime },
  btnSolidText: { fontFamily: FontFamily.bold, fontSize: 15, color: ON_GREEN.ink },
});
