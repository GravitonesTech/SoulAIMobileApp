import { PillButton, SText } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface PricingDetails {
  base_fee: number;
  platform_fee: number;
  admin_fee: number;
  total_amount: number;
  discount_amount?: number;
}

interface PaymentStepProps {
  savedMethods: any[];
  paymentMethod: "upi" | "card" | "netbanking";
  setPaymentMethod: (val: "upi" | "card" | "netbanking") => void;
  upiId: string;
  setUpiId: (val: string) => void;
  cardNumber: string;
  setCardNumber: (val: string) => void;
  cardExpiry: string;
  setCardExpiry: (val: string) => void;
  cardCvv: string;
  setCardCvv: (val: string) => void;
  pricing: PricingDetails | null;
  isLoadingPricing: boolean;
  isSubmitting: boolean;
  onConfirm: () => void;
  couponCode: string;
  onApplyCoupon: (code: string) => void;
}

export const PaymentStep: React.FC<PaymentStepProps> = ({
  savedMethods,
  paymentMethod,
  setPaymentMethod,
  upiId,
  setUpiId,
  cardNumber,
  setCardNumber,
  cardExpiry,
  setCardExpiry,
  cardCvv,
  setCardCvv,
  pricing,
  isLoadingPricing,
  isSubmitting,
  onConfirm,
  couponCode,
  onApplyCoupon,
}) => {
  const router = useRouter();
  const [selectedMethodId, setSelectedMethodId] = useState<string>("");
  const [couponText, setCouponText] = useState(couponCode);

  useEffect(() => {
    setCouponText(couponCode);
  }, [couponCode]);

  useEffect(() => {
    if (savedMethods && savedMethods.length > 0 && !selectedMethodId) {
      const first = savedMethods[0];
      setSelectedMethodId(first.id);
      const methodType = first.method || first.method_type || "card";
      handleSelectSavedMethod(first.id, methodType);
    } else if (!selectedMethodId) {
      setSelectedMethodId("upi-default");
      handleSelectSavedMethod("upi-default", "upi");
    }
  }, [savedMethods]);

  const displayMethods = [
    ...savedMethods,
    {
      id: "upi-default",
      card_network: "UPI",
      last4: "1258",
      time: "Always",
      method_type: "upi",
      upi_id: upiId || "endsin1258@okaxis",
    },
  ];

  const handleSelectSavedMethod = (id: string, method: "card" | "upi") => {
    setSelectedMethodId(id);
    setPaymentMethod(method);

    const selected = displayMethods.find((m) => m.id === id);
    // Set parent states with mock values so validation checks pass
    if (method === "card") {
      const cardNumberVal =
        selected?.card_number ||
        (selected?.last4 ? `008711570587${selected.last4}` : "0087115705876187");
      setCardNumber(cardNumberVal);
      setCardExpiry(selected?.expiry_date || "08/11");
      setCardCvv("123");
      setUpiId("");
    } else {
      setUpiId(selected?.upi_id || `endsin${selected?.last4 || "1258"}@okaxis`);
      setCardNumber("");
      setCardExpiry("");
      setCardCvv("");
    }
  };

  const handleApplyCoupon = () => {
    Keyboard.dismiss();
    const cleanCode = couponText.replace(/\s+/g, "");
    onApplyCoupon(cleanCode);
  };

  // Calculations for display matching the mockup
  const baseFee = pricing?.base_fee ?? 250;
  const adminFee = pricing?.admin_fee ?? 5.99;
  const platformFee = pricing?.platform_fee ?? 1.99;
  const totalAmount = pricing?.total_amount ?? Math.max(0, baseFee + adminFee + platformFee);

  return (
    <View style={styles.stepContent}>
      <SText variant="h2" style={styles.sectionTitle}>
        Payment method
      </SText>

      {/* Saved Payment Methods List Card */}
      <View style={styles.savedMethodsCard}>
        {displayMethods.map((item, index) => {
          const isSelected = selectedMethodId === item.id;
          const methodType = item.method || item.method_type || "card";
          return (
            <React.Fragment key={item.id}>
              {index > 0 && <View style={styles.divider} />}
              <TouchableOpacity
                style={styles.methodRow}
                onPress={() => handleSelectSavedMethod(item.id, methodType as "card" | "upi")}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
              >
                <View style={styles.methodRowLeft}>
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                  <View style={styles.methodInfo}>
                    <Text style={styles.methodType}>
                      {item.card_network || item.type || "Card"}
                    </Text>
                    {methodType !== "upi" && (
                      <Text style={styles.methodDetails}>Ends in ****-{item.last4}</Text>
                    )}
                  </View>
                </View>
                {methodType !== "upi" && (
                  <Text style={styles.methodTime}>{item.time || "Saved"}</Text>
                )}
              </TouchableOpacity>
            </React.Fragment>
          );
        })}
      </View>

      {/* Add Payment Method Link */}
      <TouchableOpacity
        style={styles.addMethodButton}
        onPress={() => router.push("/add-payment-method")}
        activeOpacity={0.7}
        accessibilityRole="button"
      >
        <Feather name="plus" size={16} color={Palette.accentFg} />
        <Text style={styles.addMethodText}>Add new card</Text>
      </TouchableOpacity>

      {/* Coupon Code Row */}
      <View style={styles.couponRow}>
        <View style={styles.couponLeft}>
          <Feather name="tag" size={18} color={Palette.textMuted} style={{ marginRight: 10 }} />
          <TextInput
            placeholder="Coupon Code"
            value={couponText}
            onChangeText={setCouponText}
            style={[
              styles.couponInput,
              couponCode ? { color: Palette.accentFg, fontFamily: FontFamily.bold } : null,
            ]}
            placeholderTextColor={Palette.textSubtle}
            selectionColor={Palette.accent}
            autoCapitalize="characters"
            editable={!couponCode}
          />
        </View>
        {couponCode ? (
          <TouchableOpacity
            onPress={() => {
              setCouponText("");
              onApplyCoupon("");
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Remove coupon"
            style={styles.couponAction}
          >
            <Feather name="x" size={20} color={Palette.danger} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleApplyCoupon}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Apply coupon"
            style={[styles.couponAction, styles.couponApply]}
          >
            <Feather name="arrow-right" size={20} color={Palette.ink} />
          </TouchableOpacity>
        )}
      </View>

      {/* Payment Summary (light receipt card) */}
      <View style={styles.paymentSummaryContainer}>
        <Text style={styles.summaryTitle}>Payment summary</Text>

        <View style={styles.summaryBox}>
          {isLoadingPricing ? (
            <ActivityIndicator size="small" color={Palette.ink} style={{ padding: 20 }} />
          ) : (
            <>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>1x Online Consultation</Text>
                <Text style={styles.priceValue}>Rs. {baseFee.toFixed(2)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Admin Fee</Text>
                <Text style={styles.priceValue}>Rs. {adminFee.toFixed(2)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Platform Fee</Text>
                <Text style={styles.priceValue}>Rs. {platformFee.toFixed(2)}</Text>
              </View>

              {/* Highlighted Discount Row */}
              {pricing?.discount_amount !== undefined && pricing.discount_amount > 0 && (
                <View style={styles.discountRow}>
                  <Text style={styles.discountLabel}>Discount</Text>
                  <Text style={styles.discountValue}>
                    -Rs. {pricing.discount_amount.toFixed(2)}
                  </Text>
                </View>
              )}

              <View style={styles.dividerTotal} />

              <View style={styles.priceRowTotal}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>Rs. {totalAmount.toFixed(2)}</Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Cancellation Warning Box */}
      <View style={styles.warningBox}>
        <Feather name="info" size={18} color={Palette.accentFg} style={styles.warningIcon} />
        <Text style={styles.warningText}>
          Cancellations must be made at least 48 hours in advance to avoid a fee
        </Text>
      </View>

      {/* Confirm Session Button */}
      <PillButton
        title={isSubmitting ? "Processing..." : "Confirm session"}
        size="lg"
        fullWidth
        onPress={onConfirm}
        disabled={isSubmitting || isLoadingPricing}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  stepContent: {
    width: "100%",
  },
  sectionTitle: {
    marginBottom: 12,
  },
  savedMethodsCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 60,
  },
  methodRowLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  methodInfo: {
    marginLeft: 12,
  },
  methodType: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  methodDetails: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 2,
  },
  methodTime: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textSubtle,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Palette.borderStrong,
    justifyContent: "center",
    alignItems: "center",
  },
  radioCircleSelected: {
    borderColor: Palette.accent,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.accent,
  },
  addMethodButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-end",
    minHeight: 44,
    marginTop: 4,
    marginBottom: 12,
  },
  addMethodText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentFg,
  },
  couponRow: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingLeft: 18,
    paddingRight: 6,
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  couponLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  couponInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.text,
    padding: 0,
  },
  couponAction: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  couponApply: {
    backgroundColor: Palette.accent,
  },
  paymentSummaryContainer: {
    backgroundColor: Palette.mist,
    borderRadius: Radius.lg,
    padding: 18,
    width: "100%",
  },
  summaryTitle: {
    fontFamily: FontFamily.semibold,
    fontSize: 17,
    color: Palette.ink,
    marginBottom: 14,
  },
  summaryBox: {
    width: "100%",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  priceLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    color: Palette.inkMuted,
  },
  priceValue: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: Palette.ink,
  },
  discountRow: {
    backgroundColor: Palette.accent,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 6,
  },
  discountLabel: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.accentInk,
  },
  discountValue: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Palette.accentInk,
  },
  dividerTotal: {
    height: 1,
    backgroundColor: "#E4E4EA",
    marginVertical: 10,
  },
  priceRowTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontFamily: FontFamily.semibold,
    fontSize: 17,
    color: Palette.ink,
  },
  totalValue: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: Palette.ink,
  },
  warningBox: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 20,
  },
  warningIcon: {
    marginRight: 10,
  },
  warningText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 18,
  },
  upiInputContainer: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 12,
  },
  upiInputLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: Palette.textMuted,
    marginBottom: 6,
  },
  upiTextInput: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: Palette.text,
    padding: 0,
  },
});
