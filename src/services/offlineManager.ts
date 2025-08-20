// 🚀 AI FITNESS OFFLINE MANAGER
// Advanced offline functionality with intelligent data management
import { 
  getFirestore, 
  enableIndexedDbPersistence, 
  disableNetwork, 
  enableNetwork,
  waitForPendingWrites
} from 'firebase/firestore';
import { db } from '../config/firebase';

class OfflineManager {
  public isOnline: boolean;
  public dbName: string;
  public dbVersion: number;
  public db: IDBDatabase | null;
  public syncInProgress: boolean;
  public offlineQueue: any[];
  public listeners: Set<any>;
  private _firestorePersistenceEnabled: boolean = false;
  private _firebaseListeners: Array<(status: boolean) => void> = [];
  
  // Method already exists below

  constructor() {
    this.isOnline = navigator.onLine;
    this.dbName = 'AIFitnessOfflineDB';
    this.dbVersion = 2; // Increased version to trigger upgrade
    this.db = null;
    this.syncInProgress = false;
    this.offlineQueue = [];
    this.listeners = new Set();
    
    // Initialize offline capabilities
    this.init();
  }

  // 🚀 INITIALIZATION
  async init() {
    try {
      console.log('🚀 OfflineManager: Initializing offline capabilities...');
      
      // Set up database
      await this.openDatabase();
      
      // Register service worker (disabled for body analysis testing)
      // await this.registerServiceWorker();
      console.log('🚫 OfflineManager: Service Worker registration disabled for body analysis testing');
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Enable Firestore persistence
      await this.enableFirestorePersistence();
      
      // Check for pending offline actions
      await this.checkPendingSync();
      
      console.log('✅ OfflineManager: Initialization complete');
    } catch (error) {
      console.error('❌ OfflineManager: Initialization failed:', error);
    }
  }
  
  /**
   * Enable Firestore offline persistence
   */
  async enableFirestorePersistence() {
    if (this._firestorePersistenceEnabled) return;
    
    try {
      // Enable IndexedDB persistence
      await enableIndexedDbPersistence(db);
      this._firestorePersistenceEnabled = true;
      console.log('📶 Firestore offline persistence enabled successfully');
      
      // Initial network state
      if (!this.isOnline) {
        await this.goFirestoreOffline();
      }
    } catch (error: any) {
      console.error('📶 Error enabling Firestore offline persistence:', error);
      
      // Handle specific errors
      if (error.code === 'failed-precondition') {
        console.warn('📶 Multiple tabs open, persistence can only be enabled in one tab at a time.');
      } else if (error.code === 'unimplemented') {
        console.warn('📶 The current browser does not support offline persistence.');
      }
    }
  }
  
  /**
   * Explicitly take Firestore offline
   */
  async goFirestoreOffline() {
    try {
      await disableNetwork(db);
      console.log('📶 Firestore network connection disabled');
      this.notifyFirestoreListeners();
    } catch (error) {
      console.error('📶 Error disabling Firestore network:', error);
    }
  }
  
  /**
   * Explicitly take Firestore online and sync pending changes
   */
  async goFirestoreOnline() {
    if (!navigator.onLine) {
      console.log('📶 Cannot go online: device is offline');
      return;
    }
    
    try {
      await enableNetwork(db);
      
      // Wait for pending writes to complete
      await waitForPendingWrites(db);
      this.notifyFirestoreListeners();
      
      console.log('📶 Firestore network connection re-enabled');
    } catch (error) {
      console.error('📶 Error enabling Firestore network:', error);
    }
  }
  
  /**
   * Subscribe to Firestore online/offline status changes
   */
  subscribeToFirestoreStatus(callback: (isOnline: boolean) => void): () => void {
    this._firebaseListeners.push(callback);
    
    // Call immediately with current status
    callback(this.isOnline);
    
    // Return unsubscribe function
    return () => {
      this._firebaseListeners = this._firebaseListeners.filter(listener => listener !== callback);
    };
  }
  
  /**
   * Check if Firestore persistence is enabled
   */
  isFirestorePersistenceEnabled(): boolean {
    return this._firestorePersistenceEnabled;
  }
  
  /**
   * Notify all registered Firestore listeners of status change
   */
  private notifyFirestoreListeners(): void {
    this._firebaseListeners.forEach(listener => {
      try {
        listener(this.isOnline);
      } catch (error) {
        console.error('📶 Error in Firestore offline manager listener:', error);
      }
    });
  }

