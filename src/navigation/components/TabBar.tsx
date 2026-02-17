import React, { useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Platform,
  Pressable,
  Modal,
  Animated,
  Dimensions,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";
import { showMessage } from "../../services/messageService";

const { width, height } = Dimensions.get("window");

type MenuItem = {
  id: number;
  label: string;
  icon: any;
  color: string;
  action: () => void;
};

const alpha = (hex: string, a: number) => {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
};

/* Shared constants - MUST match HomeScreen exactly (FAB now 70%) */
const FAB_SIZE = Math.round(50); // 70% of 56 => 39
const FAB_RADIUS = FAB_SIZE / 2;
const NOTCH_RADIUS = FAB_RADIUS * 0.85;
const NOTCH_DIAMETER = NOTCH_RADIUS * 2;
const NOTCH_SINK = 24;
const NOTCH_WIDTH = FAB_SIZE + 0;
const ARCH_WIDTH = FAB_SIZE + 10;
const ARCH_HEIGHT = ARCH_WIDTH / 2;


const TAB_HEIGHT = Platform.OS === "ios" ? 85 : 70;
const FAB_BOTTOM = Platform.OS === "ios" ? 46 : 40;

export function CustomTabBar({ state, navigation }: any) {
  const { theme } = useAppTheme();
  const c: any = theme.colors;

  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const radialPalette = useMemo(() => {
    const y500 = c.yellow?.[500] ?? c.accent;
    const y400 = c.yellow?.[400] ?? y500;
    const y300 = c.yellow?.[300] ?? y500;

    return [
      y500,
      y400,
      y300,
      c.info ?? "#4A90E2",
      c.success ?? "#22C55E",
      c.warning ?? "#F59E0B",
      "#8B5CF6",
      "#EC4899",
    ];
  }, [c]);

  const toggleMenu = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}

    if (!menuVisible) {
      setMenuVisible(true);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 60,
          friction: 8,
        }),
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 60,
          friction: 8,
        }),
        Animated.timing(rotateAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setSelectedMenu(null);
        setMenuVisible(false);
      });
    }
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "22deg"],
  });

  const containerSize = width * 0.85;
  const center = containerSize / 2;
  const radius = containerSize * 0.33;


