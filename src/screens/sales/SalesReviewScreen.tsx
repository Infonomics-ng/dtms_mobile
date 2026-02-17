import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Dimensions,
  StatusBar,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";
import { Card } from "./components/shared/Card";
import { Button } from "./components/shared/Button";
import { ReceiptHeader } from "./components/receipt/ReceiptHeader";
import { ReceiptCustomerSection } from "./components/receipt/ReceiptCustomerSection";
import ItemsTable  from "./components/product/ItemsTable";
import TotalsSection  from "./components/TotalsSection";
import ReceiptFooter from "./components/receipt/ReceiptFooter";
import { formatDate, formatCurrency, formatCurrencyNoSymbol } from "./utils";
import { printReceipt, shareReceiptAsPDF } from "./utils/printReceipt";
import { hexToRGBA } from "../../utils/colors";
import { submitSale } from "@/services/salesApi";
import { showMessage } from "../../services/messageService";
import { updateHomeCacheOnSale } from "../../services/homeApi";
import { markReportsRefreshNeededAll } from "../../services/reportApi";
import { useAppSettings } from "../../context/SettingsProvider";
import { getLocalInventory, upsertInventoryItem } from "../../utils/sync/inventoryStorage";
import { SyncService, SYNC_ITEMS_CONFIG } from "../../services/syncService";

// Utils

const { width, height } = Dimensions.get("window");

// Components

interface SalesReviewScreenProps {
  navigation: any;
  route: {
    params: {
      header: {
        customerType: string;
        customercd: string;
        customername: string;
        salesType: string;
        salesDate: string;
        deliveryDate: string;
        storecd: string;
        storeName: string;
        locationcd?: string;
        locationname?: string;
        custref?: string;
        latitude?: string;
        longitude?: string;
        firsEnabled: boolean;
        deliveryphone?: string;
        deliveryaddress?: string;
        deliverto?: string;
        email?: string;
      };
      lines: Array<{
        id: string;
        itemcd: string;
        name: string;
        price: number;
        qty: number;
        isSerialize: boolean;
        isAirtime: boolean;
        serials: string[];
        serialRange?: { start: string; end: string };
      }>;
      totals: {
        subtotal: number;
        discount: number;
        tax: number;
        taxRate?: number;
        total: number;
      };
    };
  };
}

