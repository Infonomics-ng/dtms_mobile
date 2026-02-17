import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import { ModalShell } from '../../../../components/modals/ModalShell';
import { modalType } from '../../../../components/modals/modalTokens';

interface FilterModalProps {
  visible: boolean;

  activeFilters: {
    serialized: string;
    priceRange: string;
    inStockOnly: boolean;
  };
  onClose: () => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  onSerializedChange: (value: string) => void;
  onPriceRangeChange: (value: string) => void;
  onInStockOnlyChange: (value: boolean) => void;
  colors: any;
}

const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  activeFilters,
  onClose,
  onApplyFilters,
  onClearAllFilters,
  onSerializedChange,
  onPriceRangeChange,
  onInStockOnlyChange,
  colors: c,
}) => {
  const footer = (
    <View style={[styles.modalFooter, { borderTopColor: c.border }]}>
      <Pressable
        onPress={onClearAllFilters}
        style={[styles.modalButton, styles.secondaryButton, { borderColor: c.border }]}
      >
        <Text style={[styles.modalButtonText, { color: c.text }]}>Clear All</Text>
      </Pressable>
      <Pressable
        onPress={onApplyFilters}
        style={[styles.modalButton, { backgroundColor: c.accent }]}
      >
        <Text style={[styles.modalButtonText, { color: c.accentText }]}>Apply Filters</Text>
      </Pressable>
    </View>
  );

  return (
    <ModalShell
      visible={visible}
      onClose={onClose}
      title="Filter Products"
      animationType="slide"
      variant="sheet"
      maxHeight="80%"
      backgroundColor={c.surface}
      borderColor={c.border}
      closeIconColor={c.text}
      overlayColor="rgba(0, 0, 0, 0.5)"
      footer={footer}
    >
      {/* Modal Body */}
      <ScrollView style={styles.modalBody}>
            {/* Serialization Filter */}
            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: c.text }]}>Product Type</Text>
              <View style={styles.filterOptions}>
                {[
                  { value: 'all', label: 'All Types' },
                  { value: 'serialized', label: 'Serialized' },
                  { value: 'non-serialized', label: 'Non-serialized' },
                  { value: 'airtime', label: 'Airtime' },
                ].map(option => (
                  <Pressable
                    key={option.value}
                    onPress={() => onSerializedChange(option.value)}
                    style={[
                      styles.filterOption,
                      { 
                        backgroundColor: activeFilters.serialized === option.value 
                          ? hexToRGBA(c.accent, 0.15) 
                          : c.surface2,
                        borderColor: activeFilters.serialized === option.value 
                          ? c.accent 
                          : c.border,
                      }
                    ]}
                  >
                    <Text style={[
                      styles.filterOptionText,
                      { 
                        color: activeFilters.serialized === option.value 
                          ? c.accent 
                          : c.text 
                      }
                    ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Price Range Filter */}
            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: c.text }]}>Price Range</Text>
              <View style={styles.filterOptions}>
                {[
                  { value: 'all', label: 'All Prices' },
                  { value: 'under-1000', label: 'Under ₦1,000' },
                  { value: '1000-5000', label: '₦1,000 - ₦5,000' },
                  { value: '5000-10000', label: '₦5,000 - ₦10,000' },
                  { value: 'over-10000', label: 'Over ₦10,000' },
                ].map(option => (
                  <Pressable
                    key={option.value}
                    onPress={() => onPriceRangeChange(option.value)}
                    style={[
                      styles.filterOption,
                      { 
                        backgroundColor: activeFilters.priceRange === option.value 
                          ? hexToRGBA(c.accent, 0.15) 
                          : c.surface2,
                        borderColor: activeFilters.priceRange === option.value 
                          ? c.accent 
                          : c.border,
                      }
                    ]}
                  >
                    <Text style={[
                      styles.filterOptionText,
                      { 
                        color: activeFilters.priceRange === option.value 
                          ? c.accent 
                          : c.text 
                      }
                    ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Stock Filter */}
            <View style={[styles.filterSection, { borderBottomWidth: 0 }]}>
              <View style={styles.toggleFilterRow}>
                <Text style={[styles.filterLabel, { color: c.text }]}>In Stock Only</Text>
                <Pressable
                  onPress={() => onInStockOnlyChange(!activeFilters.inStockOnly)}
                  style={[
                    styles.toggleSwitch,
                    { 
                      backgroundColor: activeFilters.inStockOnly 
                        ? c.accent 
                        : c.surface2,
                      borderColor: activeFilters.inStockOnly 
                        ? c.accent 
                        : c.border,
                    }
                  ]}
                >
                  <View style={[
                    styles.toggleKnob,
                    { 
                      transform: [{ translateX: activeFilters.inStockOnly ? 20 : 0 }],
                      backgroundColor: activeFilters.inStockOnly 
                        ? c.accentText 
                        : c.muted,
                    }
                  ]} />
                </Pressable>
              </View>
            </View>
      </ScrollView>
    </ModalShell>
  );
};

const styles = StyleSheet.create({
  modalBody: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  filterSection: {
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: hexToRGBA('#000000', 0.1),
    paddingBottom: 20,
  },
  filterLabel: {
    ...modalType.section,
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterOptionText: {
    ...modalType.caption,
    fontWeight: '600',
  },
  toggleFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  modalButtonText: {
    ...modalType.button,
  },
});

export default FilterModal;
