import { AppHeader } from "@/components/ui/AppHeader";
import { ENDPOINTS } from "@/constants/endpoints";
import { EMERGENCY_SERVICES } from "@/constants/StaticData";
import { PillButton } from "@/components/soul";
import { FontFamily, Palette, Radius, Space, TextStyles } from "@/constants/theme";
import { SosContact, SosResponseData } from "@/types/api";
import { apiClient } from "@/utils/api";
import { hp, moderateScale } from "@/utils/responsive";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

/** Used when the server returns no emergency contacts, so the SOS screen is never empty. */
const FALLBACK_EMERGENCY: SosContact[] = EMERGENCY_SERVICES.map((s, i) => ({
  id: -(i + 1),
  name: s.name,
  phone_number: s.number,
  is_emergency: true,
  is_active: true,
  created_at: "",
  updated_at: "",
}));

export default function SOSScreen() {
  const [emergencyContacts, setEmergencyContacts] = useState<SosContact[]>([]);
  const [generalServices, setGeneralServices] = useState<SosContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);

  useEffect(() => {
    fetchSosContacts();
  }, []);

  const fetchSosContacts = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<SosResponseData>(ENDPOINTS.master.getAllSosContacts);
      if (response.success && response.data) {
        const contacts = response.data.contacts || [];
        // Filter contacts
        const emergency = contacts.filter((c) => c.is_emergency && c.is_active);
        const general = contacts.filter((c) => !c.is_emergency && c.is_active);
        setEmergencyContacts(emergency.length ? emergency : FALLBACK_EMERGENCY);
        setGeneralServices(general);
      } else {
        setEmergencyContacts(FALLBACK_EMERGENCY);
        Toast.show({
          type: "error",
          text1: "Failed to load contacts",
          text2: response.message || "An error occurred",
          position: "bottom",
        });
      }
    } catch (error) {
      console.error("[SOS] Error fetching contacts:", error);
      setEmergencyContacts(FALLBACK_EMERGENCY);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to connect to the server",
        position: "bottom",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const makeCall = (number: string) => {
    Linking.openURL(`tel:${number.replace(/\s/g, "")}`);
  };

  const getDotColor = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes("police")) return Palette.accent;
    if (lower.includes("ambulance")) return "#FFD27A";
    if (lower.includes("fire")) return Palette.sos;
    return Palette.textMuted;
  };

  const handleSosButtonClick = () => {
    if (generalServices.length > 0) {
      setIsModalVisible(true);
    } else {
      Toast.show({
        type: "info",
        text1: "No Services Available",
        text2: "No general services numbers available.",
        position: "bottom",
      });
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <AppHeader leftIcon="arrow-left" title="SOS" titleColor={Palette.sosText} />

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Palette.sos} />
          </View>
        ) : (
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.intro}>
              <Text style={styles.introTitle}>You are not alone</Text>
              <Text style={styles.introBody}>
                Take a slow breath. Tap any number below to call straight away.
              </Text>
            </View>

            {/* Contacts Section */}
            {emergencyContacts.length > 0 && (
              <View style={styles.contactsList}>
                {emergencyContacts.map((contact) => (
                  <TouchableOpacity
                    key={contact.id}
                    style={styles.contactItem}
                    activeOpacity={0.8}
                    onPress={() => makeCall(contact.phone_number)}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${contact.name}, ${contact.phone_number}`}
                  >
                    <View style={styles.contactIcon}>
                      <Feather name="phone" size={20} color={Palette.sos} />
                    </View>
                    <View style={styles.contactText}>
                      <Text style={styles.contactName} numberOfLines={2}>
                        {contact.name}
                      </Text>
                      <Text style={styles.contactPhone}>{contact.phone_number}</Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={Palette.textSubtle} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* General services */}
            {generalServices.length > 0 && (
              <View style={styles.servicesBlock}>
                <Text style={styles.sectionLabel}>Other services</Text>
                <View style={styles.emergencyCard}>
                  {generalServices.map((service, index) => (
                    <TouchableOpacity
                      key={service.id}
                      style={[
                        styles.serviceItem,
                        index === generalServices.length - 1 && styles.noBorder,
                      ]}
                      activeOpacity={0.7}
                      onPress={() => makeCall(service.phone_number)}
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${service.name}, ${service.phone_number}`}
                    >
                      <View style={styles.serviceLeft}>
                        <View
                          style={[styles.dot, { backgroundColor: getDotColor(service.name) }]}
                        />
                        <Text style={styles.serviceName} numberOfLines={2}>
                          {service.name}
                        </Text>
                      </View>
                      <Text style={styles.serviceNumber}>{service.phone_number}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* SOS Button */}
            <PillButton
              title="SOS phone call"
              variant="danger"
              size="lg"
              icon="phone-call"
              fullWidth
              onPress={handleSosButtonClick}
              style={styles.sosButton}
            />

            {/* Footer Disclaimer */}
            <View style={styles.footer}>
              <Feather name="info" size={16} color={Palette.textMuted} style={styles.alertIcon} />
              <Text style={styles.footerText}>
                SOS phone call answers to a human therapist for your immediate attention
              </Text>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsModalVisible(false)}
        >
          <TouchableOpacity style={styles.modalContent} activeOpacity={1}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>General Services</Text>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                style={styles.modalClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Feather name="x" size={20} color={Palette.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {generalServices.map((service, index) => (
                <TouchableOpacity
                  key={service.id}
                  style={[
                    styles.modalItem,
                    index === generalServices.length - 1 && styles.noBorder,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => {
                    setIsModalVisible(false);
                    makeCall(service.phone_number);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${service.name}, ${service.phone_number}`}
                >
                  <View style={styles.modalItemLeft}>
                    <View
                      style={[styles.modalDot, { backgroundColor: getDotColor(service.name) }]}
                    />
                    <Text style={styles.modalItemName}>{service.name}</Text>
                  </View>
                  <View style={styles.modalItemRight}>
                    <Text style={styles.modalItemPhone}>{service.phone_number}</Text>
                    <View style={styles.modalPhoneIcon}>
                      <Feather name="phone" size={16} color={Palette.sos} />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  safeArea: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.screen,
    paddingBottom: moderateScale(32),
    gap: Space.xxl,
  },
  intro: {
    gap: 6,
    paddingTop: Space.sm,
  },
  introTitle: {
    ...TextStyles.display,
    color: Palette.text,
  },
  introBody: {
    ...TextStyles.body,
    color: Palette.textMuted,
  },
  contactsList: {
    gap: Space.md,
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 76,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.sosBorder,
  },
  contactIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Palette.sosBg,
    alignItems: "center",
    justifyContent: "center",
  },
  contactText: {
    flex: 1,
    gap: 2,
  },
  contactName: {
    ...TextStyles.heading,
    color: Palette.text,
  },
  contactPhone: {
    fontFamily: FontFamily.regular,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0.3,
    color: Palette.sosText,
  },
  servicesBlock: {
    gap: Space.md,
  },
  sectionLabel: {
    ...TextStyles.label,
    color: Palette.textMuted,
  },
  emergencyCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Space.lg,
  },
  serviceItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    paddingVertical: Space.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    gap: Space.md,
  },
  noBorder: {
    borderBottomWidth: 0,
  },
  serviceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    flex: 1,
  },
  serviceName: {
    ...TextStyles.body,
    color: Palette.textSoft,
    flex: 1,
  },
  serviceNumber: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Palette.text,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sosButton: {
    marginTop: Space.sm,
  },
  footer: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: Space.sm,
    paddingHorizontal: Space.sm,
  },
  alertIcon: {
    marginTop: 2,
  },
  footerText: {
    ...TextStyles.bodySmall,
    color: Palette.textMuted,
    textAlign: "center",
    flexShrink: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Space.xxl,
  },
  modalContent: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    width: "100%",
    maxHeight: hp(60),
    padding: Space.xxl,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Space.md,
  },
  modalTitle: {
    ...TextStyles.h2,
    color: Palette.text,
  },
  modalClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.surfaceRaised,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  modalList: {
    marginBottom: Space.xs,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    paddingVertical: Space.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  modalItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    flex: 1,
  },
  modalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalItemName: {
    ...TextStyles.body,
    color: Palette.textSoft,
    flex: 1,
  },
  modalItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
  },
  modalItemPhone: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    color: Palette.text,
  },
  modalPhoneIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.sosBg,
    alignItems: "center",
    justifyContent: "center",
  },
});
