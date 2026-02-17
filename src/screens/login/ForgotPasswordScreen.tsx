// src/screens/auth/ForgotPasswordScreen.tsx
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { AuthGradientScreen } from "./AuthGradientScreen";
import { ThemeToggle } from "../../state/theme/ThemeToggle";
import { AuthHeader } from "../../components/auth/AuthHeader";
import { AuthFooter } from "../../components/auth/AuthFooter";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { typeScale } from "../../styles/typeScale";
import { showMessage } from "../../services/messageService";

export default function ForgotPasswordScreen({ navigation }: any) {
  const { theme, mode } = useAppTheme();
  const c = theme.colors;

  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [showPassword1, setShowPassword1] = useState(false);
  const [showPassword2, setShowPassword2] = useState(false);

  const ok = p1.length >= 6 && p1 === p2;
  const passwordsMatch = p1 === p2 && p1.length > 0;

  const handleSubmit = () => {
    if (!ok) return;
    showMessage({
      title: "Success",
      message: "Password reset successful!",
      buttons: [{ text: "OK", onPress: () => navigation.goBack() }],
    });
  };

  return (
    <AuthGradientScreen contentStyle={{ paddingTop: 14 }}>
      {/* Header row */}
      <AuthHeader
        title="Reset Password"
        subtitle="Set a new password below"
        onBack={() => navigation.goBack()}
        rightSlot={<ThemeToggle />}
      />

      {/* Form Card */}
      <View
        style={{
          backgroundColor: c.surface,
          borderRadius: 20,
          padding: 24,
          borderWidth: 1,
          borderColor: c.border,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: mode === "dark" ? 0 : 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        {/* New Password */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: typeScale.body.fontSize, color: c.muted, marginBottom: 8, fontWeight: "600" }}>
            New Password
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: Platform.OS === "ios" ? 14 : 12,
              backgroundColor: c.surface2,
            }}
          >
            <Ionicons name="lock-closed-outline" size={18} color={c.muted} />
            <TextInput
              value={p1}
              onChangeText={setP1}
              secureTextEntry={!showPassword1}
              placeholder="••••••••"
              placeholderTextColor={c.muted + "AA"}
              style={{ flex: 1, marginLeft: 12, fontSize: typeScale.bodyLg.fontSize, color: c.text, fontWeight: "500" }}
            />
            <Pressable onPress={() => setShowPassword1((v) => !v)} style={{ padding: 4 }}>
              <Ionicons name={showPassword1 ? "eye-off-outline" : "eye-outline"} size={20} color={c.muted} />
            </Pressable>
          </View>

          {p1.length > 0 && (
            <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1, height: 4, backgroundColor: c.surface2, borderRadius: 2 }}>
                <View
                  style={{
                    width: `${Math.min(p1.length * 14, 100)}%`,
                    height: 4,
                    backgroundColor: p1.length >= 6 ? c.success : c.warning,
                    borderRadius: 2,
                  }}
                />
              </View>
              <Text style={{ marginLeft: 8, fontSize: typeScale.captionSm.fontSize, color: p1.length >= 6 ? c.success : c.warning, fontWeight: "600" }}>
                {p1.length >= 6 ? "Strong" : "Weak"}
              </Text>
            </View>
          )}
        </View>

        {/* Confirm Password */}
        <View style={{ marginBottom: 32 }}>
          <Text style={{ fontSize: typeScale.body.fontSize, color: c.muted, marginBottom: 8, fontWeight: "600" }}>
            Confirm New Password
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: passwordsMatch ? c.success + "40" : c.border,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: Platform.OS === "ios" ? 14 : 12,
              backgroundColor: c.surface2,
            }}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color={passwordsMatch ? c.success : c.muted}
            />
            <TextInput
              value={p2}
              onChangeText={setP2}
              secureTextEntry={!showPassword2}
              placeholder="••••••••"
              placeholderTextColor={c.muted + "AA"}
              style={{ flex: 1, marginLeft: 12, fontSize: typeScale.bodyLg.fontSize, color: c.text, fontWeight: "500" }}
            />
            <Pressable onPress={() => setShowPassword2((v) => !v)} style={{ padding: 4 }}>
              <Ionicons name={showPassword2 ? "eye-off-outline" : "eye-outline"} size={20} color={c.muted} />
            </Pressable>
          </View>

          {p2.length > 0 && (
            <Text style={{ marginTop: 6, fontSize: typeScale.caption.fontSize, color: passwordsMatch ? c.success : c.danger, fontWeight: "600" }}>
              {passwordsMatch ? "✓ Passwords match" : "✗ Passwords do not match"}
            </Text>
          )}
        </View>

        {/* Submit */}
        <PrimaryButton
          title="Reset Password"
          onPress={handleSubmit}
          disabled={!ok}
          backgroundColor={ok ? c.yellow[500] : c.surface2}
          borderColor={ok ? c.yellow[600] + "40" : c.border}
          textColor={ok ? c.accentText : c.muted}
        />

        {/* Requirements */}
        <View style={{ marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: c.border + "40" }}>
          <Text style={{ fontSize: typeScale.caption.fontSize, color: c.muted, fontWeight: "700", marginBottom: 8 }}>
            Password Requirements:
          </Text>
          <View style={{ marginLeft: 8 }}>
            <Text style={{ fontSize: typeScale.captionSm.fontSize, color: p1.length >= 6 ? c.success : c.muted, marginBottom: 4 }}>
              • At least 6 characters {p1.length >= 6 ? "✓" : ""}
            </Text>
            <Text style={{ fontSize: typeScale.captionSm.fontSize, color: passwordsMatch ? c.success : c.muted, marginBottom: 4 }}>
              • Passwords must match {passwordsMatch ? "✓" : ""}
            </Text>
          </View>
        </View>
      </View>

      {/* Footer */}
      <AuthFooter
        line1="Make sure your new password is different from previous passwords"
        line2="Your password is encrypted and securely stored"
      />
    </AuthGradientScreen>
  );
}
