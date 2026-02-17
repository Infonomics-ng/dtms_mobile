import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../context/ThemeProvider';
import { MainTabParamList } from '../types/navigation';
import { typeScale } from "../styles/typeScale";
import HomeScreen from '../screens/home/HomeScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ReportsScreen from '../screens/reports/ReportsScreen';
import SalesFlowNavigator from './SalesFlowNavigator';
import { showMessage } from '../services/messageService';

// import InventoryScreen from '../screens/inventory/InventoryScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ExitPlaceholder = () => null;
 
 
// Import tab screens
// import ReportsScreen from '../screens/reports/ReportsScreen';

const MainTabs = () => {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const navigation = useNavigation<any>();

  const doLogout = () => {
    let rootNavigator = navigation;
    while (rootNavigator.getParent()) {
      rootNavigator = rootNavigator.getParent();
    }
    rootNavigator.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  const confirmLogout = () => {
    showMessage({
      title: "Log out",
      message: "Are you sure you want to log out?",
      buttons: [
        { text: "No, go back", style: "cancel" },
        { text: "Yes, log out", style: "destructive", onPress: doLogout },
      ],
    });
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: typeScale.tiny.fontSize,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Feather.glyphMap = 'home';

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Inventory':
              iconName = 'package';
              break;
            case 'Reports':
              iconName = 'bar-chart';
              break;
            case 'Settings':
              iconName = 'settings';
              break;
            case 'Sales':
              iconName = 'shopping-cart';
              break;
            case 'Exit':
              iconName = 'log-out';
              break;
          }

          return <Feather name={iconName} size={20} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Sales" component={SalesFlowNavigator} />
      {/* <Tab.Screen name="Inventory" component={InventoryScreen} /> */}
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
      <Tab.Screen
        name="Exit"
        component={ExitPlaceholder}
        options={{
          tabBarButton: (props) => (
            <Pressable
              accessibilityRole={props.accessibilityRole}
              accessibilityState={props.accessibilityState}
              accessibilityLabel={props.accessibilityLabel}
              testID={props.testID}
              style={props.style}
              onLongPress={props.onLongPress}
              onPress={confirmLogout}
            >
              {props.children}
            </Pressable>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;
