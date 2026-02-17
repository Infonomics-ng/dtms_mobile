import React, { useEffect } from "react";
import { Alert } from "react-native";
import { setMessageHandler } from "../services/messageService";

export function MessageProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    setMessageHandler(({ title, message, buttons, options }: any) => {
      Alert.alert(title, message, buttons, options);
    });
    return () => setMessageHandler(null as any);
  }, []);

  return <>{children}</>;
}
