// theme.ts
export type ThemeMode = "dark" | "light";

export type AppTheme = {
  mode: ThemeMode;
  colors: {
    /* Core colors*/
    bg: string;
    dangerBg: string;
    surface: string;
    surface2: string;
    surface3: string; // NEW: For elevated surfaces like modals, drawers
    text: string;
    muted: string;
    border: string;
    
    /* Primary accent (yellow-based)*/
    accent: string;
    accentText: string;
    accentTextStrong: string;
    
    /* Extended yellow palette*/
    yellow: {
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string; /* main accent*/
      600: string;
      700: string;
      800: string;
      900: string;
    };
    infoColor: {
       100: string;
    };
    
    /* Semantic colors*/
    success: string;
    warning: string;
    danger: string;
    info: string;
    infoText: string;
    
    /* UI specific*/
    overlay: string;
    shimmer: string;
    
    /* Radial menu colors (8 distinct colors for menu items)*/
    radial: string[];
  };
};

export const generateRadialColors = (mode: ThemeMode): string[] => {
  const baseColors = mode === "dark" ? [
    "#FFD700", /* Gold*/
    "#FFCC00", /* MTN Yellow*/
    "#FFB347", /* Light Orange*/
    "#FF9A3C", /* Orange*/
    "#FF7F50", /* Coral*/
    "#FF6B35", /* Deep Orange*/
    "#FFA500", /* Orange*/
    "#FF8C00", /* Dark Orange*/
  ] : [
    "#FFCC00", /* MTN Yellow*/
    "#E6B800", /* Darker Yellow*/
    "#FFD966", /* Light Yellow*/
    "#FFB347", /* Light Orange*/
    "#FF9A3C", /* Orange*/
    "#FF8C42", /* Warm Orange*/
    "#FF7F50", /* Coral*/
    "#FF6B35", /* Deep Orange*/
  ];
  
  return baseColors;
};

export const DARK_THEME: AppTheme = {
  mode: "dark",
  colors: {
    bg: "#0A0A0A",
    dangerBg: "#3a0f14",
    // FIX: Changed from very transparent to more opaque for UI surfaces
    surface: "#1A1A1A", // Changed from rgba(255,255,255,0.05)
    surface2: "#222222", // Changed from rgba(255,255,255,0.08)
    // NEW: Elevated surface for modals, drawers, popups
    surface3: "#2A2A2A", // More opaque for elevated UI
    text: "#FAFAFA",
    muted: "#9CA3AF",
    // FIX: Slightly more opaque border for better visibility
    border: "rgba(255,255,255,0.15)", // Changed from 0.12 to 0.15
    
    accent: "#FFCC00",
    accentText: "#0F172A",
    accentTextStrong: "#FFCC00",
    
    yellow: {
      50: "#FFFBEB",
      100: "#FEF3C7",
      200: "#FDE68A",
      300: "#FCD34D",
      400: "#FBBF24",
      500: "#FFCC00", /* Main accent*/
      600: "#D97706",
      700: "#B45309",
      800: "#92400E",
      900: "#78350F",
    },
    infoColor: {
       100: "#C00000"
    },
    
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
    info: "#3B82F6",
    infoText: "#FFFFFF",
    
    overlay: "rgba(0,0,0,0.85)",
    shimmer: "rgba(255,255,255,0.1)",
    
    radial: generateRadialColors("dark"),
  },
};

export const LIGHT_THEME: AppTheme = {
  mode: "light",
  colors: {
    // Align with client light theme: crisp whites + cool grays + amber accent
    bg: "#F9FAFB",
    dangerBg: "#FEF2F2",
    surface: "#FFFFFF",
    surface2: "#F3F4F6",
    // Elevated surface for modals, drawers, popups
    surface3: "#FFFFFF",
    text: "#111827",
    muted: "#374151",
    border: "#E5E7EB",
    
    accent: "#EAB308",
    accentText: "#111827",
    accentTextStrong: "#A16207",
    
    yellow: {
      50: "#FEFCE8",
      100: "#FEF9C3",
      200: "#FEF08A",
      300: "#FDE047",
      400: "#FACC15",
      500: "#EAB308", /* Main accent */
      600: "#CA8A04",
      700: "#A16207",
      800: "#854D0E",
      900: "#713F12",
    },    
    infoColor: {
       100: "#C00000"
    },
    
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
    info: "#3B82F6",
    infoText: "#FFFFFF",
    
    overlay: "rgba(15,23,42,0.6)",
    shimmer: "rgba(0,0,0,0.04)",
    
    radial: generateRadialColors("light"),
  },
};
