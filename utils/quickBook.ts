/**
 * Book and pay for a therapist slot without leaving the chat.
 * Same server steps as the booking screen: create the booking (Razorpay order), open Razorpay
 * checkout, then verify the payment. Free sessions are confirmed straight away.
 */
import { ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/utils/api";
import RazorpayCheckout from "react-native-razorpay";

export type QuickSlot = { date: string; day: string; slot: string };
export type QuickPrice = { base_fee: number; platform_fee: number; admin_fee: number; total_amount: number };

export async function getPrice(therapistId: number): Promise<QuickPrice | null> {
  const res = await apiClient.get<any>(ENDPOINTS.users.appointmentPricingSummary(therapistId), { showToastOnError: false });
  return res.success && res.data ? (res.data as QuickPrice) : null;
}

/** The time slot exactly as the therapist's schedule lists it (the server matches on it). */
function scheduleSlot(therapist: any, slot: QuickSlot) {
  const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase().replace(/(?:^|[^0-9])0([0-9]:)/g, "$1");
  const day = (therapist.schedules || []).find((s: any) => s.day_of_week?.toLowerCase() === slot.day.toLowerCase());
  return day?.time_slots?.find((t: string) => norm(t).includes(norm(slot.slot))) ?? slot.slot;
}

export type QuickBookResult =
  | { ok: true; appointmentId: number }
  | { ok: false; cancelled?: boolean; message: string };

export async function quickBook(opts: {
  therapist: any;
  slot: QuickSlot;
  amount: number;
  name: string;
  phone: string;
  email: string;
  note?: string;
}): Promise<QuickBookResult> {
  const { therapist, slot } = opts;
  const booked = await apiClient.post<any>(ENDPOINTS.users.bookAppointment, {
    therapist_id: therapist.id,
    appointment_date: slot.date,
    time_slot: scheduleSlot(therapist, slot),
    patient_name: opts.name,
    patient_phone: opts.phone,
    contact_email: opts.email,
    notes: opts.note || "Booked from a chat with Soul",
  });
  if (!booked.success || !booked.data) return { ok: false, message: booked.message || "Couldn’t book that slot." };

  const data = booked.data;
  if (!data.razorpay_order_id) {
    // Free session: the server confirms it directly.
    return data.appointment_status === "CONFIRMED"
      ? { ok: true, appointmentId: data.id }
      : { ok: false, message: "Payment couldn’t be started. Please try again." };
  }

  const key = await apiClient.get<any>(ENDPOINTS.master.razorpayKey, { showToastOnError: false });
  if (!key.success || !key.data?.razorpay_key_id) return { ok: false, message: "Payment isn’t available right now." };

  let paid: any;
  try {
    paid = await RazorpayCheckout.open({
      description: `Session with ${therapist.full_name}`,
      image: therapist.profile_photo || undefined,
      currency: "INR",
      key: key.data.razorpay_key_id,
      amount: String(Math.round(opts.amount * 100)),
      name: "Soul AI",
      order_id: data.razorpay_order_id,
      prefill: { email: opts.email, contact: opts.phone, name: opts.name },
      theme: { color: "#243100" },
    } as any);
  } catch (e: any) {
    return { ok: false, cancelled: true, message: "Payment was cancelled. Nothing was charged." };
  }

  const verify = await apiClient.post<any>(ENDPOINTS.users.verifyAppointmentPayment, {
    appointment_id: data.id,
    razorpay_order_id: paid.razorpay_order_id,
    razorpay_payment_id: paid.razorpay_payment_id,
    razorpay_signature: paid.razorpay_signature,
  });
  return verify.success
    ? { ok: true, appointmentId: data.id }
    : { ok: false, message: verify.message || "We couldn’t confirm the payment. If money was taken, it will be refunded." };
}
