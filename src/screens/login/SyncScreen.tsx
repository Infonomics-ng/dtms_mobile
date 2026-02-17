// SyncScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, BackHandler } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useSync } from "../../context/SyncContext";
import { SyncStatus } from "../../services/syncService";
import { typeScale } from "../../styles/typeScale";
import { showMessage } from "../../services/messageService";

export default function SyncScreen({ navigation }: any) {
  const { 
    isSyncing, 
    syncItems, 
    startSync, 
    startFullSync,
    startItemSync,
    updateSyncItem,
    getSyncProgress 
  } = useSync();
  
  const [localSyncing, setLocalSyncing] = useState(false);
  const [progress, setProgress] = useState(getSyncProgress());

  const isSyncingActive = isSyncing || localSyncing;

  useEffect(() => {
    setProgress(getSyncProgress());
  }, [syncItems, getSyncProgress]);

  useEffect(() => {
    const onBackPress = () => {
      if (isSyncingActive) {
        showMessage({
          title: "Sync in Progress",
          message: "Sync is still in progress. Are you sure you want to leave?",
          buttons: [
            { text: "Cancel", style: "cancel" },
            { text: "Leave", onPress: () => navigation.replace("MainApp") },
          ],
        });
        return true;
      }
      navigation.replace("MainApp");
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [isSyncingActive, navigation]);

  const handleStartSync = async () => {
    if (isSyncing || localSyncing) return;
    
    setLocalSyncing(true);
    
    try {
      const result = await startSync();
      
      if (!result.success) {
        showMessage({ title: "Sync Incomplete", message: result.message });
      }
    } catch (error) {
      console.error('Sync error:', error);
      showMessage({ title: "Sync Error", message: "Failed to complete sync" });
    } finally {
      setLocalSyncing(false);
    }
  };

  const handleFullSync = async () => {
    if (isSyncing || localSyncing) return;

    showMessage({
      title: "Full Sync",
      message: "This will force a full refresh of all items. Continue?",
      buttons: [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: async () => {
            setLocalSyncing(true);
            try {
              const result = await startFullSync();
              if (!result.success) {
                showMessage({ title: "Sync Incomplete", message: result.message });
              }
            } catch (error) {
              console.error('Full sync error:', error);
              showMessage({ title: "Sync Error", message: "Failed to complete full sync" });
            } finally {
              setLocalSyncing(false);
            }
          },
        },
      ],
    });
  };

  const handleContinue = () => {
    const { synced, total } = progress;
    if (synced < total) {
      showMessage({
        title: "Incomplete Sync",
        message: "Not all items have been synced. Are you sure you want to continue?",
        buttons: [
          { text: "Cancel", style: "cancel" },
          { text: "Continue", onPress: () => navigation.replace("MainApp") },
        ],
      });
    } else {
      navigation.replace("MainApp");
    }
  };

  const getStatusColor = (status: SyncStatus) => {
    switch (status) {
      case "DOWNLOADED": return "#1a7f37";
      case "FAILED": return "#dc2626";
      case "DOWNLOADING": return "#2563eb";
      default: return "#999";
    }
  };

  const getStatusText = (status: SyncStatus) => {
    switch (status) {
      case "DOWNLOADED": return "Downloaded";
      case "FAILED": return "Failed";
      case "DOWNLOADING": return "Downloading...";
      default: return "Pending";
    }
  };

  const allDone = progress.synced === progress.total;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* Header */}
      <View style={{
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
      }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Pressable 
            onPress={() => {
              if (isSyncingActive) {
                showMessage({
                  title: "Sync in Progress",
                  message: "Sync is still in progress. Are you sure you want to leave?",
                  buttons: [
                    { text: "Cancel", style: "cancel" },
                    { text: "Leave", onPress: () => navigation.replace("MainApp") },
                  ],
                });
              } else {
                navigation.replace("MainApp");
              }
            }} 
            style={{ padding: 6 }}
          >
            <Ionicons name="chevron-back" size={20} color="#111" />
          </Pressable>
          <Text style={{ fontSize: typeScale.titleSm.fontSize, fontWeight: "900" }}>Sync</Text>
          
          {isSyncingActive && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="sync" size={14} color="#2563eb" />
              <Text style={{ fontSize: typeScale.caption.fontSize, color: "#2563eb" }}>
                {progress.percentage}% ({progress.synced}/{progress.total})
              </Text>
            </View>
          )}
        </View>

        <Pressable 
          onPress={handleStartSync} 
          style={{ padding: 6 }}
          disabled={isSyncingActive}
        >
          <Ionicons 
            name="refresh" 
            size={20} 
            color={isSyncingActive ? "#999" : "#1a7f37"} 
          />
        </Pressable>
      </View>

      {/* Progress Bar */}
      {isSyncingActive && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <View style={{ 
            height: 6, 
            backgroundColor: '#e5e7eb', 
            borderRadius: 3,
            overflow: 'hidden',
            marginBottom: 8 
          }}>
            <View style={{ 
              width: `${progress.percentage}%`, 
              height: '100%', 
              backgroundColor: '#2563eb',
              borderRadius: 3
            }} />
          </View>
          <Text style={{ fontSize: typeScale.caption.fontSize, color: '#666', textAlign: 'center' }}>
            Syncing {progress.synced} of {progress.total} items
          </Text>
        </View>
      )}

      {/* Sync List */}
      <FlatList
        data={syncItems}
        keyExtractor={(x) => x.key}
        contentContainerStyle={{ paddingBottom: 90 }}
        renderItem={({ item }) => (
          <View style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottomWidth: 1,
            borderBottomColor: "#f0f0f0",
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: typeScale.body.fontSize, fontWeight: "700" }}>{item.label}</Text>
              {item.status === "DOWNLOADING" && (
                <Text style={{ fontSize: typeScale.captionSm.fontSize, color: "#666", marginTop: 2 }}>
                  Updating local database...
                </Text>
              )}
            </View>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {item.status === "DOWNLOADING" && (
                <Ionicons name="sync" size={12} color="#2563eb" />
              )}
              {item.status === "FAILED" && (
                <Ionicons name="alert-circle" size={12} color="#dc2626" />
              )}
              <Text style={{
                fontSize: typeScale.caption.fontSize,
                fontWeight: "900",
                color: getStatusColor(item.status),
              }}>
                {getStatusText(item.status)}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (isSyncingActive) return;
                showMessage({
                  title: "Full Sync",
                  message: `Force full sync for ${item.label}?`,
                  buttons: [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Sync",
                      onPress: async () => {
                        const result = await startItemSync(item.key, { full: true });
                        if (!result.success) {
                          showMessage({
                            title: "Sync Failed",
                            message: result.message || "Unable to complete full sync.",
                          });
                        }
                      },
                    },
                  ],
                });
              }}
              disabled={isSyncingActive}
              style={{
                marginLeft: 10,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isSyncingActive ? "#ddd" : "#e5e7eb",
                backgroundColor: isSyncingActive ? "#f5f5f5" : "#fff",
              }}
            >
              <Text style={{
                fontSize: typeScale.caption.fontSize,
                fontWeight: "800",
                color: isSyncingActive ? "#999" : "#111",
              }}>
                Full
              </Text>
            </Pressable>
          </View>
        )}
      />

      {/* Continue Button */}
      <View style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: 12,
      }}>
        <Pressable
          onPress={handleFullSync}
          disabled={isSyncingActive}
          style={{
            alignItems: "center",
            paddingVertical: 10,
            marginBottom: 8,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: isSyncingActive ? "#ddd" : "#e5e7eb",
            backgroundColor: isSyncingActive ? "#f5f5f5" : "#fff",
          }}
        >
          <Text style={{
            fontSize: typeScale.body.fontSize,
            fontWeight: "800",
            color: isSyncingActive ? "#999" : "#111",
          }}>
            Full Sync All Items
          </Text>
        </Pressable>
        <PrimaryButton
          title={isSyncingActive ? "Syncing..." : allDone ? "Continue" : "Skip & Continue"}
          onPress={handleContinue}
          disabled={isSyncingActive}
          backgroundColor={isSyncingActive ? "#ddd" : "#ffcc00"}
          borderColor={isSyncingActive ? "#ccc" : "#d9a300"}
          textColor={isSyncingActive ? "#666" : "#000"}
          textStyle={{ fontWeight: "900" }}
        />
        
        {syncItems.some(item => item.status === "FAILED") && (
          <Text style={{
            textAlign: "center",
            color: "#dc2626",
            fontSize: typeScale.caption.fontSize,
            marginTop: 8,
          }}>
            Some items failed to sync. You can retry or continue.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}