const doLogout = () => {
  let rootNavigator = navigation;
  while (rootNavigator.getParent()) {
    rootNavigator = rootNavigator.getParent();
  }
  rootNavigator.reset({ 
    index: 0, 
    routes: [{ name: "Login" }] 
  });
};

  // ✅ Sync removed from radial menu
  const menuItems: MenuItem[] = useMemo(() => {
    const items: Array<Omit<MenuItem, "color"> & { colorIdx: number }> = [
      {
        id: 1,
        label: "Receive GRN",
        icon: "inbox",
        colorIdx: 0,
        action: () => navigation.navigate("Receive"),
      },
      {
        id: 2,
        label: "New Stock Request",
        icon: "clipboard",
        colorIdx: 1,
        action: () => navigation.navigate("New Request"),
      },
      {
        id: 3,
        label: "Requests",
        icon: "list",
        colorIdx: 2,
        action: () => navigation.navigate("Requests"),
      },
      {
        id: 4,
        label: "Settings",
        icon: "settings",
        colorIdx: 4,
        action: () => navigation.navigate("Settings"),
      },
      {
        id: 5,
        label: "Log out",
        icon: "log-out",
        colorIdx: 5,
        action: () => {
          showMessage({
            title: "Log out",
            message: "Are you sure you want to log out?",
            buttons: [
              { text: "No, go back", style: "cancel" },
              { text: "Yes, log out", style: "destructive", onPress: doLogout },
            ],
          });
        },
      },
    ];

    return items.map((it) => ({
      id: it.id,
      label: it.label,
      icon: it.icon,
      color: radialPalette[it.colorIdx % radialPalette.length],
      action: it.action,
    }));
  }, [navigation, radialPalette, doLogout]);

  const handleMenuPress = async (item: MenuItem) => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    setSelectedMenu(item);
    setTimeout(async () => {
      await toggleMenu();
      item.action();
    }, 200);
  };

  const getTabIcon = (name: string) => {
    switch (name) {
      case "Home":
        return "home";
      case "Sales":
        return "shopping-cart";
      case "Requests":
        return "list";
      case "Receive":
        return "inbox";
      case "Settings":
        return "settings";
      case "Exit":
        return "log-out";
      default:
        return "circle";
    }
  };

  const getTabLabel = (name: string) => {
    switch (name) {
      case "Home":
        return "Home";
      case "Sales":
        return "Sales";
      case "Requests":
        return "Requests";
      case "Receive":
        return "Receive";
      case "Settings":
        return "Settings";
      case "Exit":
        return "Exit";
      default:
        return name;
    }
  };

  const tabBg = theme.mode === "dark" ? c.surface : "#FFFFFF";
  const tabBorder = theme.mode === "dark" ? c.border : alpha(c.border, 0.5);
  const active = c.yellow?.[500] ?? c.accent;
  const inactive = c.muted;

  const HIDDEN_TABS = new Set(["New Request", "Sync", "Requests"]);
  const routes = state.routes.filter((r: any) => !HIDDEN_TABS.has(r.name));

  const mid = Math.ceil(routes.length / 2);
  const leftRoutes = routes.slice(0, mid);
  const rightRoutes = routes.slice(mid);

  return (
    <>
      {/* Tab Bar with notch space */}
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: tabBg,
            borderTopColor: tabBorder,
            height: TAB_HEIGHT,
            paddingBottom: Platform.OS === "ios" ? 10 : 5,
             paddingTop: 0,
          },
        ]}
      >
        {/* Left tabs */}
        <View style={styles.sideRow}>
          {leftRoutes.map((route: any) => {
            const index = state.routes.findIndex((r: any) => r.key === route.key);
            const isFocused = state.index === index;

            return (
              <Pressable
                key={route.key}
                onPress={() => !isFocused && navigation.navigate(route.name)}
                style={styles.tabItem}
              >
                <Feather
                  name={getTabIcon(route.name) as any}
                  size={22}
                  color={isFocused ? active : inactive}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: isFocused ? active : inactive,
                      fontWeight: isFocused ? "800" : "600",
                    },
                  ]}
                >
                  {getTabLabel(route.name)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Notch space - empty area for FAB */}
        <View style={{ width: NOTCH_WIDTH }} />

        {/* Right tabs */}
        <View style={styles.sideRow}>
          {rightRoutes.map((route: any) => {
            const index = state.routes.findIndex((r: any) => r.key === route.key);
            const isFocused = state.index === index;

            return (
              <Pressable
                key={route.key}
                onPress={() => !isFocused && navigation.navigate(route.name)}
                style={styles.tabItem}
              >
                <Feather
                  name={getTabIcon(route.name) as any}
                  size={22}
                  color={isFocused ? active : inactive}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: isFocused ? active : inactive,
                      fontWeight: isFocused ? "800" : "600",
                    },
                  ]}
                >
                  {getTabLabel(route.name)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Floating Action Button - positioned absolutely */}
    
<View
  pointerEvents="none"
  style={{
    position: "absolute",
    left: width / 2 - ARCH_WIDTH / 2, // This centers the arch exactly like the FAB
    bottom: TAB_HEIGHT - 1,
    width: ARCH_WIDTH,
    height: ARCH_HEIGHT,
    borderTopLeftRadius: ARCH_HEIGHT,
    borderTopRightRadius: ARCH_HEIGHT,
    borderWidth: 1,
    borderColor: tabBorder,
    borderBottomWidth: 0,
    backgroundColor: "transparent",
  }}
/>

      <Pressable
        onPress={toggleMenu}
        style={{
          position: "absolute",
          bottom: FAB_BOTTOM,
          left: width / 2 - FAB_RADIUS,
          width: FAB_SIZE,
          height: FAB_SIZE,
          borderRadius: FAB_RADIUS,
          backgroundColor: active,
          justifyContent: "center",
          alignItems: "center",
          borderWidth: 2,
          borderColor: theme.mode === "dark" ? alpha(active, 0.55) : alpha(active, 0.35),
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: theme.mode === "dark" ? 0.35 : 0.18,
          shadowRadius: 18,
          elevation: 12,
          zIndex: 900,
        }}
      >
        <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
          <Ionicons
            name={(menuVisible ? "close" : "apps") as any}
            size={Math.round(FAB_SIZE * 0.55)} // scale icon with FAB
            color={c.accentText ?? "#111"}
          />
        </Animated.View>
      </Pressable>

      {/* Radial Menu Modal */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={toggleMenu}
        statusBarTranslucent
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: c.overlay,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={toggleMenu}
        >
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <View
              style={{
                width: containerSize,
                height: containerSize,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {menuItems.map((item, index) => {
                const angle = (index * 360) / menuItems.length - 90;
                const x = radius * Math.cos((angle * Math.PI) / 180);
                const y = radius * Math.sin((angle * Math.PI) / 180);

                return (
                  <View
                    key={item.id}
                    style={{
                      position: "absolute",
                      left: center + x - 32,
                      top: center + y - 32,
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => handleMenuPress(item)}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        backgroundColor: item.color,
                        justifyContent: "center",
                        alignItems: "center",
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.3,
                        shadowRadius: 14,
                        elevation: 8,
                      }}
                    >
                      <Feather name={item.icon as any} size={26} color="#111827" />
                    </TouchableOpacity>

                    <Text
                      style={{
                        marginTop: 8,
                        width: 92,
                        textAlign: "center",
                        fontSize: typeScale.captionSm.fontSize,
                        color: c.text,
                        fontWeight: "800",
                        marginLeft: -14,
                      }}
                      numberOfLines={2}
                    >
                      {item.label}
                    </Text>
                  </View>
                );
              })}

              {/* center display unchanged */}
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1, 
    paddingHorizontal: 8,
  },
  sideRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    fontSize: typeScale.captionSm.fontSize,
    marginTop: 4,
  },
});
