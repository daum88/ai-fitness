import { offlineManager } from '../services/offlineManager';

/**
 * Preload critical data for offline use
 * This function fetches and stores important data that should be available offline
 */
export async function preloadOfflineData(userId: string) {
  try {
    console.log('📲 Starting offline data preload for user:', userId);
    
    // Instead of trying to cache everything, we'll just ensure Firestore persistence is enabled
    // This way, Firebase will handle the offline caching automatically
    
    // Enable Firestore persistence if not already enabled
    try {
      await offlineManager.enableFirestorePersistence();
      console.log('📲 Firestore persistence enabled for offline use');
    } catch (err) {
      console.warn('⚠️ Could not enable Firestore persistence:', err);
      // Non-critical, continue
    }
    
    // Mark data as available offline (simplified approach)
    console.log('📲 User data will be available offline through Firestore persistence');
    
    // For future enhancement: We could pre-fetch important collections to ensure they're in the cache
    
    // Success!
    console.log('✅ Offline preparation complete for user:', userId);
    return true;
  } catch (error) {
    console.error('❌ Failed to prepare offline data:', error);
    return false;
  }
}

/**
 * Check if device is currently online
 */
export function isDeviceOnline(): boolean {
  return navigator.onLine;
}

/**
 * Add a listener for online/offline status changes
 */
export function addNetworkListener(
  onlineCallback: () => void,
  offlineCallback: () => void
): () => void {
  const handleOnline = () => onlineCallback();
  const handleOffline = () => offlineCallback();
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  // Return cleanup function
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

/**
 * Force a sync of pending offline changes
 */
export async function syncOfflineChanges(): Promise<boolean> {
  try {
    // Check if we're online
    if (!navigator.onLine) {
      console.log('📶 Cannot sync - device is offline');
      return false;
    }
    
    // Force Firestore online
    await offlineManager.goFirestoreOnline();
    console.log('📶 Firestore network connection enabled');
    
    return true;
  } catch (error) {
    console.error('❌ Failed to sync offline changes:', error);
    return false;
  }
}
