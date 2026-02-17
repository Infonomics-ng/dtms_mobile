// src/screens/auth/LoginScreen.tsx
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Platform, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { login } from '../../services/authApi';
import { useAppSettings } from "../../context/SettingsProvider";
import { useAuth } from "../../context/AuthContext";
import { AuthGradientScreen } from "./AuthGradientScreen";
import { ThemeToggle } from "../../state/theme/ThemeToggle";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { typeScale } from "../../styles/typeScale";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { showMessage } from "../../services/messageService";
import { getApiHost } from "../../config/apiConfig";

export default function LoginScreen({ navigation }: any) {
  const { theme, mode } = useAppTheme();
  const { setDefaultStore, setAvailableStores } = useAppSettings();
  const { refreshAuthState } = useAuth() as any;

  const c = theme.colors;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [hide, setHide] = useState(true);

    const handleLogin = async () => {
      if (!username.trim() || !password.trim()) {
        setErr('Please enter username and password');
        return;
      }
      
      setLoading(true);
      setErr('');
      
      const result = await login(username, password);
      
      setLoading(false);
      
      if (result.success) {
        await AsyncStorage.setItem("userData", JSON.stringify(result.data?.user ?? {}));

        const locations = Array.isArray(result.data?.user?.location) ? result.data.user.location : [];
        const stores = locations.map((loc: any) => ({
          storecd: loc.shopcd,
          storeName: loc.shopname,
          locationcd: loc.locationcd,
          locationName: loc.locationname,
          subtitle: loc.locationname,
          prylocation_flag: loc.prylocation_flag,
        }));
        await setAvailableStores(stores);

        if (stores.length === 1) {
          await setDefaultStore(stores[0]);
        } else {
          const primary = stores.find((s: any) => Number(s.prylocation_flag) === 1);
          if (primary) await setDefaultStore(primary);
        }
        await refreshAuthState();
        // Navigate to main app
        // navigation.reset({
        //   index: 0,
        //   routes: [{ name: 'MainApp' }],
        // });
        navigation.navigate("Otp", { username });
        return;
      } else {
        console.error("[Login] failed", result);
        setErr(result.error || 'Login failed');
        const debugMessage = result.errorDetails
          ? `${result.error || "Login failed"}\n\n${result.errorDetails}`
          : (result.error || "Login failed");
        showMessage({ title: "Login Failed", message: debugMessage });
      }
    };

  const onLogin = () => {
    setErr("");

    if (username.trim() === "user" && password === "user") {
      navigation.navigate("Otp", { username });
      return;
    }
    setErr("Invalid username or password. Try user / user");
  };

  return (
    <AuthGradientScreen contentStyle={{ justifyContent: "center" }}>
      {/* Top row: spacer + toggle (reliable touches) */}
      <View
        style={{
          position: "absolute",
          top: 8,
          left: 0,
          right: 0,
          paddingHorizontal: 22,
          flexDirection: "row",
          justifyContent: "flex-end",
          zIndex: 20,
          elevation: 20,
        }}
        pointerEvents="box-none"
      >
        <ThemeToggle />
      </View>

      {/* Logo */}
      <View style={{ alignItems: "center", marginBottom: 18 }}>
        <View
          style={{
            width: 92,
            height: 92,
            borderRadius: 46,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: c.yellow[500] + "20",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: typeScale.headlineLg.fontSize,
                fontWeight: "900",
                color: mode === "dark" ? c.yellow[400] : c.yellow[600],
              }}
            >
              MTN
            </Text>
          </View>
        </View>

        <Image
          source={
            mode === "dark"
              ? require("../../../assets/digitrade-darkmode-white-trade.png")
              : require("../../../assets/digitrade-logo-mtn.png")
          }
          resizeMode="contain"
          style={{ marginTop: 8, width: 230 * 1.5, height: 70 * 1.5 }}
        />
        <Text style={{ marginTop: 4, fontSize: typeScale.caption.fontSize, color: c.muted }}>
          Sign in to continue
        </Text>
      </View>

      {/* Login Card */}
      <View
        style={{
          backgroundColor: c.surface,
          borderRadius: 18,
          padding: 20,
          borderWidth: 1,
          borderColor: c.border,
        }}
      >
        {err !== "" && (
          <View
            style={{
              backgroundColor: c.danger + "15",
              borderRadius: 12,
              padding: 12,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: c.danger + "30",
            }}
          >
            <Text style={{ color: c.danger, fontSize: typeScale.bodySm.fontSize, fontWeight: "600", textAlign: "center" }}>
              {err}
            </Text>
          </View>
        )}

        {/* Username */}
        <Text style={{ fontSize: typeScale.bodySm.fontSize, color: c.muted, marginBottom: 6, fontWeight: "600" }}>
          Username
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
          <Ionicons name="person-outline" size={18} color={c.muted} />
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Enter username"
            placeholderTextColor={c.muted + "AA"}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ flex: 1, marginLeft: 12, fontSize: typeScale.bodyLg.fontSize, color: c.text }}
          />
        </View>

        {/* Password */}
        <Text
          style={{
            fontSize: typeScale.bodySm.fontSize,
            color: c.muted,
            marginTop: 16,
            marginBottom: 6,
            fontWeight: "600",
          }}
        >
          Password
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
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={c.muted + "AA"}
            secureTextEntry={hide}
            style={{ flex: 1, marginLeft: 12, fontSize: typeScale.bodyLg.fontSize, color: c.text }}
          />
          <Pressable onPress={() => setHide((p) => !p)} style={{ padding: 6, marginLeft: 6 }}>
            <Ionicons name={hide ? "eye-outline" : "eye-off-outline"} size={20} color={c.muted} />
          </Pressable>
        </View>

        {/* Links */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
          <Pressable onPress={() => navigation.navigate("ForgotPassword")}>
            <Text style={{ fontSize: typeScale.bodySm.fontSize, color: c.info, fontWeight: "600" }}>Forgot Password</Text>
          </Pressable>
          <Pressable onPress={() => setErr("Use 'user' for both username and password (mock)")}>
            <Text style={{ fontSize: typeScale.bodySm.fontSize, color: c.info, fontWeight: "600" }}>Trouble logging in?</Text>
          </Pressable>
        </View>
        <View style={{ marginTop: 10, alignItems: "center" }}>
          <Pressable onPress={() => navigation.navigate("ServerSetup")}>
            <Text style={{ fontSize: typeScale.bodySm.fontSize, color: c.info, fontWeight: "700" }}>
              Server Setup
            </Text>
          </Pressable>
          <Text style={{ marginTop: 6, fontSize: typeScale.captionSm.fontSize, color: c.muted }}>
            Active server: {getApiHost()}
          </Text>
        </View>

        {/* Button */}
        <PrimaryButton
          title="Login"
          onPress={handleLogin}
          disabled={loading || !username.trim() || !password.trim()}
          backgroundColor={c.yellow[500]}
          borderColor={c.yellow[600] + "40"}
          textColor={c.accentText}
          style={{ marginTop: 20 }}
        />

        {/* Theme indicator */}
        <View style={{ alignItems: "center", marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: c.border + "40" }}>
          <Text style={{ fontSize: typeScale.captionSm.fontSize, color: c.muted, fontWeight: "600" }}>
            Current theme: {mode === "dark" ? "Dark 🌙" : "Light ☀️"}
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={{ alignItems: "center", marginTop: 24 }}>
        <Text style={{ fontWeight: "900", color: c.info ?? c.text, letterSpacing: 2 }}>
          Infonomics
        </Text>
        <Text style={{ marginTop: 8, fontSize: typeScale.captionSm.fontSize, color: c.muted }}>
          Version: 1.0.0.20251101
        </Text>
      </View>
    </AuthGradientScreen>
  );
}
