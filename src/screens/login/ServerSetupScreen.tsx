import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { useAppTheme } from "../../context/ThemeProvider";
import { AuthGradientScreen } from "./AuthGradientScreen";
import { typeScale } from "../../styles/typeScale";
import {
  ServerOption,
  hydrateServerConfig,
  probeServer,
  resetServerToDefault,
  saveServerConfig,
  upsertServerOption,
} from "../../services/serverConfig";
import { getApiHost } from "../../config/apiConfig";
import { showMessage } from "../../services/messageService";

export default function ServerSetupScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const [servers, setServers] = useState<ServerOption[]>([]);
  const [activeUrl, setActiveUrl] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const state = await hydrateServerConfig();
    setServers(state.servers);
    setActiveUrl(state.activeUrl);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveActive = async () => {
    try {
      setBusy(true);
      const next = await saveServerConfig({ servers, activeUrl });
      setServers(next.servers);
      setActiveUrl(next.activeUrl);
      showMessage({ title: "Saved", message: "Server updated for this device." });
      navigation.goBack();
    } catch (error: any) {
      showMessage({ title: "Save Failed", message: error?.message || "Could not save server." });
    } finally {
      setBusy(false);
    }
  };

  const onAddServer = async () => {
    if (!url.trim()) {
      showMessage({ title: "Missing URL", message: "Enter a server IP or URL." });
      return;
    }
    try {
      setBusy(true);
      const next = await upsertServerOption({ label, url });
      setServers(next.servers);
      setActiveUrl(next.activeUrl);
      setLabel("");
      setUrl("");
    } catch (error: any) {
      showMessage({ title: "Add Failed", message: error?.message || "Could not add server." });
    } finally {
      setBusy(false);
    }
  };

  const onTest = async () => {
    if (!activeUrl) return;
    setBusy(true);
    const result = await probeServer(activeUrl);
    setBusy(false);
    if (result.ok) {
      showMessage({
        title: "Reachable",
        message: `Server reachable (HTTP ${result.status ?? "?"}).`,
      });
      return;
    }
    showMessage({
      title: "Not Reachable",
      message: result.error || "Could not connect to server.",
    });
  };

  const onReset = async () => {
    try {
      setBusy(true);
      const next = await resetServerToDefault();
      setServers(next.servers);
      setActiveUrl(next.activeUrl);
      showMessage({ title: "Reset", message: "Server reset to default." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthGradientScreen contentStyle={{ justifyContent: "center" }}>
      <View
        style={{
          backgroundColor: c.surface,
          borderRadius: 18,
          padding: 18,
          borderWidth: 1,
          borderColor: c.border,
          maxHeight: "88%",
        }}
      >
        <Text style={{ color: c.text, fontSize: typeScale.title.fontSize, fontWeight: "900" }}>
          Server Setup
        </Text>
        <Text style={{ color: c.muted, marginTop: 6, fontSize: typeScale.bodySm.fontSize }}>
          Select or add backend endpoint before login.
        </Text>
        <Text style={{ color: c.muted, marginTop: 4, fontSize: typeScale.caption.fontSize }}>
          Current: {getApiHost()}
        </Text>

        <ScrollView style={{ marginTop: 14, maxHeight: 220 }}>
          {servers.map((item) => {
            const selected = item.url === activeUrl;
            return (
              <Pressable
                key={item.id}
                onPress={() => setActiveUrl(item.url)}
                style={{
                  borderWidth: 1,
                  borderColor: selected ? c.accent : c.border,
                  backgroundColor: selected ? `${c.accent}22` : c.surface2,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: c.text, fontWeight: "700" }}>{item.label}</Text>
                <Text style={{ color: c.muted, marginTop: 2 }}>{item.url}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={{ color: c.muted, marginTop: 8, marginBottom: 4, fontWeight: "600" }}>Add new server</Text>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="Label (optional)"
          placeholderTextColor={`${c.muted}AA`}
          style={{
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: c.surface2,
            color: c.text,
            marginBottom: 8,
          }}
        />
        <TextInput
          value={url}
          onChangeText={setUrl}
          placeholder="192.168.x.x:4015 or https://api.example.com"
          placeholderTextColor={`${c.muted}AA`}
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: c.surface2,
            color: c.text,
          }}
        />

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          <Pressable
            onPress={onAddServer}
            disabled={busy}
            style={{
              flex: 1,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              backgroundColor: c.surface2,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text style={{ color: c.text, fontWeight: "700" }}>Add</Text>
          </Pressable>
          <Pressable
            onPress={onTest}
            disabled={busy || !activeUrl}
            style={{
              flex: 1,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              backgroundColor: c.surface2,
              borderWidth: 1,
              borderColor: c.border,
              opacity: activeUrl ? 1 : 0.6,
            }}
          >
            <Text style={{ color: c.text, fontWeight: "700" }}>Test</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
          <Pressable
            onPress={onReset}
            disabled={busy}
            style={{
              flex: 1,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              backgroundColor: c.surface2,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text style={{ color: c.text, fontWeight: "700" }}>Reset Default</Text>
          </Pressable>
          <Pressable
            onPress={saveActive}
            disabled={busy || !activeUrl}
            style={{
              flex: 1,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              backgroundColor: c.accent,
              borderWidth: 1,
              borderColor: c.accent,
              opacity: activeUrl ? 1 : 0.6,
            }}
          >
            <Text style={{ color: c.accentText, fontWeight: "800" }}>
              {busy ? "Working..." : "Use Server"}
            </Text>
          </Pressable>
        </View>

        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 12, alignItems: "center" }}>
          <Text style={{ color: c.info, fontWeight: "700" }}>Back to Login</Text>
        </Pressable>
      </View>
    </AuthGradientScreen>
  );
}
