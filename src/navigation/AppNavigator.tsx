// navigation/AppNavigator.tsx (no changes needed, stays as is)
import React from 'react'; 
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import MainTabs from './MainTabs';
import SalesFlowNavigator from './SalesFlowNavigator';
import CustomerScreen from '../screens/customers/CustomerScreen';
import ProductPriceScreen from '../screens/products/ProductPriceScreen';
import InventoryScreen from '../screens/inventory/InventoryScreen';
import TipsScreen from '../screens/tips/TipsScreen';


const RootStack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <RootStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <RootStack.Screen 
        name="MainTabs" 
        component={MainTabs}
      />
      <RootStack.Screen 
        name="SalesFlow" 
        component={SalesFlowNavigator}
        options={{
          presentation: 'modal',
        }}
      />
      <RootStack.Screen
        name="CustomerScreen"
        component={CustomerScreen}
      />
      <RootStack.Screen
        name="ProductPriceScreen"
        component={ProductPriceScreen}
      />
      <RootStack.Screen
        name="InventoryScreen"
        component={InventoryScreen}
      />
      <RootStack.Screen
        name="TipsScreen"
        component={TipsScreen}
      />
    </RootStack.Navigator>
  );
};

export default AppNavigator;
