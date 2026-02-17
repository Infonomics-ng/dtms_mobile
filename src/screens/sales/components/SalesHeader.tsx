// src/screens/sales/components/SalesHeader.tsx
import React from "react";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { hexToRGBA } from "../../../utils/colors";
import { CustomerType, CartLine } from "../../../types/sales";
import { typeScale } from "../../../styles/typeScale";

type CodFields = {
  deliveryPhone: string;
  deliveryAddress: string;
  deliverTo: string;
  email: string;
};

interface SalesHeaderProps {
  customerType: CustomerType;
  customer: { customercd: string; customername: string };
  store: { label: string; value: string };
  cod: CodFields;
  firsEnabled: boolean;
  errors: Record<string, string>;
  cart: CartLine[];
  onCustomerTypeChange: (type: CustomerType) => void;
  onCustomerPress: () => void;
  onCodChange: (field: keyof CodFields, value: string) => void;
  colors: any;
}

export default function SalesHeader({
  customerType,
  customer,
  store,
  cod,
  firsEnabled,
  errors,
  cart,
  onCustomerTypeChange,
  onCustomerPress,
  onCodChange,
  colors: c,
}: SalesHeaderProps) {
   
  return (
    <ScrollView
      style={{ flex: 1 /* remove “top gap” while keeping your overall padding*/ }}
      contentContainerStyle={{ paddingTop: 0, paddingHorizontal: 10, paddingBottom: 10 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Customer Type Quick Select */}
      <View style={{ marginBottom: 12 }}>
        <Text
          style={{
            color: c.text,
            fontWeight: "700",
            fontSize: typeScale.captionSm.fontSize,
            marginBottom: 6,
            opacity: 0.9,
            textTransform: "uppercase",
          }}
        >
          Customer Type
        </Text>

        <View style={{ flexDirection: "row", gap: 4 }}>
          {(["REGISTERED", "COD"] as CustomerType[]).map((type) => {
            const active = type === customerType;
            const color = type === "COD" ? c.warning : c.accent;
            return (
              <Pressable
                key={type}
                onPress={() => onCustomerTypeChange(type)}
                style={{
                  flex: 1,
                  paddingVertical: 6,
                  borderRadius: 6,
                  backgroundColor: active ? hexToRGBA(color, 0.15) : c.surface2,
                  borderWidth: 1,
                  borderColor: active ? color : c.border,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: active ? color : c.muted,
                    fontWeight: "700",
                    fontSize: typeScale.micro.fontSize,
                    textAlign: "center",
                  }}
                >
                  {type}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Customer Selection */}
      {customerType !== "COD" ? (
        <View style={{ marginBottom: 12 }}>
          <Text
            style={{
              color: c.muted,
              fontSize: typeScale.tiny.fontSize,
              fontWeight: "600",
              marginBottom: 4,
              textTransform: "uppercase",
            }}
          >
            Customer
          </Text>

          <Pressable
            onPress={onCustomerPress}
            style={{
              backgroundColor: c.surface,
              borderRadius: 8,
              padding: 10,
              borderWidth: 1,
              borderColor: errors.customer ? c.danger : c.border,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: customer.customername ? c.text : c.muted,
                  fontWeight: "700",
                  fontSize: typeScale.bodySm.fontSize,
                }}
              >
                {customer.customername || "Select customer"}
              </Text>
              {customer.customercd && (
                <Text style={{ color: c.muted, fontSize: typeScale.micro.fontSize, marginTop: 2 }}>
                  Code: {customer.customercd}
                </Text>
              )}
            </View>
            <Feather name="chevron-right" size={14} color={c.muted} />
          </Pressable>

          {errors.customer && (
            <Text style={{ color: c.danger, fontSize: typeScale.micro.fontSize, marginTop: 2 }}>
              {errors.customer}
            </Text>
          )}
        </View>
      ) : ( 
        <View style={{ marginBottom: 12 }}>
          <View style={{ marginBottom: 8 }}>
            <Text
              style={{
                color: c.text,
                fontWeight: "700",
                fontSize: typeScale.captionSm.fontSize,
                marginBottom: 6,
                opacity: 0.9,
                textTransform: "uppercase",
              }}
            >
              Delivery Details
            </Text>

            <View
              style={{
                backgroundColor: hexToRGBA(c.warning, 0.1),
                padding: 6,
                borderRadius: 6,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Feather name="alert-circle" size={10} color={c.warning} />
              <Text style={{ color: c.warning, fontSize: typeScale.micro.fontSize, fontWeight: "700", flex: 1 }}>
                {firsEnabled ? "Phone & address required" : "Phone required"}
              </Text>
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <View>
              <Text style={{ color: c.muted, fontSize: typeScale.tiny.fontSize, fontWeight: "600", marginBottom: 3 }}>
                Phone *
              </Text>
              <TextInput
                value={cod.deliveryPhone}
                onChangeText={(v) => onCodChange("deliveryPhone", v)}
                placeholder="0803 123 4567"
                placeholderTextColor={c.muted + "AA"}
                keyboardType="phone-pad"
                style={{
                  backgroundColor: c.surface2,
                  borderRadius: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: errors.deliveryPhone ? c.danger : c.border,
                  color: c.text,
                  fontSize: typeScale.bodySm.fontSize,
                }}
              />
              {errors.deliveryPhone && (
                <Text style={{ color: c.danger, fontSize: typeScale.micro.fontSize, marginTop: 2 }}>
                  {errors.deliveryPhone}
                </Text>
              )}
            </View>

            {firsEnabled && (
              <View>
                <Text style={{ color: c.muted, fontSize: typeScale.tiny.fontSize, fontWeight: "600", marginBottom: 3 }}>
                  Address *
                </Text>
                <TextInput
                  value={cod.deliveryAddress}
                  onChangeText={(v) => onCodChange("deliveryAddress", v)}
                  placeholder="Enter delivery address"
                  placeholderTextColor={c.muted + "AA"}
                  multiline
                  style={{
                    backgroundColor: c.surface2,
                    borderRadius: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: errors.deliveryAddress ? c.danger : c.border,
                    color: c.text,
                    fontSize: typeScale.bodySm.fontSize,
                    minHeight: 40,
                    textAlignVertical: "top",
                  }}
                />
                {errors.deliveryAddress && (
                  <Text style={{ color: c.danger, fontSize: typeScale.micro.fontSize, marginTop: 2 }}>
                    {errors.deliveryAddress}
                  </Text>
                )}
              </View>
            )}

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.muted, fontSize: typeScale.tiny.fontSize, fontWeight: "600", marginBottom: 3 }}>
                  Deliver To
                </Text>
                <TextInput
                  value={cod.deliverTo}
                  onChangeText={(v) => onCodChange("deliverTo", v)}
                  placeholder="Cash Customer"
                  placeholderTextColor={c.muted + "AA"}
                  style={{
                    backgroundColor: c.surface2,
                    borderRadius: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: c.border,
                    color: c.text,
                    fontSize: typeScale.bodySm.fontSize,
                  }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ color: c.muted, fontSize: typeScale.tiny.fontSize, fontWeight: "600", marginBottom: 3 }}>
                  Email
                </Text>
                <TextInput
                  value={cod.email}
                  onChangeText={(v) => onCodChange("email", v)}
                  placeholder="customer@email.com"
                  placeholderTextColor={c.muted + "AA"}
                  keyboardType="email-address"
                  style={{
                    backgroundColor: c.surface2,
                    borderRadius: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: errors.email ? c.danger : c.border,
                    color: c.text,
                    fontSize: typeScale.bodySm.fontSize,
                  }}
                />
                {errors.email && (
                  <Text style={{ color: c.danger, fontSize: typeScale.micro.fontSize, marginTop: 2 }}>
                    {errors.email}
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Cart Summary */}
      {cart.length > 0 && (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 8,
            padding: 10,
            borderWidth: 1,
            borderColor: c.border,
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              color: c.text,
              fontWeight: "700",
              fontSize: typeScale.captionSm.fontSize,
              marginBottom: 8,
              opacity: 0.9,
              textTransform: "uppercase",
            }}
          >
            Order Summary
          </Text>

          {cart.slice(0, 4).map((item) => (
            <View
              key={item.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 4,
                paddingVertical: 2,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: "600", fontSize: typeScale.captionSm.fontSize }} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={{ color: c.muted, fontSize: typeScale.micro.fontSize, marginTop: 1 }}>
                  ₦{item.price.toLocaleString()} × {item.qty}
                </Text>
              </View>
              <Text style={{ color: c.text, fontWeight: "700", fontSize: typeScale.captionSm.fontSize }}>
                ₦{(item.price * item.qty).toLocaleString()}
              </Text>
            </View>
          ))}

          {cart.length > 4 && (
            <Text style={{ color: c.muted, fontSize: typeScale.micro.fontSize, marginTop: 4, textAlign: "center" }}>
              +{cart.length - 4} more items
            </Text>
          )}

          <View
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: c.border,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ color: c.text, fontWeight: "700", fontSize: typeScale.caption.fontSize }}>Total</Text>
            <Text style={{ color: c.accentTextStrong, fontWeight: "900", fontSize: typeScale.body.fontSize }}>
              ₦{cart.reduce((sum, i) => sum + i.price * i.qty, 0).toLocaleString()}
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
