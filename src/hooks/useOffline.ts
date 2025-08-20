// 🚀 AI FITNESS OFFLINE HOOK
// React hook for offline functionality with real-time status

import { useState, useEffect, useCallback, useRef } from 'react';
import { offlineManager } from '../services/offlineManager';

interface CacheStats {
  exercises: number;
  workouts: number;
  pendingActions: number;
  totalSize: number;
}

interface OfflineHookReturn {
  isOnline: boolean;
  pendingActions: number;
  cacheStats: CacheStats | null;
  lastSyncTime: Date | null;
  syncInProgress: boolean;
  cacheWorkout: (workoutData: any) => Promise<boolean>;
  cacheExercises: (exercises: any[]) => Promise<boolean>;
  getCachedWorkouts: (userId: string) => Promise<any[]>;
  getCachedExercises: (filters?: any) => Promise<any[]>;
  saveWorkoutOffline: (workoutLog: any) => Promise<any>;
  getOfflineWorkouts: () => Promise<any[]>;
  queueAction: (actionType: string, actionData: any, priority?: string) => Promise<boolean>;
  clearOfflineData: () => Promise<boolean>;
  forceSync: () => Promise<void>;
  updateCacheStats: () => Promise<void>;
}

export const useOffline = (): OfflineHookReturn => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingActions, setPendingActions] = useState(0);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [syncInProgress, setSyncInProgress] = useState(false);
  
  const mountedRef = useRef(true);

  // Handle offline manager events
  const handleOfflineEvent = useCallback((event: any, data: any) => {
    if (!mountedRef.current) return;
    
    switch (event) {
      case 'online':
        setIsOnline(true);
        setSyncInProgress(true);
        break;
      case 'offline':
        setIsOnline(false);
        setSyncInProgress(false);
        break;
      case 'syncComplete':
        setSyncInProgress(false);
        setLastSyncTime(new Date());
        updateCacheStats();
        break;
      case 'actionQueued':
        setPendingActions(prev => prev + 1);
        break;
      case 'cacheUpdated':
        updateCacheStats();
        break;
    }
  }, []);

  // Update cache statistics
  const updateCacheStats = useCallback(async () => {
    try {
      const stats = await offlineManager.getCacheStats();
      if (mountedRef.current) {
        setCacheStats(stats);
        setPendingActions(stats?.pendingActions || 0);
      }
    } catch (error) {
      console.error('❌ useOffline: Failed to update cache stats:', error);
    }
  }, []);

  // Initialize offline functionality
  useEffect(() => {
    mountedRef.current = true;
    
    // Add event listener
    offlineManager.addListener(handleOfflineEvent);
    
    // Initial setup
    const initializeOffline = async () => {
      try {
        await offlineManager.init();
        await updateCacheStats();
        
        const status = offlineManager.getOnlineStatus();
        if (mountedRef.current) {
          setIsOnline(status.isOnline);
          setLastSyncTime(status.lastOnline);
        }
      } catch (error) {
        console.error('❌ useOffline: Initialization failed:', error);
      }
    };
    
    initializeOffline();
    
    // Cleanup
    return () => {
      mountedRef.current = false;
      offlineManager.removeListener(handleOfflineEvent);
    };
  }, [handleOfflineEvent, updateCacheStats]);

  // Public methods
  const cacheWorkout = useCallback(async (workoutData: any): Promise<boolean> => {
    try {
      return await offlineManager.cacheWorkoutData(workoutData);
    } catch (error) {
      console.error('❌ useOffline: Failed to cache workout:', error);
      return false;
    }
  }, []);

  const cacheExercises = useCallback(async (exercises: any[]): Promise<boolean> => {
    try {
      return await offlineManager.cacheExerciseLibrary(exercises);
    } catch (error) {
      console.error('❌ useOffline: Failed to cache exercises:', error);
      return false;
    }
  }, []);

  const getCachedWorkouts = useCallback(async (userId: string): Promise<any[]> => {
    try {
      return (await offlineManager.getCachedWorkouts(userId)) as any[];
    } catch (error) {
      console.error('❌ useOffline: Failed to get cached workouts:', error);
      return [];
    }
  }, []);

  const getCachedExercises = useCallback(async (filters?: any): Promise<any[]> => {
    try {
      return (await offlineManager.getCachedExercises(filters)) as any[];
    } catch (error) {
      console.error('❌ useOffline: Failed to get cached exercises:', error);
      return [];
    }
  }, []);

  const saveWorkoutOffline = useCallback(async (workoutLog: any): Promise<any> => {
    try {
      return await offlineManager.queueOfflineAction('save_workout_log', workoutLog);
    } catch (error) {
      console.error('❌ useOffline: Failed to save workout offline:', error);
      throw error;
    }
  }, []);

  const getOfflineWorkouts = useCallback(async (): Promise<any[]> => {
    try {
      return (await offlineManager.getOfflineWorkoutLogs()) as any[];
    } catch (error) {
      console.error('❌ useOffline: Failed to get offline workouts:', error);
      return [];
    }
  }, []);

  const queueAction = useCallback(async (actionType: string, actionData: any, priority: string = 'normal'): Promise<boolean> => {
    try {
      return await offlineManager.queueOfflineAction(actionType, actionData, priority);
    } catch (error) {
      console.error('❌ useOffline: Failed to queue action:', error);
      return false;
    }
  }, []);

  const clearOfflineData = useCallback(async () => {
    try {
      const success = await offlineManager.clearOfflineData();
      if (success) {
        await updateCacheStats();
      }
      return success;
    } catch (error) {
      console.error('❌ useOffline: Failed to clear offline data:', error);
      return false;
    }
  }, [updateCacheStats]);

  const forceSync = useCallback(async () => {
    if (isOnline && !syncInProgress) {
      setSyncInProgress(true);
      try {
        await offlineManager.processPendingActions();
      } catch (error) {
        console.error('❌ useOffline: Force sync failed:', error);
      }
    }
  }, [isOnline, syncInProgress]);

  return {
    // Status
    isOnline,
    pendingActions,
    cacheStats,
    lastSyncTime,
    syncInProgress,
    
    // Methods
    cacheWorkout,
    cacheExercises,
    getCachedWorkouts,
    getCachedExercises,
    saveWorkoutOffline,
    getOfflineWorkouts,
    queueAction,
    clearOfflineData,
    forceSync,
    updateCacheStats
  };
};

export default useOffline;
