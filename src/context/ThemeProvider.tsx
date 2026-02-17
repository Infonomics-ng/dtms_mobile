// theme/ThemeProvider.tsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DARK_THEME, LIGHT_THEME, ThemeMode, AppTheme } from "../state/theme/theme";

type ThemeCtx = {
  theme: AppTheme;

  mode: ThemeMode;
  setMode: (m: ThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
};

const ThemeContext = createContext<ThemeCtx | null>(null);
const KEY = "APP_THEME_MODE";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(KEY);
      if (saved === "dark" || saved === "light") setModeState(saved);
    })();
  }, []);

  const setMode = async (m: ThemeMode) => {
    setModeState(m);
    await AsyncStorage.setItem(KEY, m);
  };

  // ✅ IMPORTANT: functional update prevents stale closure
  const toggleMode = async () => {
    setModeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(KEY, next);
      return next;
    });
  };

  const theme = useMemo(() => (mode === "dark" ? DARK_THEME : LIGHT_THEME), [mode]);

  return (
    <ThemeContext.Provider value={{ theme, mode, setMode, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppTheme must be used inside ThemeProvider");
  return ctx;
}
