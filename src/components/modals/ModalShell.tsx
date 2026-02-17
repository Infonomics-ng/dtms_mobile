import React from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { modalIcon, modalType } from "./modalTokens";

type ModalShellProps = {
  visible: boolean;

  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  animationType?: "none" | "slide" | "fade";
  variant?: "sheet" | "center";
  maxHeight?: number | string;
  closeOnBackdrop?: boolean;
  useSafeArea?: boolean;
  keyboardAvoiding?: boolean;
  backgroundColor: string;
  borderColor?: string;
  headerBackgroundColor?: string;
  overlayColor?: string;
  closeIconColor?: string;
  panelStyle?: StyleProp<ViewStyle>;
  bodyStyle?: StyleProp<ViewStyle>;
  footerStyle?: StyleProp<ViewStyle>;
  headerStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
};

export function ModalShell({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  animationType = "slide",
  variant = "sheet",
  maxHeight = "85%",
  closeOnBackdrop = true,
  useSafeArea = false,
  keyboardAvoiding = false,
  backgroundColor,
  borderColor = "transparent",
  headerBackgroundColor,
  overlayColor = "rgba(0, 0, 0, 0.5)",
  closeIconColor = "#111",
  panelStyle,
  bodyStyle,
  footerStyle,
  headerStyle,
  titleStyle,
  subtitleStyle,
}: ModalShellProps) {
  const content = (
    <View style={[styles.overlay, { backgroundColor: overlayColor }, variant === "center" && styles.centered]}>
      <Pressable
        onPress={closeOnBackdrop ? onClose : undefined}
        style={styles.backdrop}
        pointerEvents={closeOnBackdrop ? "auto" : "none"}
      />
      <View
        style={[
          styles.panel,
          variant === "center" ? styles.centerPanel : styles.sheetPanel,
          { backgroundColor },
          variant === "sheet" && { maxHeight },
          panelStyle as any,
        ]}
      >
        {title ? (
          <View
            style={[
              styles.header,
              { borderBottomColor: borderColor, backgroundColor: headerBackgroundColor ?? backgroundColor },
              variant === "center" && styles.headerCenter,
              headerStyle,
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, titleStyle]}>{title}</Text>
              {subtitle ? <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text> : null}
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={modalIcon.close} color={closeIconColor} />
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.body, bodyStyle]}>{children}</View>
        {footer ? (
          <View style={[styles.footer, { borderTopColor: borderColor }, footerStyle]}>{footer}</View>
        ) : null}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType={animationType} onRequestClose={onClose}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          {useSafeArea ? <SafeAreaView style={{ flex: 1 }}>{content}</SafeAreaView> : content}
        </KeyboardAvoidingView>
      ) : useSafeArea ? (
        <SafeAreaView style={{ flex: 1 }}>{content}</SafeAreaView>
      ) : (
        content
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  panel: {
    width: "100%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
  },
  sheetPanel: {},
  centerPanel: {
    borderRadius: 16,
    maxWidth: 520,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerCenter: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: { ...modalType.title },
  subtitle: { ...modalType.subtitle, marginTop: 2 },
  closeButton: { padding: 8 },
  body: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
});
