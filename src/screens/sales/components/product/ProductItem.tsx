import React from 'react';
import { View, Text, Pressable, Dimensions } from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import { formatCurrency } from '../../utils';
import { typeScale } from "../../../../styles/typeScale";

const { width } = Dimensions.get('window');

interface ProductItemProps {
  product: {
    id: string;
    name: string;
    price: number;
    sku: string;
    isSerialize: boolean;
    isAirtime: boolean;
    base_price?: number;
    base_price_incltax?: number;
  };
  inCart: boolean;
  cartQuantity: number;
  stockQty?: number;
  onPress: () => void;
  colors: any;
}

const ProductItem: React.FC<ProductItemProps> = ({
  product,
  inCart,
  cartQuantity,
  stockQty,
  onPress,
  colors: c,
}) => {
  const basePrice =
    typeof product.base_price === "number"
      ? product.base_price
      : product.base_price
      ? parseFloat(String(product.base_price))
      : undefined;
  const basePriceInclTax =
    typeof product.base_price_incltax === "number"
      ? product.base_price_incltax
      : product.base_price_incltax
      ? parseFloat(String(product.base_price_incltax))
      : undefined;
  const vatAmount =
    basePrice !== undefined && basePriceInclTax !== undefined
      ? Math.max(0, basePriceInclTax - basePrice)
      : null;
  const vatRate =
    vatAmount !== null && basePrice && basePrice > 0
      ? (vatAmount / basePrice) * 100
      : null;
  const vatRateLabel = vatRate !== null ? vatRate.toFixed(2) : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: c.surface,
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: inCart ? c.accent : c.border,
        minHeight: 140,
        maxWidth: (width - 48) / 2,
        opacity: pressed ? 0.9 : 1, 
      })}
    >
      <View style={{ flex: 1 }}>
        {/* Stock Code Container */}
        <View style={{ 
          backgroundColor: hexToRGBA(inCart ? c.accent : c.info, 0.1),
          width: '100%',
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 4,
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 8,
          borderWidth: 1,
          borderColor: hexToRGBA(inCart ? c.accent : c.info, 0.2),
        }}>
          <Text style={{ 
            color: inCart ? c.accent : c.info, 
            fontSize: typeScale.captionSm.fontSize,
            fontWeight: '900',
          }} numberOfLines={1}>
            {product.sku}
          </Text>
        </View>
        
        {/* Product Name */}
        <Text style={{ 
          color: c.text, 
          fontWeight: '700', 
          fontSize: typeScale.body.fontSize,
          marginBottom: 4,
        }} numberOfLines={2}>
          {product.name}
        </Text>
        
        {/* Serialization Badge */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          marginBottom: 8,
          alignSelf: 'flex-start',
        }}>
          <View style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: product.isSerialize ? c.success : c.warning,
            marginRight: 4,
          }} />
          <Text style={{ 
            color: product.isSerialize ? c.success : c.warning, 
            fontSize: typeScale.tiny.fontSize, 
            fontWeight: '600',
          }}>
            {product.isSerialize ? (product.isAirtime ? 'Airtime' : 'Serialized') : 'Non-serialized'}
          </Text>
        </View>

        {typeof stockQty === "number" && (
          <View
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 10,
              backgroundColor: hexToRGBA(stockQty > 0 ? c.success : c.muted, 0.12),
              marginBottom: 8,
            }}
          >
            <Text
              style={{
                color: stockQty > 0 ? c.success : c.muted,
                fontSize: typeScale.tiny.fontSize,
                fontWeight: "700",
              }}
            >
              Stock: {stockQty}
            </Text>
          </View>
        )}
        
        {/* Price Display */}
        <Text style={{ 
          color: c.accentTextStrong, 
          fontWeight: '900', 
          fontSize: typeScale.titleSm.fontSize,
          marginBottom: 8,
        }}>
          {formatCurrency(product.price)}
        </Text>

        {/* VAT Display (derived) */}
        {vatAmount !== null && vatAmount > 0 && (
          <Text style={{
            color: c.muted,
            fontWeight: "600",
            fontSize: typeScale.captionSm.fontSize,
            marginBottom: 8,
          }}>
            VAT: {formatCurrency(vatAmount)}
            {vatRateLabel ? ` (${vatRateLabel}%)` : ""}
          </Text>
        )}
        
        {/* Add to Cart Button */}
        <View style={{
          backgroundColor: inCart ? hexToRGBA(c.accent, 0.1) : hexToRGBA(c.accent, 0.2),
          borderRadius: 6,
          paddingVertical: 8,
          alignItems: 'center',
        }}>
          <Text style={{ 
            color: inCart ? c.accent : c.accentText,
            fontWeight: '900',
            fontSize: typeScale.bodySm.fontSize,
          }}>
            {inCart ? `In Cart (${cartQuantity})` : 'Add to Cart'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

export default ProductItem;
