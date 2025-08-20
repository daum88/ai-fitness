import { useState, useEffect } from 'react';
import { offlineManager } from '../services/offlineManager';

/**
 * Custom hook for tracking online/offline status and sync state
 * 
 * @returns {Object} Current network status and sync information
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [firestorePersistenceEnabled, setFirestorePersistenceEnabled] = useState(false);

  useEffect(() => {
    // Set up listeners for network status changes
    
    // Try to use Firebase-specific status if available
    let unsubscribe = () => {};
    try {
      unsubscribe = offlineManager.subscribeToFirestoreStatus((status) => {
        setIsOnline(status);
      });
    } catch (error) {
      console.warn('Could not subscribe to Firestore status:', error);
    }
    
    // Handler for sync/persistence status changes
    const handleSyncChange = () => {
      // Use properties directly if available, or safe defaults if not
      setSyncInProgress(offlineManager.syncInProgress || false);
      
      try {
        setFirestorePersistenceEnabled(offlineManager.isFirestorePersistenceEnabled());
      } catch (e) {
        setFirestorePersistenceEnabled(false);
      }
    };
    
    // Try to add as listener to the offlineManager
    try {
      offlineManager.listeners.add(handleSyncChange);
    } catch (error) {
      console.warn('Could not add listener to offlineManager:', error);
    }
    
    // Additional browser network status listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Clean up on unmount
    return () => {
      try {
        unsubscribe();
      } catch (e) {
        // Ignore errors on cleanup
      }
      
      try {
        offlineManager.listeners.delete(handleSyncChange);
      } catch (e) {
        // Ignore errors on cleanup
      }
      
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  // Methods for manual control
  const manualSync = async () => {
    if (navigator.onLine) {
      try {
        // Force Firestore online using our utility
        const { syncOfflineChanges } = await import('../utils/offlineUtils');
        const result = await syncOfflineChanges();
        return result;
      } catch (error) {
        console.error('Failed to manually sync:', error);
        return false;
      }
    }
    return false;
  };
  
  const enableOfflineMode = async () => {
    try {
      await offlineManager.goFirestoreOffline();
      return true;
    } catch (error) {
      console.error('Failed to enable offline mode:', error);
      // Try direct approach if the method fails
      try {
        const { disableNetwork } = await import('firebase/firestore');
        const { db } = await import('../config/firebase');
        await disableNetwork(db);
        return true;
      } catch (innerError) {
        console.error('Also failed with direct approach:', innerError);
        return false;
      }
    }
  };

  return {
    isOnline,
    syncInProgress,
    firestorePersistenceEnabled,
    manualSync,
    enableOfflineMode
  };
}
