import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Dimensions,
  Text,
  Pressable,
  StyleSheet,
  BackHandler,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useFocusEffect, useRoute } from "@react-navigation/native";
import { useAppTheme } from "../../context/ThemeProvider";
import { useAppSettings } from "../../context/SettingsProvider";
import { CustomerType } from "../../types/sales";
import SelectionModal from "../../components/modals/SelectionModal";
import { SafeAreaView } from "react-native-safe-area-context";
import ExitConfirmationModal from "./components/ExitConfirmationModal";
import { typeScale } from "../../styles/typeScale";
import SalesHeader from "./components/SalesHeader";
import SalesItems from "./components/SalesItems";
import SerialCaptureModal  from "./components/SerialCaptureModal";
import DatePickerModal from "../../components/DatePickerModal";
import { useCart } from "./hooks/useCart";
import { getLocalProductsPaged, getProductBySku } from "../../utils/sync/productStorage";
import { getLocalCustomersPaged, replaceCustomers } from "../../utils/sync/customerStorage";
import { getLocalInventory } from "../../utils/sync/inventoryStorage";
import CustomerSelectModal from "./components/CustomerSelectModal";
import { listShopCustomers } from "../../services/customerApi";
import {
  STORES, 
  validateRequiredFields,
  validateCODDetails,
  validateCart,
  calculateSubtotal,
  calculateDiscountTotal,
  calculateTaxTotal,
  calculateTotal,
} from "./utils";
import { showMessage } from "../../services/messageService";

// Hooks

// Components

// Utils

const { width } = Dimensions.get("window");

const SalesScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { firsEnabled, defaultStore, setDefaultStore, autoShowMiniCart } = useAppSettings();

  // State
  const [customerType, setCustomerType] = useState<CustomerType>("REGISTERED");
  const [customer, setCustomer] = useState({ customercd: "", customername: "" });
  const [salesDate, setSalesDate] = useState(new Date());
  const [store, setStore] = useState(
    defaultStore
      ? { label: defaultStore.storeName, value: defaultStore.storecd }
      : { label: "", value: "" }
  );

  // COD fields
  const [cod, setCod] = useState({
    deliveryPhone: "",
    deliveryAddress: "",
    deliverTo: "Cash Customer",
    email: "",
  });

  // Cart state
  const cartHook = useCart();
  const {
    cart,
    showMiniCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    toggleMiniCart,
    clearCart,
    setCart,
  } = cartHook;

  // Products from local storage (paged)
  const [products, setProducts] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(0);
  const [productHasMore, setProductHasMore] = useState(true);
  const [productLoadingMore, setProductLoadingMore] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerBooted, setCustomerBooted] = useState(false);
  const lastCustomerShopRef = useRef<string | null>(null);
  const [inventoryRows, setInventoryRows] = useState<any[]>([]);
  const inventoryByItem = useMemo(
    () =>
      inventoryRows.reduce<Record<string, number>>((acc, row) => {
        if (row?.itemcd) acc[row.itemcd] = Number(row.onhandqty || 0);
        return acc;
      }, {}),
    [inventoryRows]
  );

  // Serial capture state
  const [serialCaptureModalVisible, setSerialCaptureModalVisible] = useState(false);
  const [currentSerialProduct, setCurrentSerialProduct] = useState<any>(null);
  const [editingCartItem, setEditingCartItem] = useState<string | null>(null);

  // Modal states
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const handledPrefillSkuRef = useRef<string | null>(null);
  const handledPrefillCustomerRef = useRef<string | null>(null);
  const handledRepeatRef = useRef<string | null>(null);

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Handle Android back button
useFocusEffect(
  useCallback(() => {
    const onBackPress = () => {
      if (cart.length > 0) {
        setShowExitModal(true);
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => {
      backHandler.remove(); // Changed from removeEventListener
    };
  }, [cart.length])
);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        const localProducts = await getLocalProductsPaged(60, 0, productSearch);
        if (isActive) {
          setProducts(localProducts);
          setProductPage(1);
          setProductHasMore(localProducts.length === 60);
        }
      })();
      return () => {
        isActive = false;
      };
    }, [productSearch])
  );

  const loadMoreProducts = useCallback(async () => {
    if (productLoadingMore || !productHasMore) return;
    setProductLoadingMore(true);
    try {
      const localProducts = await getLocalProductsPaged(60, productPage * 60, productSearch);
      setProducts((prev) => [...prev, ...localProducts]);
      setProductPage((p) => p + 1);
      setProductHasMore(localProducts.length === 60);
    } finally {
      setProductLoadingMore(false);
    }
  }, [productLoadingMore, productHasMore, productPage, productSearch]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        const shopcd = defaultStore?.storecd || "";
        const locationcd = defaultStore?.locationcd || "";
        if (!shopcd || !locationcd) return;
        const localInventory = await getLocalInventory(shopcd, locationcd);
        if (isActive) setInventoryRows(localInventory);
      })();
      return () => {
        isActive = false;
      };
    }, [defaultStore?.storecd, defaultStore?.locationcd])
  );

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        const localCustomers = await getLocalCustomersPaged(100, 0);
        if (isActive) setCustomers(localCustomers);
      })();
      return () => {
        isActive = false;
      };
    }, [])
  );

  const shopcdForCustomers = store.value || defaultStore?.storecd || "";

  useEffect(() => {
    let isActive = true;
    (async () => {
      if (!shopcdForCustomers) return;
      if (lastCustomerShopRef.current !== shopcdForCustomers) {
        lastCustomerShopRef.current = shopcdForCustomers;
        setCustomerBooted(false);
      }
      if (customerBooted) return;
      try {
          const serverCustomers = await listShopCustomers(shopcdForCustomers);
          if (Array.isArray(serverCustomers)) {
            await replaceCustomers(serverCustomers as any[], { shopcd: shopcdForCustomers });
            const localCustomers = await getLocalCustomersPaged(100, 0);
            if (isActive) setCustomers(localCustomers);
          }
      } finally {
        if (isActive) setCustomerBooted(true);
      }
    })();
    return () => {
      isActive = false;
    };
  }, [shopcdForCustomers, customerBooted]);

  // Handlers
  const handleStoreSelect = async (selected: any) => {
    const newStore = { label: selected.label, value: selected.value };
    setStore(newStore);
    await setDefaultStore({ storecd: selected.value, storeName: selected.label });
    setErrors((prev) => ({ ...prev, store: "" }));
    setShowStoreModal(false);
  };

  const handleCustomerSelect = (selected: any) => {
    setCustomer({ customercd: selected.value, customername: selected.label });
    setErrors((prev) => ({ ...prev, customer: "" }));
    setShowCustomerModal(false);
  };

  const handleCustomerTypeChange = (type: CustomerType) => {
    setCustomerType(type);
    if (type === "COD") {
      setCustomer({ customercd: "COD", customername: "Cash on Delivery" });
      setCod({
        deliveryPhone: "",
        deliveryAddress: "",
        deliverTo: "Cash Customer",
        email: "",
      });
    } else {
      setCustomer({ customercd: "", customername: "" });
      setErrors((prev) => ({ ...prev, customer: "" }));
    }
  };

  

  const handleCodChange = (field: keyof typeof cod, value: string) => {
    setCod((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Enhanced Add to Cart with serial capture
  const handleAddToCart = (product: any) => {
    if (product.isSerialize) {
      const existingItem = cart.find((item) => item.itemcd === product.sku);
      if (existingItem && (existingItem.serials?.length || existingItem.serialRange)) {
        handleEditSerials(existingItem);
        return;
      }
      // For serialized items without captured serials, open serial capture modal
      setCurrentSerialProduct(product);
      setEditingCartItem(null);
      setSerialCaptureModalVisible(true);
    } else {
      // Non-serialized items go directly to cart
      addToCart(product, [], null);
      if (autoShowMiniCart) {
        cartHook.setShowMiniCart(true);
      }
    }
  };

  
// Remove the custom setCart function entirely and update handleSerialCaptureComplete:
const handleSerialCaptureComplete = (
  serials: string[], 
  range?: { start: string; end: string } | null
) => {
  if (currentSerialProduct) {
    if (editingCartItem) {
      // Instead of setCart, update the item through the hook
      // You'll need to add an updateCartItem method to your useCart hook
      // For now, remove and re-add with updated serials
      removeFromCart(editingCartItem);
      addToCart(currentSerialProduct, serials, range || null);
    } else {
      addToCart(currentSerialProduct, serials, range || null);
    }
  }
  
  // Reset state
  setSerialCaptureModalVisible(false);
  setCurrentSerialProduct(null);
  setEditingCartItem(null);
  
  // Show mini-cart if we added something
  if (autoShowMiniCart && (serials.length > 0 || range)) {
    cartHook.setShowMiniCart(true);
  }
};

  // Handle editing serials for an existing item
  const handleEditSerials = (item: any) => {
    const product = products.find(p => p.sku === item.itemcd);
    if (product) {
      setCurrentSerialProduct(product);
      setEditingCartItem(item.id);
      setSerialCaptureModalVisible(true);
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Check required fields
    const requiredErrors = validateRequiredFields(store.value, customerType, customer.customercd);
    Object.assign(newErrors, requiredErrors);

    // Check COD details if applicable
    if (customerType === "COD") {
      const codErrors = validateCODDetails(
        cod.deliveryPhone,
        cod.deliveryAddress,
        firsEnabled,
        cod.email
      );
      Object.assign(newErrors, codErrors);
    }

    // Check cart
    const cartErrors = validateCart(cart);
    if (cartErrors.length > 0) {
      newErrors.serials = cartErrors.join('. ');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleReviewOrder = () => {
    const ok = validateForm();
    if (!ok) {
      const first = Object.values(errors)[0] || "Please complete required fields.";
      showMessage({ title: "Complete Required Fields", message: first });
      return;
    }

    const custref = `SALE-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const subtotal = calculateSubtotal(cart);
    const discount = calculateDiscountTotal(cart);
    const tax = calculateTaxTotal(cart);
    const total = calculateTotal(cart);
    const taxRate = subtotal > 0 ? Math.round((tax / subtotal) * 10000) / 100 : 0;

    const header = {
      customerType,
      customercd: customerType === "COD" ? "COD" : customer.customercd,
      customername: customerType === "COD" ? "Cash on Delivery" : customer.customername,
      salesType: "Retail Sales",
      salesDate: salesDate.toISOString().split("T")[0],
      deliveryDate: salesDate.toISOString().split("T")[0],
      storecd: store.value,
      storeName: store.label,
      locationcd: defaultStore?.locationcd || "",
      locationname: defaultStore?.locationName || "",
      custref,
      latitude: "",
      longitude: "",
      firsEnabled,
      ...(customerType === "COD" && {
        deliveryphone: cod.deliveryPhone,
        deliveryaddress: cod.deliveryAddress,
        deliverto: cod.deliverTo,
        email: cod.email || undefined,
      }),
    };

      (navigation as any).navigate("SalesReviewScreen", {
        header,
        lines: cart,
        totals: { subtotal, discount, tax, taxRate, total },
      });
  };

  useEffect(() => {
    const repeat = route?.params?.repeatSale;
    if (!repeat?.key || handledRepeatRef.current === repeat.key) return;
    handledRepeatRef.current = repeat.key;
    const repeatLines = Array.isArray(repeat.lines) ? repeat.lines : [];
    const cleanedLines = repeatLines
      .filter((line: any) => !line.isSerialize)
      .map((line: any, idx: number) => ({
        ...line,
        id: `${line.itemcd}-${Date.now()}-${idx}`,
        serials: [],
        serialRange: undefined,
        isSerialize: false,
      }));
    setCart(cleanedLines);
    setCustomerType("REGISTERED");
    setCustomer({ customercd: "", customername: "" });
    setCod({
      deliveryPhone: "",
      deliveryAddress: "",
      deliverTo: "Cash Customer",
      email: "",
    });
    setErrors({});
  }, [route?.params?.repeatSale, setCart]);

  useEffect(() => {
    const prefillSku = route?.params?.prefillSku;
    if (!prefillSku || handledPrefillSkuRef.current === prefillSku) return;
    handledPrefillSkuRef.current = prefillSku;
    (async () => {
      const product = await getProductBySku(prefillSku);
      if (!product) {
        showMessage("Product not found in catalog");
        return;
      }
      handleAddToCart(product);
    })();
  }, [route?.params?.prefillSku, handleAddToCart]);

  useEffect(() => {
    const prefillCustomer = route?.params?.prefillCustomer;
    if (!prefillCustomer?.customercd) return;
    if (handledPrefillCustomerRef.current === prefillCustomer.customercd) return;
    handledPrefillCustomerRef.current = prefillCustomer.customercd;
    const isCod = prefillCustomer.customercd === "COD";
    setCustomerType(isCod ? "COD" : "REGISTERED");
    setCustomer({
      customercd: prefillCustomer.customercd,
      customername: prefillCustomer.customername || "",
    });
    if (isCod) {
      setCod((prev) => ({ ...prev, deliverTo: prefillCustomer.customername || "Cash Customer" }));
    }
    setErrors((prev) => ({ ...prev, customer: "" }));
  }, [route?.params?.prefillCustomer]);

  // Exit flow handlers
  const handleCloseSale = () => {
    if (cart.length > 0) {
      setShowExitModal(true);
    } else {
      exitToHome();
    }
  };

  const exitToHome = () => {
    clearCart();
    (navigation as any).navigate("MainTabs", {
      screen: "Home",
      params: { refreshHome: true },
    });
  };

  const cancelExit = () => {
    setShowExitModal(false);
  };

  const getStoreDisplayName = () => {
    if (!store.value) return "Select Store";
    const name = store.label;
    if (name.length > 20) return name.substring(0, 17) + "...";
    return name;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Clean Sales Flow Header */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: c.border,
          backgroundColor: c.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Pressable onPress={handleCloseSale} style={{ padding: 4, marginRight: 8 }}>
            <Feather name="x" size={24} color={c.text} />
          </Pressable>
          
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontWeight: '900', fontSize: typeScale.title.fontSize }}>
              New Sale
            </Text>
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize, marginTop: 2 }}>
              {cart.length} items • {store.value ? store.label : 'No store selected'}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* Date Picker */}
          <Pressable 
            onPress={() => setShowDatePicker(true)}
            style={{ 
              flexDirection: 'row', 
              alignItems: 'center',
              marginRight: 16,
              padding: 6,
              borderRadius: 6,
              backgroundColor: c.surface2,
            }}
          >
            <Feather name="calendar" size={14} color={c.text} style={{ marginRight: 4 }} />
            <Text style={{ color: c.text, fontSize: typeScale.caption.fontSize, fontWeight: '600' }}>
              {salesDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </Text>
          </Pressable>

          {/* Store Selection */}
          <Pressable
            onPress={() => setShowStoreModal(true)}
            style={({ pressed }) => [
              styles.storeButton,
              {
                borderColor: errors.store ? c.danger : store.value ? c.accent : c.border,
                backgroundColor: pressed ? c.surface2 : c.surface,
                flexShrink: 1,
              },
            ]}
          >
            <Feather
              name="shopping-bag"
              size={14}
              color={errors.store ? c.danger : store.value ? c.accent : c.muted}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.storeText,
                {
                  color: errors.store ? c.danger : store.value ? c.accent : c.muted,
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {getStoreDisplayName()}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Main Content - Split Layout */}
      <View
        style={{
          flex: 1,
          flexDirection: width > 768 ? "row" : "column",
          alignItems: "flex-start",
        }}
      >
        {/* Left Panel - Customer & Details */}
        <View
          style={{
            flex: 1,
            maxWidth: width > 768 ? 380 : "100%",
            alignSelf: "stretch",
            borderRightWidth: width > 768 ? 1 : 0,
            borderRightColor: c.border,
            backgroundColor: c.bg,
          }}
        >
          <SalesHeader
            customerType={customerType}
            customer={customer}
            store={store}
            cod={cod}
            firsEnabled={firsEnabled}
            errors={errors}
            cart={cart}
            onCustomerTypeChange={handleCustomerTypeChange}
            onCustomerPress={() => setShowCustomerModal(true)}
            onCodChange={handleCodChange}
            colors={c}
          />
        </View>

        {/* Right Panel - Products */}
        <View
          style={{
            flex: 2,
            backgroundColor: c.bg,
            alignSelf: "stretch",
          }}
        >
          <SalesItems
            cart={cart}
            store={store}
            showMiniCart={showMiniCart}
            products={products}
            inventoryByItem={inventoryByItem}
            searchValue={productSearch}
            onSearchChange={setProductSearch}
            onEndReached={loadMoreProducts}
            hasMore={productHasMore}
            loadingMore={productLoadingMore}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={(id, delta) => updateQuantity(id, delta, handleEditSerials)}
            onRemoveFromCart={removeFromCart}
            onToggleMiniCart={toggleMiniCart}
            onReviewOrder={handleReviewOrder}
            onEditSerials={handleEditSerials}
            colors={c}
          />
        </View>
      </View>

      {/* Modals */}
      <SelectionModal
        visible={showStoreModal}
        title="Select Store"
        items={STORES}
        selectedValue={store.value}
        onSelect={handleStoreSelect}
        onClose={() => setShowStoreModal(false)}
        searchable={true}
      />

      <CustomerSelectModal
        visible={showCustomerModal}
        shopcd={store.value || defaultStore?.storecd || ""}
        customerType={customerType}
        localCustomers={customers}
        onClose={() => setShowCustomerModal(false)}
        onSelect={handleCustomerSelect}
        onRefreshLocal={setCustomers}
      />

      {/* Serial Capture Modal */}
        <SerialCaptureModal
          visible={serialCaptureModalVisible}
          onClose={() => {
            setSerialCaptureModalVisible(false);
            setCurrentSerialProduct(null);
            setEditingCartItem(null);
          }}
          onSubmit={handleSerialCaptureComplete}
          product={currentSerialProduct || { id: '', name: '', sku: '', isSerialize: false }}
          existingSerials={
            editingCartItem 
              ? cart.find(item => item.id === editingCartItem)?.serials || []
              : []
          }
          existingRange={
            editingCartItem
              ? cart.find(item => item.id === editingCartItem)?.serialRange || null
              : null
          }
          maxQuantity={editingCartItem ? cart.find(item => item.id === editingCartItem)?.qty || 1 : undefined}
          colors={c}
        />

      {/* Exit Confirmation Modal */}
      <ExitConfirmationModal
        visible={showExitModal}
        onCancel={cancelExit}
        onConfirm={exitToHome}
        cart={cart}
        colors={c}
      />

      <DatePickerModal
        visible={showDatePicker}
        date={salesDate}
        maxDate={new Date()}
        onConfirm={(selectedDate) => {
          setShowDatePicker(false);
          setSalesDate(selectedDate);
        }}
        onCancel={() => setShowDatePicker(false)}
        colors={c}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  storeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "solid",
    flexShrink: 1,
    minWidth: 100,
    maxWidth: 150,
  },
  storeText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "700",
    flexShrink: 1,
  },
});

export default SalesScreen;
