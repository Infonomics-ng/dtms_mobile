import React from "react";
import { View, Text, Pressable, ScrollView, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import { formatCurrency } from "../../screens/sales/utils";

type NotificationsSheetProps = {
  colors: any;
  styles: any;
  visible: boolean;
  onClose: () => void;
  notifTab: "pending" | "info";
  setNotifTab: (tab: "pending" | "info") => void;
  pendingItems: any[];
  pendingMeta: { asOf?: string };
  notifications: any[];
  notifMeta: { asOf?: string };
  pendingCount: number;
  unreadCount: number;
  markAllRead: () => Promise<void>;
  markOneRead: (id: any) => Promise<void>;
};

const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  colors: c,
  styles,
  visible,
  onClose,
  notifTab,
  setNotifTab,
  pendingItems,
  pendingMeta,
  notifications,
  notifMeta,
  pendingCount,
  unreadCount,
  markAllRead,
  markOneRead,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable onPress={onClose} style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.6)" }]}>
        <Pressable style={[styles.notifSheet, { backgroundColor: c.surface }]}>
          <View style={styles.notifHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Notifications</Text>
            <Pressable onPress={onClose}>
              <Feather name="x" size={18} color={c.muted} />
            </Pressable>
          </View>
          <View style={styles.notifTabs}>
            <Pressable
              onPress={() => setNotifTab("pending")}
              style={[
                styles.notifTab,
                { backgroundColor: notifTab === "pending" ? c.surface2 : "transparent" },
              ]}
            >
              <Text style={[styles.notifTabText, { color: c.text }]}>Pending ({pendingCount})</Text>
            </Pressable>
            <Pressable
              onPress={() => setNotifTab("info")}
              style={[
                styles.notifTab,
                { backgroundColor: notifTab === "info" ? c.surface2 : "transparent" },
              ]}
            >
              <Text style={[styles.notifTabText, { color: c.text }]}>Info ({unreadCount})</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
            {notifTab === "pending" && (
              <>
                {pendingMeta.asOf && (
                  <Text style={[styles.recentMeta, { color: c.muted, marginHorizontal: 16 }]}>
                    As of {new Date(pendingMeta.asOf).toLocaleString()}
                  </Text>
                )}
                {pendingItems.length === 0 && (
                  <Text style={[styles.emptyState, { color: c.muted }]}>No pending items.</Text>
                )}
                {pendingItems.map((item, idx) => (
                  <View key={`${item.trxno}-${idx}`} style={[styles.notifItem, { borderColor: c.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notifTitle, { color: c.text }]}>{item.customername}</Text>
                      <Text style={[styles.notifBody, { color: c.muted }]}>
                        {item.docstatus} - {formatCurrency(Number(item.totalamount || 0))}
                      </Text>
                    </View>
                    <Text style={[styles.notifTime, { color: c.muted }]}>
                      {item.updatedat ? new Date(item.updatedat).toLocaleDateString() : ""}
                    </Text>
                  </View>
                ))}
              </>
            )}

            {notifTab === "info" && (
              <>
                {notifMeta.asOf && (
                  <Text style={[styles.recentMeta, { color: c.muted, marginHorizontal: 16 }]}>
                    As of {new Date(notifMeta.asOf).toLocaleString()}
                  </Text>
                )}
                {unreadCount > 0 && (
                  <Pressable
                    onPress={markAllRead}
                    style={[styles.markAllButton, { borderColor: c.border, backgroundColor: c.surface2 }]}
                  >
                    <Text style={[styles.markAllText, { color: c.text }]}>Mark all read</Text>
                  </Pressable>
                )}
                {notifications.length === 0 && (
                  <Text style={[styles.emptyState, { color: c.muted }]}>No notifications.</Text>
                )}
                {notifications.map((item, idx) => (
                  <Pressable
                    key={`${item.id}-${idx}`}
                    onPress={async () => {
                      if (Number(item.unread) === 1) {
                        await markOneRead(item.id);
                      }
                    }}
                    style={[
                      styles.notifItem,
                      {
                        borderColor: c.border,
                        backgroundColor: Number(item.unread) === 1 ? c.surface2 : c.surface,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notifTitle, { color: c.text }]}>{item.title}</Text>
                      <Text style={[styles.notifBody, { color: c.muted }]}>{item.body}</Text>
                    </View>
                    <View style={styles.notifRight}>
                      {Number(item.unread) === 1 && (
                        <View style={[styles.unreadDot, { backgroundColor: c.accent }]} />
                      )}
                    </View>
                  </Pressable>
                ))}
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default NotificationsSheet;
