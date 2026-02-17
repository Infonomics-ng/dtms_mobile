import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;

  SalesFlow: NavigatorScreenParams<SalesFlowParamList>;
  CustomerScreen: undefined;
  ProductPriceScreen: undefined;
  InventoryScreen: undefined;
  TipsScreen: undefined;
  // ... other screens
};

export type MainTabParamList = {
  Home: { refreshHome?: boolean } | undefined;
  Inventory: undefined;
  Sales: undefined;
  Reports: undefined;
  Settings: undefined;
  Exit: undefined;
  // ... other tabs
};

export type SalesFlowParamList = {
  SalesScreen:
    | {
        prefillSku?: string;
        prefillCustomer?: { customercd: string; customername: string };
        repeatSale?: {
          key: string;
          lines: import("./sales").CartLine[];
        };
      }
    | undefined;
  SalesReviewScreen: {
    header: any;
    lines: any[];
    totals: any;
  };
};
 

// types/navigation.ts
export type LoginStackParamList = {
  Login: undefined;
  Otp: { username?: string };
  Sync: undefined;
  ForgotPassword: undefined;
  ServerSetup: undefined;
  MainApp: undefined;
};
  
 
