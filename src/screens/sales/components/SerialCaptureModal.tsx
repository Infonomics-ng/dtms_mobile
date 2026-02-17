// src/screens/sales/components/SerialCaptureModal.tsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Dimensions,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { CameraView, Camera } from "expo-camera";
import { hexToRGBA } from "../../../utils/colors";
import { typeScale } from "../../../styles/typeScale";
import { ModalShell } from "../../../components/modals/ModalShell";
import { showMessage } from "../../../services/messageService";

const { height } = Dimensions.get("window");

type Range = { start: string; end: string };
type Mode = "SINGLE" | "RANGE" | "LIST";

interface SerialCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (serials: string[], range?: Range | null) => void;
  product: {
    id: string;
    name: string;
    sku: string;
    isSerialize: boolean;
    isAirtime?: boolean;
  };
  existingSerials?: string[];
  existingRange?: Range | null;
  maxQuantity?: number;
  colors: any;
}

export default function SerialCaptureModal({
  visible,
  onClose,
  onSubmit,
  product,
  existingSerials = [],
  existingRange = null,
  maxQuantity = 1000,
  colors: c,
}: SerialCaptureModalProps) {
  const [mode, setMode] = useState<Mode>("SINGLE");
  const [serials, setSerials] = useState<string[]>(existingSerials);
  const [range, setRange] = useState<Range | null>(null);
  const [singleSerial, setSingleSerial] = useState("");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [listInput, setListInput] = useState("");
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [autoAddAfterScan, setAutoAddAfterScan] = useState(true);

  const [scanOpen, setScanOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const scanLockRef = useRef(false);

  const singleRef = useRef<TextInput>(null);
  const listRef = useRef<TextInput>(null);
  const rangeStartRef = useRef<TextInput>(null);
  const rangeEndRef = useRef<TextInput>(null);

  const normalize = (s: string) => (s || "").trim();
  const serialCount = serials.length;
  const remaining = Math.max(0, maxQuantity - serialCount);
  const canAddMore = (n: number) => serialCount + n <= maxQuantity;
  const showCaptured = range || serialCount > 0;
  const modeContentStyle =
    mode === "LIST" ? styles.modeContentList : mode === "RANGE" ? styles.modeContentRange : styles.modeContentSingle;
  const capturedSectionStyle = mode === "LIST" ? styles.capturedSectionList : styles.capturedSectionDefault;

  // Reset each time modal opens
  useEffect(() => {
    if (!visible) return;

    setMode(existingRange ? "RANGE" : "SINGLE");
    setSerials(existingSerials);
    setRange(existingRange ? { start: existingRange.start, end: existingRange.end } : null);
    setSingleSerial("");
    setRangeStart(existingRange?.start ?? "");
    setRangeEnd(existingRange?.end ?? "");
    setListInput("");
    setScanOpen(false);
    setHasPermission(null);

    setTimeout(() => singleRef.current?.focus(), 250);
  }, [visible, existingSerials, existingRange]);

  // Request camera permission only when opening scanner
  useEffect(() => {
    if (!visible) return;
    if (!scanOpen) return;

    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, [visible, scanOpen]);

  const addOneSerial = (raw: string) => {
    const s = normalize(raw);
    if (!s) return { ok: false, msg: "Please enter a serial number." };
    if (!allowDuplicates && serials.includes(s)) {
      return { ok: false, msg: `Serial ${s} already exists.` };
    }
    if (!canAddMore(1)) {
      return { ok: false, msg: `Maximum ${maxQuantity} serials allowed.` };
    }
    setSerials((prev) => [...prev, s]);
    return { ok: true, msg: "" };
  };

  const handleAddSingle = () => {
    const res = addOneSerial(singleSerial);
    if (!res.ok) return showMessage({ title: "Cannot Add Serial", message: res.msg });
    setSingleSerial("");
    singleRef.current?.focus();
  };

  const handleAddList = () => {
    const items = listInput
      .split(/[\n,;\t]+/)
      .map((x) => normalize(x))
      .filter(Boolean);
    if (items.length === 0) {
      showMessage({ title: "Invalid Input", message: "Please enter at least one serial number." });
      return;
    }
    const filtered = allowDuplicates ? items : items.filter((x) => !serials.includes(x));
    if (filtered.length === 0) {
      showMessage({ title: "No New Serials", message: "All entered serials are duplicates." });
      return;
    }
    if (!canAddMore(filtered.length)) {
      showMessage({ title: "Quantity Exceeded", message: `Maximum ${maxQuantity} serials allowed.` });
      return;
    }
    setSerials((prev) => [...prev, ...filtered]);
    setListInput("");
    listRef.current?.focus();
  };

  const handleSetRange = () => {
    const start = normalize(rangeStart);
    const end = normalize(rangeEnd);
    if (!start || !end) {
      showMessage({ title: "Invalid Range", message: "Please enter both start and end serials." });
      return;
    }
    const getLastNumber = (value: string) => {
      const match = String(value ?? "").match(/(\d+)(?!.*\d)/);
      return match ? parseInt(match[1], 10) : Number.NaN;
    };
    const startNum = getLastNumber(start);
    const endNum = getLastNumber(end);
    if (Number.isNaN(startNum) || Number.isNaN(endNum)) {
      showMessage({ title: "Invalid Range", message: "Range must end with a numeric value (e.g., ABC100)." });
      return;
    }
    if (endNum < startNum) {
      showMessage({ title: "Invalid Range", message: "End serial must be greater than or equal to start serial." });
      return;
    }
    if (start === end) {
      showMessage({ title: "Invalid Range", message: "Start and end serials cannot be the same." });
      return;
    }
    setRange({ start, end });
    setRangeStart("");
    setRangeEnd("");
  };

  const removeSerialAt = (index: number) => {
    setSerials((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    showMessage({
      title: "Clear All",
      message: "Remove all captured serials/range?",
      buttons: [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: () => {
            setSerials([]);
            setRange(null);
          },
        },
      ],
    });
  };

  const handleDone = () => {
    if (range) {
      onSubmit([], range);
      return;
    }
    if (serials.length === 0) {
      showMessage({ title: "No Serials", message: "Please capture at least one serial." });
      return;
    }
    onSubmit(serials, null);
  };

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setTimeout(() => (scanLockRef.current = false), 700);

    const scanned = normalize(String(data ?? ""));
    if (!scanned) return;

    setSingleSerial(scanned);

    if (autoAddAfterScan) {
      const res = addOneSerial(scanned);
      if (!res.ok) showMessage({ title: "Scan Result", message: res.msg });
      else setSingleSerial("");
    }
  };

  const SegBtn = ({ m, label }: { m: Mode; label: string }) => {
    const active = mode === m;
    return (
      <Pressable
        onPress={() => {
          setMode(m);
          setScanOpen(false);
          setSingleSerial("");
          setRangeStart("");
          setRangeEnd("");
          setListInput("");
          setTimeout(() => {
            if (m === "SINGLE") singleRef.current?.focus();
            if (m === "RANGE") rangeStartRef.current?.focus();
            if (m === "LIST") listRef.current?.focus();
          }, 180);
        }}
        style={[
          styles.segBtn,
          {
            backgroundColor: active ? c.surface3 : c.surface2,
            borderColor: active ? c.accent : c.border,
          },
        ]}
      >
        <Text
          style={{
            color: active ? c.accent : c.muted,
            fontWeight: active ? "900" : "700",
            fontSize: typeScale.caption.fontSize,
          }}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  const footer = (
    <View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize }}>
          {range ? "Range set" : `${remaining} remaining`}
        </Text>
        <Text style={{ color: range || serialCount > 0 ? c.success : c.muted, fontWeight: "900" }}>
          {range ? "1 range" : `${serialCount} serial(s)`}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Pressable onPress={onClose} style={[styles.footerBtn, { backgroundColor: c.surface2 }]}>
          <Text style={{ color: c.text, fontWeight: "900" }}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleDone}
          disabled={!range && serialCount === 0}
          style={[
            styles.footerBtn,
            {
              backgroundColor: range || serialCount > 0 ? c.accent : c.surface2,
              opacity: range || serialCount > 0 ? 1 : 0.55,
            },
          ]}
        >
          <Text style={{ color: range || serialCount > 0 ? c.accentText : c.muted, fontWeight: "900" }}>
            Done
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <ModalShell
      visible={visible}
      onClose={onClose}
      title={product?.isAirtime ? "Airtime Vouchers" : "Capture Serial Numbers"}
      subtitle={`${product?.name ?? ""} - ${product?.sku ?? ""}`}
      animationType="fade"
      variant="center"
      closeOnBackdrop={false}
      backgroundColor={c.surface}
      borderColor={c.border}
      headerBackgroundColor={c.surface3} 
      closeIconColor={c.text}
      titleStyle={{ color : "#fff" }}     
      subtitleStyle={{ color: c.muted }}
      overlayColor="rgba(0,0,0,0.7)"
      panelStyle={{ height: height * 0.85 }}
      bodyStyle={{ flex: 1, paddingHorizontal: 0, paddingVertical: 0 }}
      headerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }}
      footer={footer}
      footerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 }}
    >
      <View style={styles.contentContainer}>
        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <View style={[styles.segRow, { backgroundColor: c.surface2, borderColor: c.border }]}>
            <SegBtn m="SINGLE" label="Single" />
            <SegBtn m="RANGE" label="Range" />
            <SegBtn m="LIST" label="List" />
          </View>
        </View>

        {/* Mode Content Area */}
        <View style={[styles.modeContent, modeContentStyle]}>
          {mode === "SINGLE" && (
            <View style={styles.modeSection}>
              <Text style={[styles.label, { color: c.muted }]}>Enter serial number</Text>
              <View style={styles.singleRow}>
                <TextInput
                  ref={singleRef}
                  value={singleSerial}
                  onChangeText={setSingleSerial}
                  placeholder="Enter serial"
                  placeholderTextColor={c.muted + "AA"}
                  style={[styles.textInput, { backgroundColor: c.surface2, borderColor: c.border, color: c.text }]}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleAddSingle}
                />
                <Pressable
                  onPress={() => setScanOpen((p) => !p)}
                  style={[
                    styles.iconBtn,
                    {
                      backgroundColor: scanOpen ? hexToRGBA(c.accent, 0.18) : c.surface2,
                      borderColor: scanOpen ? c.accent : c.border,
                    },
                  ]}
                >
                  <Feather name="camera" size={18} color={scanOpen ? c.accent : c.muted} />
                </Pressable>
                <Pressable
                  onPress={handleAddSingle}
                  disabled={!singleSerial.trim()}
                  style={[
                    styles.iconBtn,
                    {
                      backgroundColor: singleSerial.trim() ? c.accent : c.surface2,
                      borderColor: singleSerial.trim() ? c.accent : c.border,
                      opacity: singleSerial.trim() ? 1 : 0.6,
                    },
                  ]}
                >
                  <Feather name="plus" size={18} color={singleSerial.trim() ? c.accentText : c.muted} />
                </Pressable>
              </View>

              {/* Scanner Panel */}
              {scanOpen && (
                <View style={styles.scanPanel}>
                  <View style={styles.scanHeader}>
                    <Text style={{ color: c.text, fontWeight: "900" }}>Scan</Text>
                    <Pressable
                      onPress={() => setAutoAddAfterScan((p) => !p)}
                      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                    >
                      <View style={[styles.checkbox, { borderColor: autoAddAfterScan ? c.accent : c.border }]}>
                        {autoAddAfterScan && <Feather name="check" size={12} color={c.accent} />}
                      </View>
                      <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize }}>Auto-add</Text>
                    </Pressable>
                  </View>

                  {hasPermission === null ? (
                    <Pressable
                      onPress={async () => {
                        const { status } = await Camera.requestCameraPermissionsAsync();
                        setHasPermission(status === "granted");
                      }}
                      style={[styles.primary, { backgroundColor: c.surface2, borderColor: c.border }]}
                    >
                      <Text style={{ color: c.text, fontWeight: "900" }}>Enable Camera</Text>
                    </Pressable>
                  ) : hasPermission === false ? (
                    <View style={[styles.infoBox, { backgroundColor: c.surface2, borderColor: c.border }]}>
                      <Feather name="camera-off" size={18} color={c.muted} />
                      <Text style={{ color: c.muted, marginLeft: 10, flex: 1 }}>
                        Camera permission denied. Enable camera permission in settings.
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.scanBox, { borderColor: c.border }]}>
                      <CameraView
                        style={{ flex: 1 }}
                        onBarcodeScanned={onBarcodeScanned}
                        barcodeScannerSettings={{
                          barcodeTypes: ["qr", "code128", "code39", "ean13", "ean8", "upc_a", "upc_e", "pdf417"],
                        }}
                      />
                      <View style={styles.scanOverlay}>
                        <View style={styles.scanFrame} />
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {mode === "RANGE" && (
            <View style={styles.modeSection}>
              <Text style={[styles.label, { color: c.muted }]}>Enter start and end serials (saved as a range)</Text>
              <View style={styles.rangeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rangeLabel, { color: c.muted }]}>Start</Text>
                  <TextInput
                    ref={rangeStartRef}
                    value={rangeStart}
                    onChangeText={setRangeStart}
                    placeholder="Start serial"
                    placeholderTextColor={c.muted + "AA"}
                    style={[styles.textInput, { backgroundColor: c.surface2, borderColor: c.border, color: c.text }]}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                </View>
                <View style={{ paddingTop: 20 }}>
                  <Feather name="minus" size={16} color={c.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rangeLabel, { color: c.muted }]}>End</Text>
                  <TextInput
                    ref={rangeEndRef}
                    value={rangeEnd}
                    onChangeText={setRangeEnd}
                    placeholder="End serial"
                    placeholderTextColor={c.muted + "AA"}
                    style={[styles.textInput, { backgroundColor: c.surface2, borderColor: c.border, color: c.text }]}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                </View>
              </View>
              <Pressable
                onPress={handleSetRange}
                disabled={!rangeStart.trim() || !rangeEnd.trim()}
                style={[
                  styles.primary,
                  styles.rangePrimary, 
                  {
                    backgroundColor: rangeStart.trim() && rangeEnd.trim() ? c.accent : c.surface2,
                    borderColor: rangeStart.trim() && rangeEnd.trim() ? c.accent : c.border,
                    opacity: rangeStart.trim() && rangeEnd.trim() ? 1 : 0.6,
                  },
                ]}
              >
                <Text style={{ color: rangeStart.trim() && rangeEnd.trim() ? c.accentText : c.muted, fontWeight: "900" }}>
                  Set Range
                </Text>
              </Pressable>
              {range && (
                <View style={[styles.rangePill, { backgroundColor: c.surface2, borderColor: c.border }]}>
                  <Text style={{ color: c.text, fontWeight: "900" }}>
                    {range.start} <Text style={{ color: c.muted }}>-</Text> {range.end}
                  </Text>
                  <Pressable onPress={() => setRange(null)} style={{ padding: 6 }}>
                    <Feather name="x" size={16} color={c.danger} />
                  </Pressable>
                </View>
              )}
            </View>
          )}

          {mode === "LIST" && (
            <View style={styles.modeSection}>
              <Text style={[styles.label, { color: c.muted }]}>
                Paste multiple serials (comma / newline / tab separated)
              </Text>
              <TextInput
                ref={listRef}
                value={listInput}
                onChangeText={setListInput}
                placeholder="SER001\nSER002\nSER003"
                placeholderTextColor={c.muted + "AA"}
                multiline
                style={[styles.listInput, { backgroundColor: c.surface2, borderColor: c.border, color: c.text }]}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <Pressable
                onPress={handleAddList}
                disabled={!listInput.trim()}
                style={[
                  styles.primary,
                  {
                    backgroundColor: listInput.trim() ? c.accent : c.surface2,
                    borderColor: listInput.trim() ? c.accent : c.border,
                    opacity: listInput.trim() ? 1 : 0.6,
                  },
                ]}
              >
                <Text style={{ color: listInput.trim() ? c.accentText : c.muted, fontWeight: "900" }}>Add List</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Captured Section */}
        {showCaptured ? (
          <View style={[styles.capturedSection, capturedSectionStyle]}>
            <View style={styles.capturedHeader}>
              <Text style={{ color: c.text, fontWeight: "900" }}>
                Captured {range ? "Range" : `Serials (${serialCount})`}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <Pressable
                  onPress={() => setAllowDuplicates((p) => !p)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <View style={[styles.checkbox, { borderColor: allowDuplicates ? c.accent : c.border }]}>
                    {allowDuplicates && <Feather name="check" size={12} color={c.accent} />}
                  </View>
                  <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize }}>Allow dup</Text>
                </Pressable>
                <Pressable onPress={clearAll}>
                  <Text style={{ color: c.danger, fontWeight: "900", fontSize: typeScale.caption.fontSize }}>Clear</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.capturedContent}>
              {range ? (
                <View style={[styles.rangeCard, { backgroundColor: c.surface2, borderColor: c.border }]}>
                  <Text style={{ color: c.text, fontWeight: "900" }}>
                    {range.start} <Text style={{ color: c.muted }}>-</Text> {range.end}
                  </Text>
                  <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize, marginTop: 4 }}>
                    Saved as a range (not expanded)
                  </Text>
                </View>
              ) : (
                <ScrollView style={styles.serialsScrollView} nestedScrollEnabled>
                  <View style={[styles.serialsList, { backgroundColor: c.surface2 }]}>
                    {serials.map((s, idx) => (
                      <View key={`${s}-${idx}`} style={[styles.serialChip, { backgroundColor: hexToRGBA(c.info, 0.12) }]}>
                        <Text style={{ color: c.info, fontWeight: "900", flex: 1 }}>{s}</Text>
                        <Pressable onPress={() => removeSerialAt(idx)} style={{ padding: 4 }}>
                          <Feather name="x" size={14} color={c.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        ) : null}
      </View>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  tabsContainer: {
    paddingTop: 14,
    paddingBottom: 10,
  },
  segRow: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
  },

  // Mode content
 modeContent: {
    flexGrow: 0,
    flexShrink: 0,
  },
  modeContentSingle: {},
  modeContentRange: {},
  modeContentList: {},
  modeSection: {
    marginBottom: 0,
  },

  // Scanner
  scanPanel: {
    marginTop: 12,
  },
  scanHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  scanBox: {
    height: 240,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  scanOverlay: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    width: "78%",
    height: "55%",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
    backgroundColor: "transparent",
  },

  // Captured section

    // ✅ Let captured section consume the remaining space
capturedSection: {
  flex: 2.6,          // was 1.5
  marginBottom: 8,
  marginTop: 0,
},
  capturedSectionDefault: {
  flex: 2.4,           
  marginTop: 14 
}, 
  capturedSectionList: { 
      flex: 2.0,
    marginTop: 10 },
  
  capturedContent: {
    flex: 1,
  },
   
  capturedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
   
  serialsScrollView: {
    flex: 1,
      maxHeight: undefined,
  },

  // Common styles
  label: { fontSize: typeScale.bodySm.fontSize, marginBottom: 8, fontWeight: "700" },
  singleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  textInput: {
    flex: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    fontSize: typeScale.bodyLg.fontSize,
    minHeight: 48,
  },
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rangeRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  rangeLabel: { fontSize: typeScale.caption.fontSize, marginBottom: 4, fontWeight: "700" },
  primary: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  rangePrimary: { marginTop: 18 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  rangePill: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rangeCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  listInput: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    fontSize: typeScale.bodySm.fontSize,
    minHeight: 110,
    textAlignVertical: "top",
  },
  serialsList: { borderRadius: 12, padding: 8 },
  serialChip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginBottom: 4,
  },
  emptyBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    justifyContent: "center",
    height: 120,
  },
  infoBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  footerBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
});