  // 🗃️ DATABASE MANAGEMENT
  async openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      
      request.onerror = () => {
        console.error('❌ OfflineManager: Database open failed');
        reject(request.error);
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        console.log('✅ OfflineManager: Database opened successfully');
        resolve(this.db);
      };
      
      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        this.createObjectStores(db);
      };
    });
  }

  createObjectStores(db: IDBDatabase) {
    // Workouts store
    if (!db.objectStoreNames.contains('workouts')) {
      const workoutStore = db.createObjectStore('workouts', { keyPath: 'id' });
      workoutStore.createIndex('userId', 'userId', { unique: false });
      workoutStore.createIndex('timestamp', 'timestamp', { unique: false });
    }

    // Exercises store
    if (!db.objectStoreNames.contains('exercises')) {
      const exerciseStore = db.createObjectStore('exercises', { keyPath: 'id' });
      exerciseStore.createIndex('bodyPart', 'bodyPart', { unique: false });
      exerciseStore.createIndex('equipment', 'equipment', { unique: false });
    }

    // Offline actions queue
    if (!db.objectStoreNames.contains('offlineActions')) {
      const actionStore = db.createObjectStore('offlineActions', { keyPath: 'id', autoIncrement: true });
      actionStore.createIndex('timestamp', 'timestamp', { unique: false });
      actionStore.createIndex('priority', 'priority', { unique: false });
    }

    // User data
    if (!db.objectStoreNames.contains('userData')) {
      db.createObjectStore('userData', { keyPath: 'userId' });
    }

    // Cache metadata
    if (!db.objectStoreNames.contains('cacheMetadata')) {
      const metaStore = db.createObjectStore('cacheMetadata', { keyPath: 'key' });
      metaStore.createIndex('lastUpdated', 'lastUpdated', { unique: false });
    }

    console.log('✅ OfflineManager: Object stores created/verified');
  }

  // 🔧 SERVICE WORKER REGISTRATION (Temporarily enabled for body analysis testing)
  async registerServiceWorker() {
    // Temporarily enable service worker in development for body analysis testing
    if (import.meta.env.DEV) {
      console.log('� OfflineManager: Service Worker registration enabled for testing');
    }
    
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('✅ OfflineManager: Service Worker registered:', registration.scope);
        
        // Force update to new version
        if (registration.waiting) {
          console.log('🔄 OfflineManager: New Service Worker waiting, activating...');
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        
        // Listen for service worker messages
        navigator.serviceWorker.addEventListener('message', this.handleServiceWorkerMessage.bind(this));
        
        return registration;
      } catch (error: any) {
        console.warn('⚠️ OfflineManager: Service Worker registration failed:', error.message || error);
        return null;
      }
    } else {
      console.warn('⚠️ OfflineManager: Service Workers not supported');
      return null;
    }
  }

  // 🔄 EVENT LISTENERS
  setupEventListeners() {
    // Online/offline status
    window.addEventListener('online', () => {
      console.log('🌐 OfflineManager: Back online!');
      this.isOnline = true;
      this.notifyListeners('online');
      this.processPendingActions();
    });

    window.addEventListener('offline', () => {
      console.log('📱 OfflineManager: Gone offline!');
      this.isOnline = false;
      this.notifyListeners('offline');
    });

    // Visibility change (tab switching)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.isOnline) {
        this.checkPendingSync();
      }
    });
  }

  handleServiceWorkerMessage(event: any) {
    console.log('📨 OfflineManager: Service Worker message:', event.data);
    
    switch (event.data.type) {
      case 'CACHE_UPDATED':
        this.notifyListeners('cacheUpdated', event.data.payload);
        break;
      case 'SYNC_REQUIRED':
        this.processPendingActions();
        break;
      default:
        console.log('🔍 OfflineManager: Unknown SW message type:', event.data.type);
    }
  }

  notifyListeners(event: string, data?: any) {
    this.listeners.forEach(listener => {
      if (typeof listener === 'function') {
        listener({ event, data });
      }
    });
  }

  // 📊 STATUS METHODS
  getOnlineStatus() {
    return {
      isOnline: this.isOnline,
      lastOnline: this.isOnline ? new Date() : this.getLastOnlineTime(),
      pendingActions: this.offlineQueue.length,
      syncInProgress: this.syncInProgress
    };
  }

  getLastOnlineTime(): Date | null {
    const stored = localStorage.getItem('lastOnlineTime');
    return stored ? new Date(stored) : null;
  }

  // 💾 CACHING METHODS
  async cacheWorkoutData(workoutData: any) {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return false;
    }

    try {
      const transaction = this.db.transaction(['workouts'], 'readwrite');
      const store = transaction.objectStore('workouts');
      
      await store.put({
        ...workoutData,
        cachedAt: new Date().toISOString(),
        synced: false
      });

      console.log('💾 OfflineManager: Workout data cached:', workoutData.id);
      return true;
    } catch (error) {
      console.error('❌ OfflineManager: Failed to cache workout:', error);
      return false;
    }
  }

  async cacheExerciseLibrary(exercises: any[]) {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return false;
    }

    try {
      const transaction = this.db.transaction(['exercises'], 'readwrite');
      const store = transaction.objectStore('exercises');
      
      // Clear existing exercises
      await store.clear();
      
      // Add new exercises
      for (const exercise of exercises) {
        await store.put({
          ...exercise,
          cachedAt: new Date().toISOString()
        });
      }

      // Update cache metadata
      await this.updateCacheMetadata('exercises', {
        count: exercises.length,
        lastUpdated: new Date().toISOString()
      });

      console.log(`💾 OfflineManager: Cached ${exercises.length} exercises`);
      return true;
    } catch (error) {
      console.error('❌ OfflineManager: Failed to cache exercises:', error);
      return false;
    }
  }

  async getCachedWorkouts(userId: string) {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return [];
    }

    try {
      const transaction = this.db.transaction(['workouts'], 'readonly');
      const store = transaction.objectStore('workouts');
      const index = store.index('userId');
      
      const request = index.getAll(userId);
      
      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const workouts = request.result || [];
          console.log(`💾 OfflineManager: Retrieved ${workouts.length} cached workouts`);
          resolve(workouts);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ OfflineManager: Failed to retrieve cached workouts:', error);
      return [];
    }
  }

  async getOfflineWorkoutLogs() {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return [];
    }

    try {
      const transaction = this.db.transaction(['workouts'], 'readonly');
      const store = transaction.objectStore('workouts');
      
      const request = store.getAll();
      
      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const workouts = request.result || [];
          console.log(`💾 OfflineManager: Retrieved ${workouts.length} offline workout logs`);
          resolve(workouts);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ OfflineManager: Failed to retrieve offline workout logs:', error);
      return [];
    }
  }

  async getCachedExercises(filters: any = {}) {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return [];
    }

    try {
      const transaction = this.db.transaction(['exercises'], 'readonly');
      const store = transaction.objectStore('exercises');
      
      const request = store.getAll();
      
      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          let exercises = request.result || [];
          
          // Apply filters
          if (filters.bodyPart) {
            exercises = exercises.filter((ex: any) => ex.bodyPart === filters.bodyPart);
          }
          if (filters.equipment) {
            exercises = exercises.filter((ex: any) => ex.equipment === filters.equipment);
          }
          
          console.log(`💾 OfflineManager: Retrieved ${exercises.length} cached exercises`);
          resolve(exercises);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ OfflineManager: Failed to retrieve cached exercises:', error);
      return [];
    }
  }

  // 📝 OFFLINE ACTION QUEUE
  async queueOfflineAction(actionType: string, actionData: any, priority: string = 'normal') {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return false;
    }

    try {
      const transaction = this.db.transaction(['offlineActions'], 'readwrite');
      const store = transaction.objectStore('offlineActions');
      
      const action = {
        actionType,
        actionData,
        priority,
        timestamp: new Date().toISOString(),
        attempts: 0,
        maxAttempts: 3
      };

      await store.add(action);
      this.offlineQueue.push(action);
      
      console.log('📝 OfflineManager: Queued offline action:', actionType);
      return true;
    } catch (error) {
      console.error('❌ OfflineManager: Failed to queue action:', error);
      return false;
    }
  }

  async processPendingActions() {
    if (!this.isOnline || this.syncInProgress) {
      return;
    }

    this.syncInProgress = true;
    console.log('🔄 OfflineManager: Processing pending actions...');

    try {
      const actions: any[] = await this.getPendingActions();
      
      for (const action of actions) {
        try {
          await this.executeOfflineAction(action);
          await this.removeOfflineAction(action.id);
        } catch (error) {
          console.error(`❌ OfflineManager: Failed to execute action ${action.id}:`, error);
          await this.incrementActionAttempts(action.id);
        }
      }
    } catch (error) {
      console.error('❌ OfflineManager: Failed to process pending actions:', error);
    } finally {
      this.syncInProgress = false;
    }
  }

  async getPendingActions(): Promise<any[]> {
    if (!this.db) return [];

    try {
      const transaction = this.db.transaction(['offlineActions'], 'readonly');
      const store = transaction.objectStore('offlineActions');
      const request = store.getAll();

      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.warn('⚠️ OfflineManager: Object store not available:', error);
      return [];
    }
  }

  async executeOfflineAction(action: any) {
    // Implementation depends on action type
    console.log('⚡ OfflineManager: Executing action:', action.actionType);
    
    switch (action.actionType) {
      case 'SYNC_WORKOUT':
        // Sync workout to server
        break;
      case 'UPDATE_PROFILE':
        // Update user profile
        break;
      default:
        console.warn('⚠️ OfflineManager: Unknown action type:', action.actionType);
    }
  }

  async removeOfflineAction(actionId: number) {
    if (!this.db) return;

    const transaction = this.db.transaction(['offlineActions'], 'readwrite');
    const store = transaction.objectStore('offlineActions');
    await store.delete(actionId);
  }

  async incrementActionAttempts(actionId: number) {
    // Implementation for retry logic
    console.log('🔄 OfflineManager: Incrementing attempts for action:', actionId);
  }

  async updateCacheMetadata(key: string, metadata: any) {
    if (!this.db) return;

    const transaction = this.db.transaction(['cacheMetadata'], 'readwrite');
    const store = transaction.objectStore('cacheMetadata');
    
    await store.put({
      key,
      ...metadata,
      lastUpdated: new Date().toISOString()
    });
  }

  async checkPendingSync() {
    if (this.isOnline) {
      try {
        const actions: any[] = await this.getPendingActions();
        if (actions.length > 0) {
          console.log(`🔄 OfflineManager: Found ${actions.length} pending actions`);
          this.processPendingActions();
        }
      } catch (error) {
        console.warn('⚠️ OfflineManager: Could not check pending sync (database not fully initialized):', error);
      }
    }
  }

  // 🧹 UTILITY METHODS
  async clearOfflineData() {
    if (!this.db) {
      console.error('❌ OfflineManager: Database not initialized');
      return false;
    }

    try {
      const storeNames = ['workouts', 'exercises', 'offlineActions', 'userData', 'cacheMetadata'];
      const transaction = this.db.transaction(storeNames, 'readwrite');
      
      for (const storeName of storeNames) {
        const store = transaction.objectStore(storeName);
        await store.clear();
      }

      this.offlineQueue = [];
      console.log('🧹 OfflineManager: All offline data cleared');
      return true;
    } catch (error) {
      console.error('❌ OfflineManager: Failed to clear offline data:', error);
      return false;
    }
  }

  async getCacheStats() {
    if (!this.db) return null;

    try {
      const stores = ['workouts', 'exercises', 'offlineActions'];
      const stats: any = {};
      
      for (const storeName of stores) {
        const transaction = this.db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        const countRequest = store.count();
        
        stats[storeName] = await new Promise((resolve, reject) => {
          countRequest.onsuccess = () => resolve(countRequest.result);
          countRequest.onerror = () => reject(countRequest.error);
        });
      }

      return {
        exercises: stats.exercises || 0,
        workouts: stats.workouts || 0,
        pendingActions: stats.offlineActions || 0,
        lastSync: this.getLastOnlineTime(),
        totalSize: await this.calculateCacheSize()
      };
    } catch (error) {
      console.error('❌ OfflineManager: Failed to get cache stats:', error);
      return null;
    }
  }

  async calculateCacheSize() {
    // Estimate cache size (simplified)
    return 0;
  }

  addListener(listener: any) {
    this.listeners.add(listener);
  }

  removeListener(listener: any) {
    this.listeners.delete(listener);
  }
}

// Create and export singleton instance
const offlineManager = new OfflineManager();

// Export both the class and the instance
export { OfflineManager, offlineManager };
export default offlineManager;
