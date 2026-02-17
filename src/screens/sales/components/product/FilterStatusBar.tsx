import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { hexToRGBA } from '../../../../utils/colors';
import { typeScale } from "../../../../styles/typeScale";

interface FilterStatusBarProps {
  searchQuery: string;

  activeFilters: {
    serialized: string;
    priceRange: string;
    inStockOnly: boolean;
  };
  activeFilterCount: number;
  onClearSearch: () => void;
  onClearSerialFilter: () => void;
  onClearPriceFilter: () => void;
  onClearStockFilter: () => void;
  onClearAllFilters: () => void;
  colors: any;
}

const FilterStatusBar: React.FC<FilterStatusBarProps> = ({
  searchQuery,
  activeFilters,
  activeFilterCount,
  onClearSearch,
  onClearSerialFilter,
  onClearPriceFilter,
  onClearStockFilter,
  onClearAllFilters,
  colors: c,
}) => {
  if (activeFilterCount === 0 && !searchQuery) {
    return null;
  }

  return (
    <View style={[styles.filterStatusBar, { backgroundColor: c.surface2 }]}>
      <Text style={[styles.filterStatusText, { color: c.muted }]}>
        {searchQuery ? `Search: "${searchQuery}"` : 'Active filters:'}
      </Text>
      <View style={styles.activeFiltersContainer}>
        {searchQuery && (
          <View style={[styles.filterChip, { backgroundColor: hexToRGBA(c.accent, 0.1) }]}>
            <Text style={[styles.filterChipText, { color: c.accentTextStrong }]}>
              Search: {searchQuery}
            </Text>
            <Pressable onPress={onClearSearch}>
              <Feather name="x" size={12} color={c.accent} />
            </Pressable>
          </View>
        )}
        {activeFilters.serialized !== 'all' && (
          <View style={[styles.filterChip, { backgroundColor: hexToRGBA(c.info, 0.1) }]}>
            <Text style={[styles.filterChipText, { color: c.info }]}>
              Type: {activeFilters.serialized}
            </Text>
            <Pressable onPress={onClearSerialFilter}>
              <Feather name="x" size={12} color={c.info} />
            </Pressable>
          </View>
        )}
        {activeFilters.priceRange !== 'all' && (
          <View style={[styles.filterChip, { backgroundColor: hexToRGBA(c.success, 0.1) }]}>
            <Text style={[styles.filterChipText, { color: c.success }]}>
              Price: {activeFilters.priceRange}
            </Text>
            <Pressable onPress={onClearPriceFilter}>
              <Feather name="x" size={12} color={c.success} />
            </Pressable>
          </View>
        )}
        {activeFilters.inStockOnly && (
          <View style={[styles.filterChip, { backgroundColor: hexToRGBA(c.warning, 0.1) }]}>
            <Text style={[styles.filterChipText, { color: c.warning }]}>
              In Stock Only
            </Text>
            <Pressable onPress={onClearStockFilter}>
              <Feather name="x" size={12} color={c.warning} />
            </Pressable>
          </View>
        )}
        <Pressable 
          onPress={onClearAllFilters}
          style={{ marginLeft: 8 }}
        >
          <Text style={{ color: c.danger, fontSize: typeScale.caption.fontSize, fontWeight: '600' }}>
            Clear All
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  filterStatusBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: hexToRGBA('#000000', 0.1),
  },
  filterStatusText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
  },
  activeFiltersContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  filterChipText: {
    fontSize: typeScale.tiny.fontSize,
    fontWeight: '600',
  },
});

export default FilterStatusBar;
