import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../screens/login/LoginScreen";
import OtpScreen from "../screens/login/OtpScreen";
import ForgotPasswordScreen from "../screens/login/ForgotPasswordScreen";
import SyncScreen from "../screens/login/SyncScreen";
import ServerSetupScreen from "../screens/login/ServerSetupScreen";
import AppNavigator from "./AppNavigator";  
import { useAuth } from "../context/AuthContext";

export type LoginStackParamList = {
  Login: undefined;

  Otp: { username?: string };
  Sync: undefined;
  ForgotPassword: undefined;
  ServerSetup: undefined;
  MainApp: undefined; // This will be the main app (AppNavigator)
};

const Stack = createNativeStackNavigator<LoginStackParamList>();

export default function LoginNavigator() {
  const { isAuthenticated } = useAuth() as any;
  return (
    <Stack.Navigator 
      initialRouteName={isAuthenticated ? "MainApp" : "Login"}
      screenOptions={{ 
        headerShown: false,  
        animation: "slide_from_right" 
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Otp" component={OtpScreen} />
      <Stack.Screen name="ServerSetup" component={ServerSetupScreen} />
      <Stack.Screen 
        name="Sync" 
        component={SyncScreen} 
        options={{ headerShown: true, title: "Sync Data" }} 
      />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="MainApp" component={AppNavigator} />
    </Stack.Navigator>
  );
}
