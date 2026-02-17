// src/screens/auth/OtpScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { AuthGradientScreen } from "./AuthGradientScreen";
import { ThemeToggle } from "../../state/theme/ThemeToggle";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthHeader } from "../../components/auth/AuthHeader";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { typeScale } from "../../styles/typeScale";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppSettings } from "../../context/SettingsProvider";
import SelectionModal from "../../components/modals/SelectionModal";
import { showMessage } from "../../services/messageService";

export default function OtpScreen({ navigation, route }: any) {
  const { theme, mode } = useAppTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const username = route.params?.username ?? "";
  const [code, setCode] = useState("");
  const inputRef = useRef<TextInput>(null);
  const { defaultStore, availableStores, setAvailableStores, setDefaultStore } = useAppSettings();
  const [storePickerOpen, setStorePickerOpen] = useState(false);
  const didInitRef = useRef(false);

  useEffect(() => {
    (async () => {
      if (didInitRef.current) return;
      didInitRef.current = true;
      if (availableStores && availableStores.length > 0) {
        if (!defaultStore && availableStores.length > 1) {
          setStorePickerOpen(true);
        }
        return;
      }
      const rawUser = await AsyncStorage.getItem("userData");
      const user = rawUser ? JSON.parse(rawUser) : null;
      const locations = Array.isArray(user?.location) ? user.location : [];
      const stores = locations.map((loc: any) => ({
        storecd: loc.shopcd,
        storeName: loc.shopname,
        locationcd: loc.locationcd,
        locationName: loc.locationname,
        subtitle: loc.locationname,
        prylocation_flag: loc.prylocation_flag,
      }));
      if (stores.length > 0) {
        await setAvailableStores(stores);
        if (stores.length === 1) {
          await setDefaultStore(stores[0]);
        } else {
          const primary = stores.find((s: any) => Number(s.prylocation_flag) === 1);
          if (primary) await setDefaultStore(primary);
        }
      }
    })();
  }, [availableStores, defaultStore, setAvailableStores, setDefaultStore]);

  const availableCount = availableStores?.length ?? 0;

  useEffect(() => {
    if (availableCount > 1 && !defaultStore && !storePickerOpen) {
      setStorePickerOpen(true);
    }
  }, [availableCount, defaultStore, storePickerOpen]);

  const boxes = useMemo(() => {
    const arr = new Array(6).fill("");
    for (let i = 0; i < 6; i++) arr[i] = code[i] ?? "";
    return arr;
  }, [code]);

  const onContinue = async () => {
    // ✅ MOCK: accept any 6 digits
    if (code.length !== 6) return;
    let storesSnapshot = availableStores || [];
    if (storesSnapshot.length === 0) {
      const rawUser = await AsyncStorage.getItem("userData");
      const user = rawUser ? JSON.parse(rawUser) : null;
      const locations = Array.isArray(user?.location) ? user.location : [];
      const stores = locations.map((loc: any) => ({
        storecd: loc.shopcd,
        storeName: loc.shopname,
        locationcd: loc.locationcd,
        locationName: loc.locationname,
        subtitle: loc.locationname,
        prylocation_flag: loc.prylocation_flag,
      }));
      if (stores.length > 0) {
        await setAvailableStores(stores);
        storesSnapshot = stores;
      }
    }
    if (storesSnapshot.length === 0) {
      showMessage({
        title: "No Shops",
        message: "No shop is configured for your account. Please contact your administrator.",
      });
      return;
    }
    if (!defaultStore) {
      showMessage({ title: "Select Shop", message: "Please select your shop before continuing." });
      setStorePickerOpen(true);
      return;
    }
    // navigation.replace("MainApp", { screen: "Sync" });
    navigation.replace("Sync");
  };  

     // Keep your mock behavior (clear code). Replace with API later.
  const onResend = () => {
    setCode("");
    showMessage({ title: "OTP Sent", message: "A new OTP has been sent (mock)." });
  };

  // Full-bleed gradient under the status area
  return ( 
    <AuthGradientScreen safeEdges={["bottom"]} contentStyle={{ paddingTop: insets.top+14 }}>
      <SelectionModal
        visible={storePickerOpen}
        title="Select Shop"
        items={(availableStores || []).map((s) => ({
          label: s.storeName,
          value: `${s.storecd}|${s.locationcd || ""}`,
          subtitle: s.locationName ? `${s.locationName} (${s.locationcd})` : undefined,
        }))}
        searchable
        emptyMessage="No shops available"
        onClose={() => setStorePickerOpen(false)}
        onSelect={async (item) => {
          const [storecd, locationcd] = item.value.split("|");
          const store = (availableStores || []).find(
            (s) => s.storecd === storecd && `${s.locationcd || ""}` === locationcd
          );
          if (store) {
            await setDefaultStore(store);
          }
          setStorePickerOpen(false);
        }}
      />
      {/* Header row (aligned with ForgotPassword) */}
      <AuthHeader
        title="Enter OTP"
        subtitle={
          <>
            OTP sent for{" "}
            <Text style={{ fontWeight: "800", color: mode === "dark" ? c.yellow[400] : c.yellow[600] }}>
              {username}
            </Text>
          </>
        }
        onBack={() => navigation.goBack()}
        rightSlot={<ThemeToggle />}
      />

      {/* Store selector (visible when multiple locations or no default) */}
      {(availableCount > 1 || !defaultStore) && (
        <View
          style={{
            marginTop: 4,
            marginBottom: 10,
            backgroundColor: c.surface,
            borderRadius: 16,
            padding: 12,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Text style={{ fontSize: typeScale.captionSm.fontSize, color: c.muted, fontWeight: "700" }}>
            Select Shop
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontSize: typeScale.titleSm.fontSize,
              fontWeight: "800",
              color: c.text,
            }}
            numberOfLines={1}
          >
            {defaultStore?.storeName ?? "No shop selected"}
          </Text>
          <Text style={{ marginTop: 2, fontSize: typeScale.caption.fontSize, color: c.muted }}>
            {defaultStore?.locationName
              ? `${defaultStore.locationName}${defaultStore.locationcd ? ` (${defaultStore.locationcd})` : ""}`
              : "Please choose a shop to continue"}
          </Text>
          <Pressable
            onPress={() => setStorePickerOpen(true)}
            style={({ pressed }) => ({
              marginTop: 8,
              alignSelf: "flex-start",
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: pressed ? c.surface2 : "transparent",
            })}
          >
            <Text style={{ fontSize: typeScale.captionSm.fontSize, fontWeight: "800", color: c.accentTextStrong }}>
              {defaultStore ? "Change Shop" : "Choose Shop"}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Icon bubble */}
      <View style={{ alignItems: "center", marginBottom: 18 }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: c.surface,
            justifyContent: "center",
            alignItems: "center",
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: c.yellow[500] + "20",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons
              name="lock-closed"
              size={28}
              color={mode === "dark" ? c.yellow[400] : c.yellow[600]}
            />
          </View>
        </View>
      </View>

      {/* OTP Card */}
      <View
        style={{
          backgroundColor: c.surface,
          borderRadius: 20,
          padding: 22,
          borderWidth: 1,
          borderColor: c.border,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: mode === "dark" ? 0 : 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        {/* Hidden input */}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={(t) => setCode(t.replace(/[^0-9]/g, "").slice(0, 6))}
          keyboardType={Platform.OS === "ios" ? "number-pad" : "numeric"}
          style={{ position: "absolute", opacity: 0, height: 0, width: 0 }}
          autoFocus
        />

        {/* OTP boxes */}
        <Pressable
          onPress={() => inputRef.current?.focus()}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 22,
          }}
        >
          {boxes.map((b, i) => (
            <View
              key={i}
              style={{
                width: 48,
                height: 56,
                borderRadius: 14,
                borderWidth: 2,
                borderColor: b ? c.yellow[500] : c.border,
                backgroundColor: c.surface2,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontSize: typeScale.headlineLg.fontSize,
                  fontWeight: "900",
                  color: b ? c.text : c.muted,
                }}
              >
                {b}
              </Text>
            </View>
          ))}
        </Pressable>

        {/* Continue */}
        <PrimaryButton
          title="Continue"
          onPress={onContinue}
          disabled={code.length !== 6}
          backgroundColor={code.length === 6 ? c.yellow[500] : c.surface2}
          borderColor={code.length === 6 ? c.yellow[600] + "40" : c.border}
          textColor={code.length === 6 ? c.accentText : c.muted}
          textStyle={{ letterSpacing: 0.5 }}
        />

        {/* Resend */}
        <Pressable
          onPress={onResend}
          style={({ pressed }) => ({
            marginTop: 14,
            opacity: pressed ? 0.7 : 1,
            alignItems: "center",
          })}
        >
          <Text style={{ color: c.info, fontWeight: "700", fontSize: typeScale.body.fontSize }}>
            Resend OTP
          </Text>
        </Pressable>

        {/* Helper */}
        <View style={{ marginTop: 18, alignItems: "center" }}>
          <Text style={{ fontSize: typeScale.caption.fontSize, color: c.muted, textAlign: "center" }}>
            Enter the 6-digit code sent to your registered mobile number
          </Text>
          <Text style={{ marginTop: 4, fontSize: typeScale.tiny.fontSize, color: c.muted + "AA", textAlign: "center" }}>
            Demo: Enter any 6 digits to continue
          </Text>
        </View>
      </View>
    </AuthGradientScreen>
  );
}
