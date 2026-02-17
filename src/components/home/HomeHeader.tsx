import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { hexToRGBA } from "../../utils/colors";

type HomeHeaderProps = {
  colors: any;
  styles: any;
  isSyncing: boolean;
  defaultStore: any;
  greetingText: string;
  displayName: string;
  profileInitials: string;
  onOpenStorePicker: () => void;
  onOpenNotifications: () => void;
  pendingCount: number;
  unreadCount: number;
  onProfilePress: () => void;
};

const HomeHeader: React.FC<HomeHeaderProps> = ({
  colors: c,
  styles,
  isSyncing,
  defaultStore,
  greetingText,
  displayName,
  profileInitials,
  onOpenStorePicker,
  onOpenNotifications,
  pendingCount,
  unreadCount,
  onProfilePress,
}) => {
  return (
    <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
      <View style={styles.headerLeft}>
        <Text style={[styles.greeting, { color: c.muted }]}>{greetingText}</Text>
        <Text style={[styles.userName, { color: c.text }]}>{displayName}</Text>
      </View>

      <View style={styles.headerRight}>
        {isSyncing && (
          <Pressable style={{ padding: 6, marginRight: 4 }}>
            <Ionicons name="sync" size={20} color={c.info} />
            <View style={[styles.syncBadge, { backgroundColor: c.info, borderColor: c.surface }]} />
          </Pressable>
        )}

        {defaultStore && (
          <Pressable
            onPress={onOpenStorePicker}
            style={[styles.storePill, { backgroundColor: c.surface2, borderColor: c.border }]}
          >
            <Ionicons name="storefront-outline" size={14} color={c.muted} />
            <Text style={[styles.storePillText, { color: c.text }]} numberOfLines={1}>
              {defaultStore.storeName}
            </Text>
            <Ionicons name="chevron-down" size={14} color={c.muted} />
          </Pressable>
        )}

        <Pressable style={styles.notificationButton} onPress={onOpenNotifications}>
          <Feather name="bell" size={20} color={c.text} />
          {(pendingCount + unreadCount) > 0 && (
            <View style={[styles.notificationBadge, { backgroundColor: c.danger }]}>
              <Text style={styles.notificationBadgeText}>{pendingCount + unreadCount}</Text>
            </View>
          )}
        </Pressable>

        <Pressable
          onPress={onProfilePress}
          style={[styles.profileButton, { backgroundColor: hexToRGBA(c.accent, 0.1) }]}
        >
          <Text style={[styles.profileInitial, { color: c.accentTextStrong }]}>{profileInitials}</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default HomeHeader;
