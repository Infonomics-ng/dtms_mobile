// Update your SettingsScreen.tsx - Add the imports and get the functions

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  Switch,
  TextInput,
  Platform,
  Dimensions,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useAppTheme } from "../context/ThemeProvider";
import * as Haptics from "expo-haptics";
import { useAppSettings } from "../context/SettingsProvider"; // This is the updated provider
import SelectionModal from "../components/modals/SelectionModal";
import { typeScale } from "../styles/typeScale";
import { showMessage } from "../services/messageService";
import { getLastBackgroundRun } from "../services/backgroundSync";
import { useFocusEffect } from "@react-navigation/native";

const { height } = Dimensions.get("window");

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

// Define proper types for settings items
type SettingItemBase = {
  icon: FeatherIconName;
  label: string;
  description: string;
  color: string;
};

type ToggleSetting = SettingItemBase & {
  type: "toggle";
  value: boolean;
  onToggle: () => void;
};

type ActionSetting = SettingItemBase & {
  type: "action";
  onPress: () => void;
};

type InfoSetting = SettingItemBase & {
  type: "info";
};

type SettingItem = ToggleSetting | ActionSetting | InfoSetting;

type SettingsSection = {
  title: string;
  items: SettingItem[];
};

export default function SettingsScreen({ navigation }: any) {
  const { theme, mode, toggleMode } = useAppTheme();
  const c = theme.colors;

  const {
    firsEnabled,
    firsToggleAllowed,
    setFirsEnabled,
    defaultStore,          // ✅ Get from useAppSettings
    clearDefaultStore,     // ✅ Get from useAppSettings
    setDefaultStore,
    availableStores,
    syncAutoEnabled,
    syncIncrementalIntervalHours,
    syncDayStartHour,
    syncDayEndHour,
    syncFullSyncHour,
    syncFullSyncMaxAgeDays,
    syncRequireWifiCharging,
    autoShowMiniCart,
    updateSyncConfig,
  } = useAppSettings();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);
  const [syncScheduleOpen, setSyncScheduleOpen] = useState(false);
  const [lastBackgroundRun, setLastBackgroundRun] = useState<string | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    incrementalHours: String(syncIncrementalIntervalHours),
    dayStartHour: String(syncDayStartHour),
    dayEndHour: String(syncDayEndHour),
    fullSyncHour: String(syncFullSyncHour),
    fullSyncMaxAgeDays: String(syncFullSyncMaxAgeDays),
    requireWifiCharging: syncRequireWifiCharging,
  });
  const [storePickerOpen, setStorePickerOpen] = useState(false);

  const refreshLastRun = async () => {
    const value = await getLastBackgroundRun();
    setLastBackgroundRun(value);
  };

  useEffect(() => {
    if (syncScheduleOpen) {
      refreshLastRun();
    }
  }, [syncScheduleOpen]);

  useFocusEffect(
    React.useCallback(() => {
      refreshLastRun();
      return () => {};
    }, [])
  );

  const doLogout = () => {
    setLogoutOpen(false);
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  const handleSettingPress = async (callback: () => void) => {
    if (hapticFeedback) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch { }
    }
    callback();
  };

  const handleThemeToggle = async () => {
    if (hapticFeedback) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch { }
    }
    toggleMode();
  };

  const handleClearStore = async () => {
    if (hapticFeedback) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch { }
    }
    await clearDefaultStore();
    showMessage({
      title: "Store Cleared",
      message: "Default store has been cleared. You'll be prompted to select a store on your next sale.",
    });
  };

  const clampInt = (value: string, min: number, max: number, fallback: number) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const applySyncSchedule = async () => {
    const incrementalHours = clampInt(
      scheduleForm.incrementalHours,
      1,
      24,
      syncIncrementalIntervalHours
    );
    const dayStartHour = clampInt(scheduleForm.dayStartHour, 0, 23, syncDayStartHour);
    const dayEndHour = clampInt(scheduleForm.dayEndHour, 1, 23, syncDayEndHour);
    const fullSyncHour = clampInt(scheduleForm.fullSyncHour, 0, 23, syncFullSyncHour);
    const fullSyncMaxAgeDays = clampInt(
      scheduleForm.fullSyncMaxAgeDays,
      1,
      30,
      syncFullSyncMaxAgeDays
    );

    if (dayEndHour <= dayStartHour) {
      showMessage({
        title: "Invalid Schedule",
        message: "Day end hour must be greater than day start hour.",
      });
      return;
    }

    await updateSyncConfig({
      syncIncrementalIntervalHours: incrementalHours,
      syncDayStartHour: dayStartHour,
      syncDayEndHour: dayEndHour,
      syncFullSyncHour: fullSyncHour,
      syncFullSyncMaxAgeDays: fullSyncMaxAgeDays,
      syncRequireWifiCharging: scheduleForm.requireWifiCharging,
    });
    setSyncScheduleOpen(false);
  };

  const storeItems = (availableStores || []).map((s) => ({
    label: s.storeName,
    value: `${s.storecd}|${s.locationcd || ""}`,
    subtitle: s.locationName ? `${s.locationName} (${s.locationcd})` : undefined,
  }));

  if (defaultStore) {
    storeItems.push({
      label: "Clear Default Store",
      value: "__clear__",
      subtitle: "Remove current default",
    });
  }

  const settingsSections: SettingsSection[] = [
    {
      title: "SALES SETTINGS",
      items: [
        {
          icon: "shopping-bag",
          label: "Default Store",
          description: defaultStore
            ? `${defaultStore.storeName} (${defaultStore.storecd})`
            : "Not set - will prompt on sale",
          type: "action",
          onPress: () => {
            if (storeItems.length === 0) {
              showMessage({
                title: "Default Store",
                message: defaultStore
                  ? `Currently: ${defaultStore.storeName}\n\nWould you like to clear it?`
                  : "No default store set. Set it during sales.",
                buttons: defaultStore
                  ? [
                      { text: "Cancel", style: "cancel" },
                      { text: "Clear Store", style: "destructive", onPress: handleClearStore },
                    ]
                  : [{ text: "OK", style: "default" }],
              });
              return;
            }
            setStorePickerOpen(true);
          },
          color: c.radial?.[1] || c.accent,
        },
        {
          icon: "file-text",
          label: "FIRS Compliant Sales",
          description: firsEnabled
            ? "COD will require delivery address & phone"
            : "Only COD phone is required",
          type: "toggle",
          value: firsEnabled,
          onToggle: () => firsToggleAllowed && setFirsEnabled(!firsEnabled),
          color: c.warning,
        },
      ],
    },
    {
      title: "PREFERENCES",
      items: [
        {
          icon: "bell",
          label: "Push Notifications",
          description: "Receive alerts for stock updates and orders",
          type: "toggle",
          value: notifications,
          onToggle: () => setNotifications(!notifications),
          color: c.info,
        },
        {
          icon: "zap",
          label: "Haptic Feedback",
          description: "Vibrate on interactions",
          type: "toggle",
          value: hapticFeedback,
          onToggle: () => setHapticFeedback(!hapticFeedback),
          color: c.yellow[500],
        },
        {
          icon: "refresh-cw",
          label: "Auto Sync",
          description: syncAutoEnabled
            ? "Background sync enabled"
            : "Background sync disabled",
          type: "toggle",
          value: syncAutoEnabled,
          onToggle: () => updateSyncConfig({ syncAutoEnabled: !syncAutoEnabled }),
          color: c.success,
        },
        {
          icon: "shopping-cart",
          label: "Auto-show Mini Cart",
          description: autoShowMiniCart
            ? "Mini cart opens after adding items"
            : "Mini cart stays closed until opened",
          type: "toggle",
          value: autoShowMiniCart,
          onToggle: () => updateSyncConfig({ autoShowMiniCart: !autoShowMiniCart }),
          color: c.radial?.[2] || c.info,
        },
        {
          icon: "clock",
          label: "Sync Schedule",
          description: `Every ${syncIncrementalIntervalHours}h • Full @ ${syncFullSyncHour}:00 • Last: ${
            lastBackgroundRun ? new Date(lastBackgroundRun).toLocaleString() : "Never"
          }`,
          type: "action",
          onPress: () => {
            setScheduleForm({
              incrementalHours: String(syncIncrementalIntervalHours),
              dayStartHour: String(syncDayStartHour),
              dayEndHour: String(syncDayEndHour),
              fullSyncHour: String(syncFullSyncHour),
              fullSyncMaxAgeDays: String(syncFullSyncMaxAgeDays),
              requireWifiCharging: syncRequireWifiCharging,
            });
            setSyncScheduleOpen(true);
          },
          color: c.radial?.[3] || c.info,
        },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        {
          icon: "user",
          label: "Account Details",
          description: "View and update your profile",
          type: "action",
          onPress: () => {
            console.log("Account Details pressed");
          },
          color: c.radial?.[0] || c.yellow[400],
        },
        {
          icon: "shield",
          label: "Privacy & Security",
          description: "Manage data and permissions",
          type: "action",
          onPress: () => {
            console.log("Privacy & Security pressed");
          },
          color: c.radial?.[2] || c.info,
        },
        {
          icon: "help-circle",
          label: "Help & Support",
          description: "Get help or contact support",
          type: "action",
          onPress: () => {
            console.log("Help & Support pressed");
          },
          color: c.radial?.[4] || c.warning,
        },
      ],
    },
    {
      title: "ABOUT",
      items: [
        {
          icon: "info",
          label: "App Version",
          description: "v2.1.0 • Latest",
          type: "info",
          color: c.muted,
        },
        {
          icon: "file-text",
          label: "Terms & Conditions",
          description: "Read our terms of service",
          type: "action",
          onPress: () => {
            console.log("Terms & Conditions pressed");
          },
          color: c.radial?.[6] || c.muted,
        },
      ],
    },
  ];

  const renderSettingItem = (item: SettingItem, index: number, sectionIndex: number) => {
    const isLastItem = index === settingsSections[sectionIndex].items.length - 1;

    const handlePress = () => {
      if (item.type === "toggle" && item.onToggle) {
        handleSettingPress(item.onToggle);
      } else if (item.type === "action" && item.onPress) {
        handleSettingPress(item.onPress);
      }
    };

    const backgroundColorAlpha = "15";
    const trackColorTrue = mode === "dark" ? item.color + "50" : item.color + "30";
    const thumbColorOff = mode === "dark" ? c.surface3 : c.surface2;
    const thumbColorOn = item.color;

    return (
      <Pressable
        key={index}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.settingItem,
          {
            backgroundColor: pressed ? c.surface2 : c.surface,
            borderBottomWidth: isLastItem ? 0 : 1,
            borderBottomColor: c.border,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <View style={[styles.iconContainer, { backgroundColor: item.color + backgroundColorAlpha }]}>
          <Feather name={item.icon} size={20} color={item.color} />
        </View>

        <View style={styles.textContainer}>
          <Text style={[styles.label, { color: c.text }]}>
            {item.label}
          </Text>
          <Text style={[styles.description, { color: c.muted }]}>
            {item.description}
          </Text>
        </View>

        {item.type === "toggle" && (
          <Switch
            value={item.value}
            onValueChange={item.onToggle}
            trackColor={{ false: c.surface2, true: trackColorTrue }}
            thumbColor={item.value ? thumbColorOn : thumbColorOff}
            ios_backgroundColor={c.surface2}
            style={styles.switch}
            disabled={item.label === "FIRS Compliant Sales" && !firsToggleAllowed}
          />
        )}

        {item.type === "info" && (
          <View style={[styles.infoBadge, { backgroundColor: c.surface2 }]}>
            <Text style={[styles.infoText, { color: c.muted }]}>
              {item.description}
            </Text>
          </View>
        )}

        {item.type === "action" && (
          <Feather name="chevron-right" size={20} color={c.muted} />
        )}
      </Pressable>
    );
  };

  const getModalOverlayColor = () => {
    return mode === "dark" ? "rgba(0,0,0,0.9)" : "rgba(15,23,42,0.8)";
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <SelectionModal
        visible={storePickerOpen}
        title="Select Default Store"
        items={storeItems}
        searchable
        emptyMessage="No stores available"
        onClose={() => setStorePickerOpen(false)}
        onSelect={(item) => {
          if (item.value === "__clear__") {
            handleClearStore();
            setStorePickerOpen(false);
            return;
          }
          const [storecd, locationcd] = item.value.split("|");
          const store = (availableStores || []).find(
            (s) => s.storecd === storecd && `${s.locationcd || ""}` === locationcd
          );
          if (store) {
            setDefaultStore(store);
          }
          setStorePickerOpen(false);
        }}
      />
      {/* Header */}
      <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <View style={styles.headerContent}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[styles.backButton, { backgroundColor: c.surface2 }]}
          >
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>
            Settings
          </Text>
          <View style={[styles.settingsIcon, { backgroundColor: c.yellow[500] + "20" }]}>
            <Feather name="settings" size={22} color={c.yellow[500]} />
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: c.muted }]}>
          Customize your app experience
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Simplified Theme Toggle Section */}
        <View style={[styles.themeSection, {
          backgroundColor: c.surface,
          borderColor: c.border,
        }]}>
          <Pressable
            onPress={handleThemeToggle}
            style={({ pressed }) => [
              styles.themeToggleItem,
              {
                backgroundColor: pressed ? c.surface2 : c.surface,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View style={styles.themeToggleLeft}>
              <View style={[styles.themeIconContainer, { backgroundColor: c.yellow[500] + "20" }]}>
                <Feather
                  name={mode === "dark" ? "moon" : "sun"}
                  size={22}
                  color={c.yellow[500]}
                />
              </View>
              <View style={styles.themeTextContainer}>
                <Text style={[styles.themeLabel, { color: c.text }]}>
                  {mode === "dark" ? "Dark Mode" : "Light Mode"}
                </Text>
                <Text style={[styles.themeDescription, { color: c.muted }]}>
                  {mode === "dark"
                    ? "Switch to light mode"
                    : "Switch to dark mode"}
                </Text>
              </View>
            </View>

            <Switch
              value={mode === "dark"}
              onValueChange={handleThemeToggle}
              trackColor={{
                false: c.surface2,
                true: c.yellow[500] + (mode === "dark" ? "50" : "30")
              }}
              thumbColor={mode === "dark" ? c.yellow[500] : c.surface}
              ios_backgroundColor={c.surface2}
              style={styles.themeSwitch}
            />
          </Pressable>
        </View>

        {/* Settings Sections */}
        {settingsSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: c.muted }]}>
              {section.title}
            </Text>
            <View style={[styles.sectionCard, {
              backgroundColor: c.surface,
              borderColor: c.border,
            }]}>
              {section.items.map((item, itemIndex) =>
                renderSettingItem(item, itemIndex, sectionIndex)
              )}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <Pressable
            onPress={() => handleSettingPress(() => setLogoutOpen(true))}
            style={({ pressed }) => [
              styles.logoutButton,
              {
                backgroundColor: c.danger + "10",
                borderColor: c.danger + (mode === "dark" ? "30" : "20"),
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.99 : 1 }],
              },
            ]}
          >
            <Feather name="log-out" size={20} color={c.danger} style={styles.logoutIcon} />
            <Text style={[styles.logoutText, { color: c.danger }]}>
              Log Out
            </Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.muted }]}>
            Retail POS System v1.0.0
          </Text>
          <Text style={[styles.footerCopyright, { color: c.muted }]}>
            © 2025 Infonomics Retail Solutions. All rights reserved.
          </Text>
        </View>
      </ScrollView>

      {/* Logout Modal */}
      {/* Sync Schedule Modal */}
      <Modal
        visible={syncScheduleOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSyncScheduleOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          onPress={() => setSyncScheduleOpen(false)}
          style={[styles.modalOverlay, { backgroundColor: getModalOverlayColor() }]}
        >
          <Pressable style={[styles.modalContent, { backgroundColor: c.surface }]}>
            <View style={styles.dragHandle}>
              <View style={[styles.dragLine, { backgroundColor: c.border }]} />
            </View>

            <View style={styles.modalHeader}>
              <View style={[styles.modalIconContainer, { backgroundColor: c.info + "15" }]}>
                <Feather name="clock" size={36} color={c.info} />
              </View>
              <Text style={[styles.modalTitle, { color: c.text }]}>Sync Schedule</Text>
              <Text style={[styles.modalDescription, { color: c.muted }]}>
                Leave a field empty to keep the default. Schedule applies only when auto sync is enabled.
              </Text>
            </View>

            <View style={{ paddingHorizontal: 20, gap: 12 }}>
              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: c.muted }]}>Incremental interval (hours)</Text>
                <TextInput
                  value={scheduleForm.incrementalHours}
                  onChangeText={(value) =>
                    setScheduleForm((prev) => ({ ...prev, incrementalHours: value }))
                  }
                  keyboardType="numeric"
                  placeholder="4"
                  placeholderTextColor={c.muted}
                  style={[styles.inputField, { color: c.text, borderColor: c.border }]}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: c.muted }]}>Day start hour (0-23)</Text>
                <TextInput
                  value={scheduleForm.dayStartHour}
                  onChangeText={(value) =>
                    setScheduleForm((prev) => ({ ...prev, dayStartHour: value }))
                  }
                  keyboardType="numeric"
                  placeholder="6"
                  placeholderTextColor={c.muted}
                  style={[styles.inputField, { color: c.text, borderColor: c.border }]}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: c.muted }]}>Day end hour (0-23)</Text>
                <TextInput
                  value={scheduleForm.dayEndHour}
                  onChangeText={(value) =>
                    setScheduleForm((prev) => ({ ...prev, dayEndHour: value }))
                  }
                  keyboardType="numeric"
                  placeholder="22"
                  placeholderTextColor={c.muted}
                  style={[styles.inputField, { color: c.text, borderColor: c.border }]}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: c.muted }]}>Nightly full hour (0-23)</Text>
                <TextInput
                  value={scheduleForm.fullSyncHour}
                  onChangeText={(value) =>
                    setScheduleForm((prev) => ({ ...prev, fullSyncHour: value }))
                  }
                  keyboardType="numeric"
                  placeholder="2"
                  placeholderTextColor={c.muted}
                  style={[styles.inputField, { color: c.text, borderColor: c.border }]}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={[styles.inputLabel, { color: c.muted }]}>Full sync max age (days)</Text>
                <TextInput
                  value={scheduleForm.fullSyncMaxAgeDays}
                  onChangeText={(value) =>
                    setScheduleForm((prev) => ({ ...prev, fullSyncMaxAgeDays: value }))
                  }
                  keyboardType="numeric"
                  placeholder="1"
                  placeholderTextColor={c.muted}
                  style={[styles.inputField, { color: c.text, borderColor: c.border }]}
                />
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: c.text }]}>Require Wi-Fi + charging</Text>
                  <Text style={[styles.inputHint, { color: c.muted }]}>
                    Only run full sync when on Wi-Fi and charging
                  </Text>
                </View>
                <Switch
                  value={scheduleForm.requireWifiCharging}
                  onValueChange={(value) =>
                    setScheduleForm((prev) => ({ ...prev, requireWifiCharging: value }))
                  }
                  trackColor={{ false: c.surface2, true: c.info + "40" }}
                  thumbColor={scheduleForm.requireWifiCharging ? c.info : c.muted}
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={applySyncSchedule}
                style={({ pressed }) => [
                  styles.modalButtonPrimary,
                  {
                    backgroundColor: c.info,
                    opacity: pressed ? 0.9 : 1,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                  },
                ]}
              >
                <Text style={styles.modalButtonPrimaryText}>Save Schedule</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setScheduleForm({
                    incrementalHours: "4",
                    dayStartHour: "6",
                    dayEndHour: "22",
                    fullSyncHour: "2",
                    fullSyncMaxAgeDays: "1",
                    requireWifiCharging: true,
                  });
                }}
                style={({ pressed }) => [
                  styles.modalButtonSecondary,
                  {
                    backgroundColor: c.surface2,
                    borderColor: c.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: c.text }]}>
                  Reset to Defaults
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSyncScheduleOpen(false)}
                style={({ pressed }) => [
                  styles.modalButtonSecondary,
                  {
                    backgroundColor: c.surface2,
                    borderColor: c.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: c.text }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Logout Modal */}
      <Modal
        visible={logoutOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLogoutOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          onPress={() => setLogoutOpen(false)}
          style={[styles.modalOverlay, { backgroundColor: getModalOverlayColor() }]}
        >
          <Pressable style={[styles.modalContent, { backgroundColor: c.surface }]}>
            {/* Drag Handle */}
            <View style={styles.dragHandle}>
              <View style={[styles.dragLine, { backgroundColor: c.border }]} />
            </View>

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconContainer, { backgroundColor: c.danger + "15" }]}>
                <Feather name="log-out" size={36} color={c.danger} />
              </View>
              <Text style={[styles.modalTitle, { color: c.text }]}>
                Log Out?
              </Text>
              <Text style={[styles.modalDescription, { color: c.muted }]}>
                You'll need to sign in again to access your account and continue using the app.
              </Text>
            </View>

            {/* Modal Actions */}
            <View style={styles.modalActions}>
              <Pressable
                onPress={doLogout}
                style={({ pressed }) => [
                  styles.modalButtonPrimary,
                  {
                    backgroundColor: c.danger,
                    opacity: pressed ? 0.9 : 1,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                    shadowColor: c.danger,
                    shadowOpacity: mode === "dark" ? 0.4 : 0.3,
                  },
                ]}
              >
                <Text style={styles.modalButtonPrimaryText}>
                  Yes, Log Me Out
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setLogoutOpen(false)}
                style={({ pressed }) => [
                  styles.modalButtonSecondary,
                  {
                    backgroundColor: c.surface2,
                    borderColor: c.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: c.text }]}>
                  No, Go Back
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: typeScale.displayLg.fontSize,
    fontWeight: "900",
    flex: 1,
  },
  settingsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerSubtitle: {
    fontSize: typeScale.body.fontSize,
    marginTop: 8,
    marginLeft: 52,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  // Simplified Theme Section
  themeSection: {
    margin: 20,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  themeToggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
  },
  themeToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  themeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  themeTextContainer: {
    flex: 1,
  },
  themeLabel: {
    fontSize: typeScale.title.fontSize,
    fontWeight: "700",
    marginBottom: 4,
  },
  themeDescription: {
    fontSize: typeScale.bodySm.fontSize,
  },
  themeSwitch: {
    transform: Platform.OS === "ios" ? [{ scale: 1.1 }] : [{ scale: 1.2 }],
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "700",
    marginLeft: 20,
    marginBottom: 12,
    letterSpacing: 1,
  },
  sectionCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "700",
    marginBottom: 4,
  },
  description: {
    fontSize: typeScale.bodySm.fontSize,
  },
  switch: {
    transform: Platform.OS === "ios" ? [] : [{ scale: 0.9 }],
  },
  infoBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  infoText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "600",
  },
  logoutContainer: {
    marginTop: 32,
    marginHorizontal: 20,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: 20,
    padding: 18,
  },
  logoutIcon: {
    marginRight: 10,
  },
  logoutText: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  footer: {
    marginTop: 40,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: typeScale.caption.fontSize,
    textAlign: "center",
  },
  footerCopyright: {
    fontSize: typeScale.captionSm.fontSize,
    textAlign: "center",
    marginTop: 8,
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  dragHandle: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 8,
  },
  dragLine: {
    width: 36,
    height: 5,
    borderRadius: 3,
  },
  modalHeader: {
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 20,
  },
  modalIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: typeScale.display.fontSize,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: typeScale.bodyLg.fontSize,
    textAlign: "center",
  },
  modalActions: {
    paddingHorizontal: 20,
    gap: 12,
    marginTop: 8,
  },
  modalButtonPrimary: {
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  },
  modalButtonPrimaryText: {
    color: "#FFFFFF",
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  modalButtonSecondary: {
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    borderWidth: 1,
  },
  modalButtonSecondaryText: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "700",
  },
  inputRow: {
    gap: 8,
  },
  inputLabel: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: "700",
  },
  inputHint: {
    fontSize: typeScale.captionSm.fontSize,
    marginTop: 4,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: typeScale.body.fontSize,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
});
