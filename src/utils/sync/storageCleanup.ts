// utils/sync/storageCleanup.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export const cleanupCorruptedProducts = async (): Promise<void> => {
  try {
    const productsJson = await AsyncStorage.getItem('products');
    
    if (!productsJson) {
      console.log('No products data found');
      return;
    }
    
    try {
      const parsed = JSON.parse(productsJson);
      
      // Check if it's already an array
      if (Array.isArray(parsed)) {
        console.log('Products data is already an array, no cleanup needed');
        return;
      }
      
      // If it's not an array, it might be corrupted
      console.warn('Products data is not an array, attempting to fix...');
      
      // Try to extract array from object
      if (parsed.data && Array.isArray(parsed.data)) {
        console.log('Found products in data property, fixing...');
        await AsyncStorage.setItem('products', JSON.stringify(parsed.data));
      } else if (parsed.products && Array.isArray(parsed.products)) {
        console.log('Found products in products property, fixing...');
        await AsyncStorage.setItem('products', JSON.stringify(parsed.products));
      } else {
        // Can't recover, clear it
        console.warn('Could not recover products data, clearing...');
        await AsyncStorage.removeItem('products');
      }
      
      console.log('✅ Products data cleanup complete');
    } catch (parseError) {
      console.error('Failed to parse products JSON, clearing...', parseError);
      await AsyncStorage.removeItem('products');
    }
  } catch (error) {
    console.error('Error during products cleanup:', error);
  }
};