import React, { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";
import { fetchTips, getCachedTips, setCachedTips } from "../../services/notificationApi";
import { useAppSettings } from "../../context/SettingsProvider";

export default function TipsScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();
  const [tips, setTips] = useState<any[]>([]);
  const [asOf, setAsOf] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadCached = useCallback(async () => {
    const cached = await getCachedTips();
    if (cached?.data) {
      setTips(cached.data);
      setAsOf(cached.asOf || null);
    }
  }, []);

  const refreshTips = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetchTips({
        shopcd: defaultStore.storecd,
        locationcd: defaultStore.locationcd,
      });
      const serverTime = res?.serverTime || new Date().toISOString();
      const data = Array.isArray(res?.data) ? res.data : [];
      setTips(data);
      setAsOf(serverTime);
      await setCachedTips({ asOf: serverTime, data });
    } finally {
      setLoading(false);
    }
  }, [defaultStore?.storecd, defaultStore?.locationcd, loading]);

  useEffect(() => {
    loadCached();
  }, [loadCached]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="chevron-left" size={22} color={c.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Tips & Reminders</Text>
          {asOf && (
            <Text style={[styles.headerSubtitle, { color: c.muted }]}>
              As of {new Date(asOf).toLocaleString()}
            </Text>
          )}
        </View>
        <Pressable
          onPress={refreshTips}
          disabled={loading}
          style={[styles.refreshButton, { backgroundColor: c.surface2, borderColor: c.border }]}
        >
          <Feather name="refresh-cw" size={16} color={c.muted} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {tips.length === 0 && (
          <Text style={[styles.emptyState, { color: c.muted }]}>
            No tips available yet.
          </Text>
        )}
        {tips.map((tip, idx) => (
          <View key={`${tip.id}-${idx}`} style={[styles.tipCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.tipHeader}>
              <Text style={[styles.tipTitle, { color: c.text }]}>{tip.title}</Text>
              {tip.category ? (
                <View style={[styles.tag, { backgroundColor: c.surface2 }]}>
                  <Text style={[styles.tagText, { color: c.muted }]}>{tip.category}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.tipBody, { color: c.muted }]}>{tip.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: typeScale.title.fontSize,
    fontWeight: "900",
  },
  headerSubtitle: {
    fontSize: typeScale.caption.fontSize,
    marginTop: 2,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  tipCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  tipTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
    flex: 1,
    paddingRight: 12,
  },
  tipBody: {
    fontSize: typeScale.bodySm.fontSize,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  tagText: {
    fontSize: typeScale.nano.fontSize,
    fontWeight: "700",
  },
  emptyState: {
    textAlign: "center",
    paddingVertical: 20,
    fontSize: typeScale.bodySm.fontSize,
  },
});
