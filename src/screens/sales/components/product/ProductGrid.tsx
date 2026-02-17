import React from 'react';
import { View, FlatList, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ProductItem from './ProductItem';
import { hexToRGBA } from '../../../../utils/colors';
import { typeScale } from "../../../../styles/typeScale";

interface ProductGridProps {
  products: any[];
  cart: Array<{ itemcd: string; qty: number }>;
  inventoryByItem?: Record<string, number>;
  searchQuery: string;
  isSearchActive: boolean;
  filteredProducts: any[];
  activeFilterCount: number;
  onSearchPress: () => void;
  onFilterPress: () => void;
  onAddToCart: (product: any) => void;
  onClearFilters: () => void;
  onEndReached?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  colors: any;
}

const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  cart,
  inventoryByItem = {},
  searchQuery,
  isSearchActive,
  filteredProducts,
  activeFilterCount,
  onSearchPress,
  onFilterPress,
  onAddToCart,
  onClearFilters,
  onEndReached,
  hasMore,
  loadingMore,
  colors: c,
}) => {
  const renderProductItem = ({ item }: { item: any }) => {
    const cartItem = cart.find(cartItem => cartItem.itemcd === item.sku);
    const inCart = !!cartItem;
    const cartQuantity = cartItem?.qty || 0;

    return (
      <ProductItem
        product={item}
        inCart={inCart}
        cartQuantity={cartQuantity}
        stockQty={Number(inventoryByItem[item.sku] || 0)}
        onPress={() => onAddToCart(item)}
        colors={c}
      />
    );
  };

  if (filteredProducts.length === 0) {
    return (
      <View style={[styles.emptyState, { backgroundColor: c.bg }]}>
        <Feather name="search" size={48} color={c.muted} />
        <Text style={[styles.emptyStateTitle, { color: c.text }]}>
          No products found
        </Text>
        <Text style={[styles.emptyStateText, { color: c.muted }]}>
          {searchQuery 
            ? `No results for "${searchQuery}"`
            : 'Try adjusting your filters'}
        </Text>
        {activeFilterCount > 0 && (
          <Pressable 
            onPress={onClearFilters}
            style={[styles.clearButton, { backgroundColor: c.accent }]}
          >
            <Text style={[styles.clearButtonText, { color: c.accentText }]}>
              Clear All Filters
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <FlatList
      data={filteredProducts}
      numColumns={2}
      contentContainerStyle={styles.container}
      columnWrapperStyle={styles.columnWrapper}
      keyExtractor={(item) => item.id}
      renderItem={renderProductItem}
      showsVerticalScrollIndicator={false}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (hasMore && !loadingMore) {
          onEndReached?.();
        }
      }}
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.loadingFooter}>
            <ActivityIndicator size="small" color={c.accent} />
            <Text style={[styles.loadingText, { color: c.muted }]}>Loading more...</Text>
          </View>
        ) : null
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
  },
  columnWrapper: {
    gap: 12,
    marginBottom: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '900',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: typeScale.body.fontSize,
    textAlign: 'center',
    marginBottom: 16,
  },
  clearButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  clearButtonText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
  },
  loadingFooter: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  loadingText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
  },
});

export default ProductGrid;
