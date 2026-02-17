import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Dimensions,
  TextInput,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CartLine } from '../../../types/sales';
import ProductGrid from './product/ProductGrid';
import FilterStatusBar from './product/FilterStatusBar';
import FilterModal from './product/FilterModal';
import {MiniCart} from './MiniCart';
import { typeScale } from "../../../styles/typeScale";
import { calculateTotal } from '../utils';

const { width } = Dimensions.get('window');

interface SalesItemsProps {
  cart: CartLine[];
  store: { label: string; value: string };
  showMiniCart: boolean;
  products: any[];
  inventoryByItem?: Record<string, number>;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onEndReached?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onAddToCart: (product: any) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveFromCart: (id: string) => void;
  onToggleMiniCart: () => void;
  onReviewOrder: () => void;
  onEditSerials?: (item: CartLine) => void;
  colors: any;
}

const SalesItems: React.FC<SalesItemsProps> = ({
  cart,
  store,
  showMiniCart,
  products,
  inventoryByItem = {},
  searchValue,
  onSearchChange,
  onEndReached,
  hasMore,
  loadingMore,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  onToggleMiniCart,
  onReviewOrder,
  onEditSerials,
  colors: c,
}) => {
  // State for search and filter
  const [searchQuery, setSearchQuery] = useState(searchValue ?? '');
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    serialized: 'all',
    priceRange: 'all',
    inStockOnly: true,
  });

  // Filter products based on search and filters
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      // Search filter
      const matchesSearch = !searchQuery || 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (!matchesSearch) return false;

      // Serialization filter
      if (activeFilters.serialized !== 'all') {
        if (activeFilters.serialized === 'serialized' && !product.isSerialize) return false;
        if (activeFilters.serialized === 'non-serialized' && product.isSerialize) return false;
        if (activeFilters.serialized === 'airtime' && (!product.isAirtime || !product.isSerialize)) return false;
      }

      // Price range filter
      if (activeFilters.priceRange !== 'all') {
        switch (activeFilters.priceRange) {
          case 'under-1000':
            if (product.price >= 1000) return false;
            break;
          case '1000-5000':
            if (product.price < 1000 || product.price > 5000) return false;
            break;
          case '5000-10000':
            if (product.price < 5000 || product.price > 10000) return false;
            break;
          case 'over-10000':
            if (product.price <= 10000) return false;
            break;
        }
      }

      // In stock filter
      if (activeFilters.inStockOnly) {
        const qty = Number(inventoryByItem[product.sku] || 0);
        if (qty <= 0) return false;
      }

      return true;
    });
  }, [products, searchQuery, activeFilters, inventoryByItem]);

  useEffect(() => {
    if (searchValue !== undefined && searchValue !== searchQuery) {
      setSearchQuery(searchValue);
    }
  }, [searchValue, searchQuery]);

  // Calculate totals (use base_price/discount/vat when available)
  const total = calculateTotal(cart);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeFilters.serialized !== 'all') count++;
    if (activeFilters.priceRange !== 'all') count++;
    if (activeFilters.inStockOnly) count++;
    if (searchQuery.trim()) count++;
    return count;
  }, [activeFilters, searchQuery]);

  // Clear all filters
  const clearAllFilters = () => {
    setActiveFilters({
      serialized: 'all',
      priceRange: 'all',
      inStockOnly: false,
    });
    setSearchQuery('');
    setIsSearchActive(false);
  };

  // Handler functions
  const handleClearSearch = () => {
    setSearchQuery('');
    onSearchChange?.('');
  };
  const handleClearSerialFilter = () => setActiveFilters(prev => ({ ...prev, serialized: 'all' }));
  const handleClearPriceFilter = () => setActiveFilters(prev => ({ ...prev, priceRange: 'all' }));
  const handleClearStockFilter = () => setActiveFilters(prev => ({ ...prev, inStockOnly: false }));

  // Filter change handlers
  const handleSerializedChange = (value: string) => 
    setActiveFilters(prev => ({ ...prev, serialized: value }));
  
  const handlePriceRangeChange = (value: string) => 
    setActiveFilters(prev => ({ ...prev, priceRange: value }));
  
  const handleInStockOnlyChange = (value: boolean) => 
    setActiveFilters(prev => ({ ...prev, inStockOnly: value }));

  // Apply filters and close modal
  const handleApplyFilters = () => setFilterModalVisible(false);

  return (
    <View style={{ flex: 1 }}>
      {/* Products Header */}
      <View style={{ 
        paddingHorizontal: 16, 
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: c.surface,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {isSearchActive ? (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => setIsSearchActive(false)}>
              <Feather name="chevron-left" size={20} color={c.muted} />
            </Pressable>
            <TextInput
              value={searchQuery}
              onChangeText={(value) => {
                setSearchQuery(value);
                onSearchChange?.(value);
              }}
              placeholder="Search products..."
              placeholderTextColor={c.muted}
              autoFocus
              style={{
                flex: 1,
                color: c.text,
                fontSize: typeScale.body.fontSize,
                paddingVertical: 6,
              }}
            />
            {searchQuery ? (
              <Pressable onPress={handleClearSearch}>
                <Feather name="x" size={18} color={c.muted} />
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            <Text style={{ color: c.text, fontWeight: '900', fontSize: typeScale.titleSm.fontSize }}>
              Products ({filteredProducts.length})
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pressable 
                onPress={() => setIsSearchActive(true)}
                style={{ 
                  padding: 4,
                  position: 'relative',
                }}
              >
                <Feather name="search" size={18} color={c.muted} />
                {searchQuery ? (
                  <View style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: c.accent,
                  }} />
                ) : null}
              </Pressable>
              <Pressable 
                onPress={() => setFilterModalVisible(true)}
                style={{ 
                  padding: 4,
                  position: 'relative',
                }}
              >
                <Feather name="filter" size={18} color={activeFilterCount > 0 ? c.accent : c.muted} />
                {activeFilterCount > 0 ? (
                  <View style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    backgroundColor: c.accent,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                    <Text style={{ 
                      color: c.accentText, 
                      fontSize: typeScale.nano.fontSize, 
                      fontWeight: '900',
                    }}>
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </>
        )}
      </View>

      {/* Filter Status Bar */}
      <FilterStatusBar
        searchQuery={searchQuery}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        onClearSearch={handleClearSearch}
        onClearSerialFilter={handleClearSerialFilter}
        onClearPriceFilter={handleClearPriceFilter}
        onClearStockFilter={handleClearStockFilter}
        onClearAllFilters={clearAllFilters}
        colors={c}
      />

      {/* Products Grid */}
      <ProductGrid
        products={products}
        cart={cart}
        inventoryByItem={inventoryByItem}
        searchQuery={searchQuery}
        isSearchActive={isSearchActive}
        filteredProducts={filteredProducts}
        activeFilterCount={activeFilterCount}
        onSearchPress={() => setIsSearchActive(true)}
        onFilterPress={() => setFilterModalVisible(true)}
        onAddToCart={onAddToCart}
        onClearFilters={clearAllFilters}
        onEndReached={onEndReached}
        hasMore={hasMore}
        loadingMore={loadingMore}
        colors={c}
      />

      {/* Fixed Footer */}
      <View style={{ 
        borderTopWidth: 1,
        borderTopColor: c.border,
        backgroundColor: c.surface,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <View>
          <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize, fontWeight: '600' }}>
            {cart.length} items - {store.value ? store.label : 'No store'}
          </Text>
          <Text style={{ color: c.text, fontWeight: '900', fontSize: typeScale.title.fontSize }}>
            NGN {total.toLocaleString()}
          </Text>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {/* Cart Toggle Button */}
          <Pressable
            onPress={onToggleMiniCart}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              backgroundColor: c.surface2,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: c.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Feather name="shopping-cart" size={16} color={c.text} />
            <Text style={{ color: c.text, fontWeight: '700', fontSize: typeScale.bodySm.fontSize }}>
              {cart.length}
            </Text>
          </Pressable>
          
          {/* Review Order Button */}
          <Pressable
            onPress={onReviewOrder}
            disabled={cart.length === 0 || !store.value}
            style={{
              paddingHorizontal: 24,
              paddingVertical: 12,
              backgroundColor: cart.length > 0 && store.value ? c.accent : c.surface2,
              borderRadius: 10,
              opacity: (cart.length === 0 || !store.value) ? 0.5 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text style={{ 
              color: cart.length > 0 && store.value ? c.accentText : c.muted, 
              fontWeight: '900', 
              fontSize: typeScale.bodyLg.fontSize,
            }}>
              Review Order
            </Text>
            <Feather name="arrow-right" size={16} color={cart.length > 0 && store.value ? c.accentText : c.muted} />
          </Pressable>
        </View>
      </View>

      {/* Filter Modal */}
      <FilterModal
        visible={filterModalVisible}
        activeFilters={activeFilters}
        onClose={() => setFilterModalVisible(false)}
        onApplyFilters={handleApplyFilters}
        onClearAllFilters={clearAllFilters}
        onSerializedChange={handleSerializedChange}
        onPriceRangeChange={handlePriceRangeChange}
        onInStockOnlyChange={handleInStockOnlyChange}
        colors={c}
      />

      {/* Mini Cart Drawer */}
      <MiniCart
        cart={cart}
        isVisible={showMiniCart}
        onClose={onToggleMiniCart}
        onUpdateQuantity={onUpdateQuantity}
        onRemoveFromCart={onRemoveFromCart}
        onEditSerials={onEditSerials}
        colors={c}
      />
    </View>
  );
};

export default SalesItems;