export default function SalesReviewScreen({ navigation, route }: SalesReviewScreenProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { header, lines, totals } = route.params;
  const { defaultStore } = useAppSettings();
  

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [lastTransNo, setLastTransNo] = useState<string | null>(null);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submissionComplete, setSubmissionComplete] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inventoryItem = SYNC_ITEMS_CONFIG.find((i) => i.key === "inventory");
  
  // Reference for capturing receipt (optional for image sharing)
  const receiptRef = useRef<View>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const promptSync = () =>
    new Promise<boolean>((resolve) => {
      showMessage({
        title: "Stock Check",
        message: "Stock is insufficient for this sale. Sync inventory now?",
        buttons: [
          { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
          { text: "Sync Now", onPress: () => resolve(true) },
        ],
      });
    });

  const getStockShortages = async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) {
      showMessage({ title: "No Shop", message: "Please select a shop and location before submitting." });
      return { ok: false, shortages: [] as any[] };
    }
    const invRows = await getLocalInventory(defaultStore.storecd, defaultStore.locationcd);
    const map = new Map(invRows.map((r) => [String(r.itemcd), Number(r.onhandqty || 0)]));
    const shortages = (lines || [])
      .filter((line) => Number(line.qty || 0) > (map.get(String(line.itemcd)) ?? 0))
      .map((line) => ({
        itemcd: line.itemcd,
        name: line.name,
        qty: Number(line.qty || 0),
        onhand: map.get(String(line.itemcd)) ?? 0,
      }));
    return { ok: shortages.length === 0, shortages };
  };

  const ensureSufficientStock = async () => {
    let check = await getStockShortages();
    if (check.ok) return true;
    const shouldSync = await promptSync();
    if (!shouldSync) return false;
    if (!inventoryItem) {
      showMessage({ title: "Sync Unavailable", message: "Inventory sync is not available." });
      return false;
    }
    try {
      await SyncService.syncItem(inventoryItem, { full: true });
    } catch (error) {
      showMessage({
        title: "Sync Failed",
        message: error instanceof Error ? error.message : "Unable to sync inventory.",
      });
      return false;
    }
    check = await getStockShortages();
    if (check.ok) return true;

    const preview = check.shortages
      .slice(0, 3)
      .map((s) => `${s.itemcd} (${s.onhand} < ${s.qty})`)
      .join(", ");
    const more = check.shortages.length > 3 ? ` +${check.shortages.length - 3} more` : "";
    showMessage({
      title: "Insufficient Stock",
      message: `Please review inventory for: ${preview}${more}`,
    });
    return false;
  };

  const handleSubmitSale = async () => {
    if (isSubmitting) return;
    const canProceed = await ensureSufficientStock();
    if (!canProceed) return;
    setIsSubmitting(true);
    
    try {
      // TODO: Replace with actual API call
      console.log("Submitting sale:", JSON.stringify({ header, lines, totals }));
      
      // Simulate API call
   //   await new Promise(resolve => setTimeout(resolve, 1500));
         // Prepare sale data
    const saleData = {
      header: {
        ...header,
        // Ensure dates are strings
        salesDate: header.salesDate || new Date().toISOString().split('T')[0],
        deliveryDate: header.deliveryDate || new Date().toISOString().split('T')[0],
      },
      lines: lines.map(item => ({
        ...item,
        // Ensure serials is always an array
        serials: item.serials || [],
      })),
      totals,
    };

  console.log(`\n\n\n\n Submitting sale to backend...`, JSON.stringify(saleData), `\n\n\n\n `);
    // Make the API call
    const result = await submitSale(saleData);
    const transno = result?.data?.transno || null;
    if (transno) {
      const transnoText = String(transno);
      setLastTransNo(transnoText);
      setSuccessToast(`Transaction confirmed \u2022 #${transnoText}`);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        setSuccessToast(null);
      }, 2500);
        if (defaultStore?.storecd && defaultStore?.locationcd) {
          const forDate = header.salesDate || new Date().toISOString().slice(0, 10);
          await updateHomeCacheOnSale({
            shopcd: defaultStore.storecd,
            locationcd: defaultStore.locationcd,
            customername: header.customername || "Customer",
            customercd: header.customercd || "COD",
            total: totals.total,
            transdate: new Date().toISOString(),
            forDate,
          });
          await markReportsRefreshNeededAll();

          // Deplete local inventory based on sold quantities
          const invRows = await getLocalInventory(defaultStore.storecd, defaultStore.locationcd);
          const invMap = new Map(invRows.map((r) => [String(r.itemcd), r]));
          for (const line of lines || []) {
            const key = String(line.itemcd);
            const current = invMap.get(key);
            const currentQty = Number(current?.onhandqty || 0);
            const soldQty = Number(line.qty || 0);
            const nextQty = Math.max(0, currentQty - soldQty);
            await upsertInventoryItem({
              shopcd: defaultStore.storecd,
              locationcd: defaultStore.locationcd,
              itemcd: key,
              itemname: current?.itemname || line.name || "",
              onhandqty: nextQty,
              isserialize: current?.isserialize ?? (line.isSerialize ? 1 : 0),
              isairtime: current?.isairtime ?? (line.isAirtime ? 1 : 0),
            });
          }
        }
    }
    setSubmissionComplete(true);

      // Success: stay on receipt preview so user can print or continue.
} catch (error) {
  let errorMessage = "Please check your connection and try again.";
  
  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }
  
  console.log(errorMessage);
  setErrorMessage(errorMessage);
  setErrorOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = async () => {
    setIsPrinting(true);
    
    try {
      const receiptData = {
        header: {
          companyName: header.storeName || "Shop",
          storeName: header.storeName,
          storeCode: header.storecd,
          transno: lastTransNo || undefined,
          customerName: header.customername,
          customerCode: header.customercd,
          customerType: header.customerType,
          salesDate: header.salesDate,
          deliveryphone: header.deliveryphone,
          deliveryaddress: header.deliveryaddress,
          email: header.email,
        },
        items: lines.map(item => ({
          name: item.name,
          code: item.itemcd,
          price: item.price,
          qty: item.qty,
          serials: item.serials,
          serialRange: item.serialRange,
        })),
        totals: {
          subtotal: totals.subtotal,
          total: totals.total,
        },
      };

      const success = await printReceipt(receiptData);
      
      if (!success) {
        showMessage({ title: "Print Error", message: "Could not print receipt. Please try again." });
      }
    } catch (error) {
      console.error("Print error:", error);
      showMessage({ title: "Print Error", message: "An error occurred while printing." });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleShareReceipt = async () => {
    try {
      const receiptData = {
        header: {
          companyName: header.storeName || "Shop",
          storeName: header.storeName,
          storeCode: header.storecd,
          transno: lastTransNo || undefined,
          customerName: header.customername,
          customerCode: header.customercd,
          customerType: header.customerType,
          salesDate: header.salesDate,
          deliveryphone: header.deliveryphone,
          deliveryaddress: header.deliveryaddress,
          email: header.email,
        },
        items: lines.map(item => ({
          name: item.name,
          code: item.itemcd,
          price: item.price,
          qty: item.qty,
          serials: item.serials,
          serialRange: item.serialRange,
        })),
        totals: {
          subtotal: totals.subtotal,
          total: totals.total,
        },
      };

      const pdfUri = await shareReceiptAsPDF(receiptData);
      
      if (pdfUri) {
        showMessage({
          title: "Receipt Saved",
          message: "Receipt has been saved as PDF. You can find it in your files.",
          buttons: [{ text: "OK" }],
        });
      } else {
        showMessage({ title: "Error", message: "Could not save receipt as PDF." });
      }
    } catch (error) {
      console.error("Share error:", error);
      showMessage({ title: "Error", message: "An error occurred while saving the receipt." });
    }
  };

  const handlePrintAndSubmit = async () => {
    // Print first, then submit
    await handlePrintReceipt();
    await handleSubmitSale();
  };

  const handleRepeatSale = () => {
    const repeatLines = (lines || [])
      .filter((line) => !line.isSerialize)
      .map((line, idx) => ({
        ...line,
        id: `${line.itemcd}-${Date.now()}-${idx}`,
        serials: [],
        serialRange: undefined,
        isSerialize: false,
      }));
    (navigation as any).reset({
      index: 0,
      routes: [
        {
          name: "SalesScreen",
          params: {
            repeatSale: {
              key: String(Date.now()),
              lines: repeatLines,
            },
          },
        },
      ],
    });
  };

  const handleBackToNewSale = () => {
    // If submission isn't complete, go back to edit mode.
    if (!submissionComplete) {
      navigation.goBack();
      return;
    }
    // Reset the SalesFlow stack so Review is not in the back stack.
    (navigation as any).reset({
      index: 0,
      routes: [{ name: "SalesScreen" }],
    });
  };

  const Divider = () => (
    <View style={[styles.divider, { backgroundColor: c.border }]} />
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={c.surface} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <Pressable onPress={handleBackToNewSale} style={styles.backButton}>
          <Feather name="chevron-left" size={24} color={c.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: c.text }]}>Review Order</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Single Receipt Card */}
        <Card style={styles.receiptCard} colors={c} >
          <ReceiptHeader
            companyName={header.storeName || "Shop"}
            storeName={header.storeName}
            storeCode={header.storecd}
            transno={lastTransNo || undefined}
            salesDate={formatDate(header.salesDate)}
            colors={c}
          />
          
          <Divider />

          <ReceiptCustomerSection
            customerType={header.customerType}
            customerCode={header.customercd}
            customerName={header.customername}
            deliveryphone={header.deliveryphone}
            deliveryaddress={header.deliveryaddress}
            email={header.email}
            colors={c}
          />

          <Divider />

          <ItemsTable items={lines} colors={c} showCurrencySymbol={false} />

          <Divider />

            <TotalsSection 
              subtotal={totals.subtotal} 
              discount={totals.discount}
              tax={totals.tax}
              taxRate={totals.taxRate}
              total={totals.total} 
              colors={c} 
              showCurrencySymbol={true}
            />

          <ReceiptFooter colors={c} />
        </Card>

        {/* Print Options (only after success / transno issued) */}
        {lastTransNo ? (
          <View style={[styles.printOptions, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.printTitle, { color: c.text }]}>Receipt Options</Text>
            <View style={styles.printButtons}>
              <Pressable
                onPress={handlePrintReceipt}
                disabled={isPrinting}
                style={({ pressed }) => [
                  styles.printButton,
                  {
                    backgroundColor: pressed ? hexToRGBA(c.info, 0.1) : hexToRGBA(c.info, 0.15),
                    borderColor: c.info,
                    opacity: isPrinting ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="printer" size={18} color={c.info} />
                <Text style={[styles.printButtonText, { color: c.info }]}>
                  {isPrinting ? "Printing..." : "Print Receipt"}
                </Text>
              </Pressable>
              
              <Pressable
                onPress={handleShareReceipt}
                style={({ pressed }) => [
                  styles.printButton,
                  {
                    backgroundColor: pressed ? hexToRGBA(c.success, 0.1) : hexToRGBA(c.success, 0.15),
                    borderColor: c.success,
                  },
                ]}
              >
                <Feather name="download" size={18} color={c.success} />
                <Text style={[styles.printButtonText, { color: c.success }]}>
                  Save as PDF
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Spacer for footer */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Footer with Total and Action Buttons */}
      <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.border }]}>
        <View style={styles.footerLeft}>
          <Text style={[styles.footerTotalLabel, { color: c.muted }]}>Total Amount</Text>
          <Text style={[styles.footerTotal, { color: c.accentTextStrong }]}>
            {formatCurrencyNoSymbol(totals.total)}
          </Text>
        </View>
        
        <View style={styles.footerActions}> 
          {!submissionComplete ? (
            <Button
              title={isSubmitting ? "Processing..." : "Submit Sale"}
              onPress={handleSubmitSale}
              disabled={isSubmitting}
              loading={isSubmitting}
              icon="check-circle"
              variant="primary"
              style={styles.submitButton}
              colors={c}
            />
          ) : (
            <>
              <Button
                title="Copy"
                onPress={handleRepeatSale}
                icon="repeat"
                variant="secondary"
                style={styles.submitButton}
                colors={c}
              />
              <Button
                title="Sale"
                onPress={() =>
                  navigation.reset({
                    index: 0,
                    routes: [{ name: "SalesScreen" }],
                  })
                }
                icon="plus-circle"
                variant="primary"
                style={styles.submitButton}
                colors={c}
              />
            </>
          )}
        </View>
      </View>

      <Modal
        visible={errorOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setErrorOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          onPress={() => setErrorOpen(false)}
          style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}
        >
          <Pressable style={[styles.modalBox, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>
              Submission Failed
            </Text>
            <Text style={[styles.modalMessage, { color: c.muted }]}>
              {errorMessage || "Please check your connection and try again."}
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => {
                  setErrorOpen(false);
                }}
                style={[styles.modalPrimary, { backgroundColor: c.accent }]}
              >
                <Text style={[styles.modalPrimaryText, { color: c.accentText }]}>
                  OK
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {successToast ? (
        <View pointerEvents="none" style={styles.toastContainer}>
          <View style={[styles.toast, { backgroundColor: c.success }]}>
            <Feather name="check-circle" size={16} color="#FFFFFF" />
            <Text style={[styles.toastText, { color: "#FFFFFF" }]}>
              {successToast}
            </Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: typeScale.title.fontSize,
    fontWeight: "900",
  },
  receiptCard: {
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  printOptions: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  printTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "900",
    marginBottom: 12,
  },
  printButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  printButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  printButtonText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    backgroundColor: hexToRGBA("#FFFFFF", 0.95),
  },
  footerLeft: {
    flex: 1,
  },
  footerTotalLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
    marginBottom: 2,
  },
  footerTotal: {
    fontSize: typeScale.headline.fontSize,
    fontWeight: "900",
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  secondaryButton: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
  },
  submitButton: {
    minWidth: 140,
  },
  modalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalBox: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: typeScale.title.fontSize,
    fontWeight: "900",
    marginBottom: 6,
  },
  modalMessage: {
    fontSize: typeScale.body.fontSize,
    marginBottom: 16,
  },
  modalActions: {
    gap: 10,
  },
  modalPrimary: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalPrimaryText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
  },
  modalSecondary: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  modalSecondaryText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
  },
  toastContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 92,
    alignItems: "center",
  },
  toast: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  toastText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
  },
});
