// App.tsx
import React, { useMemo, useEffect } from "react";
import { AppState, Platform } from "react-native";
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as NavigationBar from "expo-navigation-bar";
import { ThemeProvider, useAppTheme } from "./context/ThemeProvider";
import LoginNavigator from "./navigation/LoginNavigator"; // ✅ Changed from AppNavigator
import { SettingsProvider } from "./context/SettingsProvider";
import { AuthProvider } from "./context/AuthContext";
import { SyncProvider } from './context/SyncContext';
import { MessageProvider } from "./context/MessageProvider";
import { registerBackgroundSync } from "./services/backgroundSync";
import { navigationRef } from "./navigation/RootNavigation";
import { hydrateServerConfig } from "./services/serverConfig";

function AppContent() {
  const { theme, mode } = useAppTheme();

  const navigationTheme = useMemo(() => {
    const base = mode === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.accent,
        background: theme.colors.bg,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.accent,
      },
    };
  }, [mode, theme.colors]);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <LoginNavigator /> {/* ✅ Now starts with Login */}
    </NavigationContainer>
  );
}
//
// import { cleanupCorruptedProducts } from './utils/sync/storageCleanup';

// // Call this on app startup
// cleanupCorruptedProducts().catch(console.error);

export default function App() {
  useEffect(() => {
    hydrateServerConfig()
      .then(() => registerBackgroundSync())
      .catch((error) => {
        console.warn("Server/bootstrap init failed:", error);
      });
    if (Platform.OS === "android") {
      NavigationBar.setVisibilityAsync("hidden").catch(() => {});
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          NavigationBar.setVisibilityAsync("hidden").catch(() => {});
        }
      });
      return () => sub.remove();
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <MessageProvider>
          <SettingsProvider>
            <AuthProvider>
              <SyncProvider>
                <AppContent />
              </SyncProvider>
            </AuthProvider>
          </SettingsProvider>
        </MessageProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
