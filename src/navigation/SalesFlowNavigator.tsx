import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SalesScreen from '../screens/sales/SalesScreen';
import SalesReviewScreen from '../screens/sales/SalesReviewScreen';
import { SalesFlowParamList } from '../types/navigation';
 
const Stack = createNativeStackNavigator<SalesFlowParamList>();

const SalesFlowNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen 
        name="SalesScreen" 
        component={SalesScreen}
      />
      <Stack.Screen 
        name="SalesReviewScreen" 
        component={SalesReviewScreen}
      />
    </Stack.Navigator>
  );
};

export default SalesFlowNavigator;