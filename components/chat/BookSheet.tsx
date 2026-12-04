/**
 * Confirm and pay for a therapist slot right from the chat.
 * Shows who, when and the total; asks for a phone number only if the profile has none.
 */
import { FontFamily, Palette, Radius, isDark } from "@/constants/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/authSlice";
import { apiClient } from "@/utils/api";
import { ENDPOINTS } from "@/constants/endpoints";
import { haptics } from "@/utils/haptics";
import { QuickPrice, QuickSlot, getPrice, quickBook } from "@/utils/quickBook";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

const when = (s: QuickSlot) => {
  const d = new Date(`${s.date}T00:00:00`);
  return `${d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}, ${s.slot.split(" - ")[0]}`;
};
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function BookSheet({
  visible,
  therapist,
  slot,
  onClose,
  onBooked,
}: {
  visible: boolean;
  therapist: any;
  slot: QuickSlot | null;
  onClose: () => void;
  onBooked: (appointmentId: number) => void;
}) {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const savedPhone = String(user?.phone || user?.phone_number || "").replace(/\D/g, "");
  const [price, setPrice] = useState<QuickPrice | null>(null);
  const [phone, setPhone] = useState(savedPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !therapist) return;
    setError(null);
    setPrice(null);
    getPrice(therapist.id).then(setPrice);
  }, [visible, therapist]);

  if (!therapist || !slot) return null;
  const phoneOk = phone.replace(/\D/g, "").length >= 10;

  const pay = async () => {
    if (!price || !phoneOk) return;
    haptics.selection();
    setBusy(true);
    setError(null);
    const clean = phone.replace(/\D/g, "");
    if (!savedPhone) {
      apiClient.patch(ENDPOINTS.users.me, { phone: clean }).then((r) => r.success && r.data && dispatch(updateUser(r.data)));
    }
    const res = await quickBook({
      therapist,
      slot,
      amount: price.total_amount,
      name: user?.full_name || "",
      phone: clean,
      email: user?.email || "",
    });
    setBusy(false);
    if (res.ok) {
      haptics.success();
      onBooked(res.appointmentId);
    } else if (!res.cancelled) {
      setError(res.message);
    } else {
      setError(res.message);
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose}>
          <Animated.View entering={FadeInDown.duration(220)} style={styles.sheet}>
            <Pressable style={{ gap: 14 }}>
              <Text style={styles.title}>Book this session?</Text>
              <View style={styles.who}>
                {therapist.profile_photo ? (
                  <Image source={{ uri: therapist.profile_photo }} style={styles.photo} />
                ) : (
                  <View style={[styles.photo, { alignItems: "center", justifyContent: "center" }]}>
                    <Feather name="user" size={20} color={Palette.accentFg} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>{therapist.full_name}</Text>
                  <Text style={styles.meta}>30-min private video session</Text>
                </View>
              </View>
              <View style={styles.row}>
                <Feather name="calendar" size={16} color={Palette.accentFg} />
                <Text style={styles.rowText}>{when(slot)}</Text>
              </View>
              <View style={styles.row}>
                <Feather name="credit-card" size={16} color={Palette.accentFg} />
                {price ? (
                  <Text style={styles.rowText}>
                    {rupees(price.total_amount)}
                    {price.total_amount > price.base_fee && (
                      <Text style={styles.small}>  (session {rupees(price.base_fee)} + fees)</Text>
                    )}
                  </Text>
                ) : (
                  <ActivityIndicator size="small" color={Palette.accentFg} />
                )}
              </View>

              {!savedPhone && (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>Your phone number</Text>
                  <TextInput
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))}
                    keyboardType="phone-pad"
                    placeholder="10-digit mobile number"
                    placeholderTextColor={Palette.textSubtle}
                    style={styles.input}
                  />
                  <Text style={styles.small}>Only shared with your therapist, in case the call drops.</Text>
                </View>
              )}

              {!!error && <Text style={styles.error}>{error}</Text>}

              <Pressable
                onPress={pay}
                disabled={!price || !phoneOk || busy}
                style={({ pressed }) => [styles.pay, (!price || !phoneOk || busy) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                {busy ? (
                  <ActivityIndicator color={Palette.accentInk} />
                ) : (
                  <Text style={styles.payText}>{price ? `Pay ${rupees(price.total_amount)} & book` : "Pay & book"}</Text>
                )}
              </Pressable>
              <Text style={[styles.small, { textAlign: "center" }]}>Secure payment by Razorpay. Free cancellation per our policy.</Text>
            </Pressable>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(10,10,10,0.4)" },
  sheet: {
    padding: 20,
    paddingBottom: 36,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
  },
  title: { fontFamily: FontFamily.semibold, fontSize: 18, color: Palette.text },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 52, height: 52, borderRadius: 26, backgroundColor: Palette.surfaceRaised },
  name: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.text },
  meta: { fontFamily: FontFamily.regular, fontSize: 13, color: Palette.textMuted },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowText: { fontFamily: FontFamily.semibold, fontSize: 15, color: Palette.text },
  small: { fontFamily: FontFamily.regular, fontSize: 12, color: Palette.textMuted },
  label: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.textMuted },
  input: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.border,
    fontFamily: FontFamily.regular,
    fontSize: 15,
    color: Palette.text,
  },
  error: { fontFamily: FontFamily.medium, fontSize: 13, color: Palette.danger },
  pay: { height: 50, borderRadius: Radius.pill, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
  payText: { fontFamily: FontFamily.semibold, fontSize: 16, color: Palette.accentInk },
});
