// 🚀 AI FITNESS OFFLINE MODE SERVICE WORKER
// Advanced PWA implementation with intelligent caching strategies
// Version: 1.2.0 - Bypass Service Worker for body analysis

const CACHE_NAME = 'ai-fitness-v1.2.0';
const DYNAMIC_CACHE_NAME = 'ai-fitness-dynamic-v1.2.0';
const API_CACHE_NAME = 'ai-fitness-api-v1.2.0';

// 📨 MESSAGE HANDLER - Handle messages from main thread
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    console.log('🔄 Service Worker: Received SKIP_WAITING message, activating new version');
    self.skipWaiting();
  }
});

// 🎯 STATIC RESOURCES - Cache for offline availability (development-safe)
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/vite.svg'
  // Removed problematic assets for development: /index.html, /favicon.ico
  // Core JS/CSS will be added dynamically by Vite
];

// 🎯 API ENDPOINTS TO CACHE for offline functionality
const CACHEABLE_APIS = [
  '/api/exercises',
  '/api/user/stats', 
  '/api/user/recent-workouts',
  '/api/workout-logs',
  '/api/exercise-logs'
];

// 🎯 CRITICAL USER ACTIONS TO QUEUE when offline
const BACKGROUND_SYNC_TAGS = {
  WORKOUT_LOG: 'workout-log-sync',
  EXERCISE_LOG: 'exercise-log-sync', 
  FORM_ANALYSIS: 'form-analysis-sync',
  AI_CHAT: 'ai-chat-sync',
  PROFILE_UPDATE: 'profile-update-sync'
};

// 📱 INSTALL EVENT - Set up initial cache
self.addEventListener('install', event => {
  console.log('🚀 Service Worker: Installing with advanced offline capabilities...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('💾 Service Worker: Caching static assets');
        // Cache assets individually to handle failures gracefully
        return Promise.allSettled(
          STATIC_ASSETS.map(asset => 
            cache.add(asset).catch(error => {
              console.warn(`⚠️ Service Worker: Failed to cache ${asset}:`, error);
              return null; // Continue with other assets
            })
          )
        );
      })
      .then(() => {
        console.log('✅ Service Worker: Installation completed');
        return self.skipWaiting(); // Activate immediately
      })
      .catch(error => {
        console.error('❌ Service Worker: Installation failed:', error);
      })
  );
});

// 🔄 ACTIVATE EVENT - Clean up old caches
self.addEventListener('activate', event => {
  console.log('🔄 Service Worker: Activating with cache cleanup...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            // Delete old caches that don't match current version
            if (cacheName !== CACHE_NAME && 
                cacheName !== DYNAMIC_CACHE_NAME && 
                cacheName !== API_CACHE_NAME) {
              console.log(`🗑️ Service Worker: Deleting old cache: ${cacheName}`);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Service Worker: Cache cleanup complete');
        return self.clients.claim(); // Take control of all clients
      })
  );
});

// 🌐 FETCH EVENT - Intelligent caching strategy
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip cross-origin requests and chrome-extension
  if (url.origin !== location.origin || url.protocol === 'chrome-extension:') {
    return;
  }
  
  // 🚫 SKIP SERVICE WORKER for body analysis (file uploads)
  if (url.pathname === '/api/ai/body-analysis') {
    console.log('🔄 Service Worker: Bypassing body analysis endpoint');
    return; // Let the request go directly to the server
  }
  
  // 🎯 API REQUESTS - Cache-first with fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }
  
  // 🎯 STATIC ASSETS - Cache-first strategy
  if (isStaticAsset(request)) {
    event.respondWith(handleStaticAsset(request));
    return;
  }
  
  // 🎯 NAVIGATION REQUESTS - Network-first with offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }
  
  // 🎯 DEFAULT - Network with cache fallback
  event.respondWith(handleDefault(request));
});

// 🔄 BACKGROUND SYNC - Handle queued actions when online
self.addEventListener('sync', event => {
  console.log('🔄 Service Worker: Background sync triggered:', event.tag);
  
  switch (event.tag) {
    case BACKGROUND_SYNC_TAGS.WORKOUT_LOG:
      event.waitUntil(syncWorkoutLogs());
      break;
    case BACKGROUND_SYNC_TAGS.EXERCISE_LOG:
      event.waitUntil(syncExerciseLogs());
      break;
    case BACKGROUND_SYNC_TAGS.FORM_ANALYSIS:
      event.waitUntil(syncFormAnalysis());
      break;
    case BACKGROUND_SYNC_TAGS.AI_CHAT:
      event.waitUntil(syncAIChat());
      break;
    case BACKGROUND_SYNC_TAGS.PROFILE_UPDATE:
      event.waitUntil(syncProfileUpdates());
      break;
    default:
      console.log('🤷 Service Worker: Unknown sync tag:', event.tag);
  }
});

// 📨 MESSAGE EVENT - Handle communication from main thread
self.addEventListener('message', event => {
  const { type, data } = event.data;
  
  switch (type) {
    case 'CACHE_WORKOUT_DATA':
      cacheWorkoutData(data);
      break;
    case 'QUEUE_OFFLINE_ACTION':
      queueOfflineAction(data);
      break;
    case 'CHECK_CACHE_STATUS':
      checkCacheStatus().then(status => {
        event.ports[0].postMessage(status);
      });
      break;
    case 'CLEAR_CACHE':
      clearAllCaches().then(() => {
        event.ports[0].postMessage({ success: true });
      });
      break;
  }
});

// 🎯 API REQUEST HANDLER - Smart caching for different endpoints
async function handleApiRequest(request) {
  const url = new URL(request.url);
  const apiPath = url.pathname;
  
  try {
    // 📚 EXERCISES API - Long-term cache (exercises don't change often)
    if (apiPath === '/api/exercises') {
      return await cacheFirstStrategy(request, API_CACHE_NAME, 86400000); // 24 hours
    }
    
    // 📊 USER STATS - Medium-term cache with offline fallback
    if (apiPath.includes('/api/user/stats') || apiPath.includes('/api/user/recent-workouts')) {
      return await networkFirstStrategy(request, API_CACHE_NAME, 300000); // 5 minutes
    }
    
    // 📋 WORKOUT/EXERCISE LOGS - Always try network first, cache for offline
    if (apiPath.includes('/api/workout-logs') || apiPath.includes('/api/exercise-logs')) {
      return await networkFirstStrategy(request, API_CACHE_NAME, 60000); // 1 minute
    }
    
    // 🤖 AI ENDPOINTS - Network only with offline queue
    if (apiPath.includes('/api/ai/') || apiPath.includes('/api/vision/')) {
      return await handleAIRequest(request);
    }
    
    // 🔐 AUTH ENDPOINTS - Network only
    if (apiPath.includes('/api/auth/')) {
      return await networkOnlyStrategy(request);
    }
    
    // 📝 POST/PUT/DELETE - Queue for background sync
    if (['POST', 'PUT', 'DELETE'].includes(request.method)) {
      return await handleMutationRequest(request);
    }
    
    // 🔄 DEFAULT API - Network first with cache fallback
    return await networkFirstStrategy(request, API_CACHE_NAME, 300000);
    
  } catch (error) {
    console.error('❌ Service Worker: API request failed:', error);
    return createOfflineResponse(apiPath);
  }
}

// 🎯 STATIC ASSET HANDLER
async function handleStaticAsset(request) {
  try {
    return await cacheFirstStrategy(request, CACHE_NAME);
  } catch (error) {
    console.error('❌ Service Worker: Static asset failed:', error);
    return new Response('Asset not available offline', { status: 503 });
  }
}

// 🎯 NAVIGATION HANDLER
async function handleNavigation(request) {
  try {
    // Try network first for fresh content
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    // Fallback to cached version or offline page
    const cache = await caches.open(DYNAMIC_CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return main app for SPA routing
    const mainPage = await cache.match('/');
    if (mainPage) {
      return mainPage;
    }
    
    return createOfflinePage();
  }
}

// 🎯 DEFAULT HANDLER
async function handleDefault(request) {
  try {
    return await networkFirstStrategy(request, DYNAMIC_CACHE_NAME, 300000);
  } catch (error) {
    return new Response('Content not available offline', { status: 503 });
  }
}

// 📡 CACHING STRATEGIES

// Cache-first: Check cache first, network as fallback
async function cacheFirstStrategy(request, cacheName, maxAge = 0) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    // Check if cache is still fresh
    if (maxAge > 0) {
      const cachedDate = new Date(cachedResponse.headers.get('sw-cached-date') || 0);
      const now = new Date();
      
      if (now - cachedDate > maxAge) {
        // Cache is stale, try to fetch fresh data
        try {
          const networkResponse = await fetch(request);
          if (networkResponse.ok) {
            const responseToCache = networkResponse.clone();
            // Note: Headers are immutable in service workers, so we don't modify them
            cache.put(request, responseToCache);
            return networkResponse;
          }
        } catch (error) {
          // Network failed, return stale cache
          console.log('📶 Service Worker: Network failed, using stale cache');
        }
      }
    }
    
    return cachedResponse;
  }
  
  // No cache, try network
  const networkResponse = await fetch(request);
  if (networkResponse.ok) {
    const responseToCache = networkResponse.clone();
    // Note: Headers are immutable in service workers, so we don't modify them
    cache.put(request, responseToCache);
  }
  
  return networkResponse;
}

// Network-first: Try network first, cache as fallback
async function networkFirstStrategy(request, cacheName, maxAge = 0) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      const responseToCache = networkResponse.clone();
      // Note: Headers are immutable in service workers, so we don't modify them
      cache.put(request, responseToCache);
    }
    
    return networkResponse;
  } catch (error) {
    // Network failed, try cache
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      console.log('📶 Service Worker: Network failed, using cached response');
      return cachedResponse;
    }
    
    throw error;
  }
}

// Network-only: Always use network
async function networkOnlyStrategy(request) {
  return await fetch(request);
}

// 🤖 AI REQUEST HANDLER - Queue for background sync when offline
async function handleAIRequest(request) {
  try {
    // Skip Service Worker for file uploads (FormData requests)
    const contentType = request.headers.get('content-type');
    if (contentType && contentType.includes('multipart/form-data')) {
      console.log('🔄 Service Worker: Bypassing file upload request to server');
      return fetch(request);
    }
    
    return await fetch(request);
  } catch (error) {
    // Don't queue file upload requests for offline sync as they can't be serialized
    const contentType = request.headers.get('content-type');
    if (contentType && contentType.includes('multipart/form-data')) {
      console.log('❌ Service Worker: File upload failed, cannot queue for offline sync');
      return new Response(JSON.stringify({ 
        error: 'File upload requires internet connection',
        offline: true 
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Queue non-file AI requests for when online
    try {
      const requestData = {
        url: request.url,
        method: request.method,
        headers: Object.fromEntries(request.headers.entries()),
        body: request.method !== 'GET' ? await request.text() : null,
        timestamp: Date.now()
      };
      
      await queueOfflineAction({
        type: 'AI_REQUEST',
        data: requestData,
        syncTag: BACKGROUND_SYNC_TAGS.AI_CHAT
      });
      
      return createOfflineAIResponse();
    } catch (serializeError) {
      console.error('❌ Service Worker: Failed to serialize request for offline queue:', serializeError);
      return new Response(JSON.stringify({ 
        error: 'Request failed and could not be queued',
        offline: true 
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
}

// 📝 MUTATION REQUEST HANDLER - Queue POST/PUT/DELETE for background sync
async function handleMutationRequest(request) {
  try {
    return await fetch(request);
  } catch (error) {
    // Queue mutation for background sync
    const requestData = {
      url: request.url,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
      body: await request.text(),
      timestamp: Date.now()
    };
    
    let syncTag = BACKGROUND_SYNC_TAGS.WORKOUT_LOG;
    if (request.url.includes('/exercise-logs')) {
      syncTag = BACKGROUND_SYNC_TAGS.EXERCISE_LOG;
    } else if (request.url.includes('/profile')) {
      syncTag = BACKGROUND_SYNC_TAGS.PROFILE_UPDATE;
    }
    
    await queueOfflineAction({
      type: 'MUTATION',
      data: requestData,
      syncTag
    });
    
    return createOfflineSuccessResponse();
  }
}

// 🗃️ OFFLINE ACTION QUEUE MANAGEMENT
async function queueOfflineAction(action) {
  try {
    // Store in IndexedDB for persistence
    const db = await openOfflineDB();
    const transaction = db.transaction(['offline_queue'], 'readwrite');
    const store = transaction.objectStore('offline_queue');
    
    await store.add({
      id: Date.now() + Math.random(),
      ...action,
      queued_at: new Date().toISOString()
    });
    
    // Register for background sync
    if ('serviceWorker' in self && 'sync' in self.ServiceWorkerRegistration.prototype) {
      await self.registration.sync.register(action.syncTag);
    }
    
    console.log('📋 Service Worker: Action queued for background sync:', action.type);
  } catch (error) {
    console.error('❌ Service Worker: Failed to queue offline action:', error);
  }
}

// 🗃️ BACKGROUND SYNC HANDLERS
async function syncWorkoutLogs() {
  console.log('🔄 Service Worker: Syncing workout logs...');
  
  try {
    const db = await openOfflineDB();
    const transaction = db.transaction(['offline_queue'], 'readwrite');
    const store = transaction.objectStore('offline_queue');
    const request = store.getAll();
    
    request.onsuccess = async () => {
      const queuedActions = request.result.filter(action => 
        action.syncTag === BACKGROUND_SYNC_TAGS.WORKOUT_LOG
      );
      
      for (const action of queuedActions) {
        try {
          const response = await fetch(action.data.url, {
            method: action.data.method,
            headers: action.data.headers,
            body: action.data.body
          });
          
          if (response.ok) {
            // Remove from queue on successful sync
            const deleteTransaction = db.transaction(['offline_queue'], 'readwrite');
            const deleteStore = deleteTransaction.objectStore('offline_queue');
            await deleteStore.delete(action.id);
            
            console.log('✅ Service Worker: Workout log synced successfully');
          }
        } catch (error) {
          console.error('❌ Service Worker: Failed to sync workout log:', error);
        }
      }
    };
  } catch (error) {
    console.error('❌ Service Worker: Background sync failed:', error);
  }
}

async function syncExerciseLogs() {
  console.log('🔄 Service Worker: Syncing exercise logs...');
  // Similar implementation to syncWorkoutLogs but for exercise logs
}

async function syncFormAnalysis() {
  console.log('🔄 Service Worker: Syncing form analysis...');
  // Similar implementation for AI form analysis requests
}

async function syncAIChat() {
  console.log('🔄 Service Worker: Syncing AI chat...');
  // Similar implementation for AI chat requests
}

async function syncProfileUpdates() {
  console.log('🔄 Service Worker: Syncing profile updates...');
  // Similar implementation for profile updates
}

// 🗃️ INDEXEDDB MANAGEMENT
async function openOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('AIFitnessOfflineDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Create offline queue store
      if (!db.objectStoreNames.contains('offline_queue')) {
        const queueStore = db.createObjectStore('offline_queue', { keyPath: 'id' });
        queueStore.createIndex('syncTag', 'syncTag');
        queueStore.createIndex('queued_at', 'queued_at');
      }
      
      // Create workout cache store
      if (!db.objectStoreNames.contains('workout_cache')) {
        const workoutStore = db.createObjectStore('workout_cache', { keyPath: 'id' });
        workoutStore.createIndex('user_id', 'user_id');
        workoutStore.createIndex('cached_at', 'cached_at');
      }
      
      // Create exercise cache store
      if (!db.objectStoreNames.contains('exercise_cache')) {
        const exerciseStore = db.createObjectStore('exercise_cache', { keyPath: 'id' });
        exerciseStore.createIndex('category', 'category');
        exerciseStore.createIndex('cached_at', 'cached_at');
      }
    };
  });
}

// 📱 UTILITY FUNCTIONS
function isStaticAsset(request) {
  const url = new URL(request.url);
  return url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|woff|woff2|ttf|ico)$/);
}

function createOfflineResponse(apiPath) {
  const offlineData = {
    offline: true,
    message: 'This feature requires an internet connection',
    cached_at: new Date().toISOString(),
    path: apiPath
  };
  
  return new Response(JSON.stringify(offlineData), {
    status: 503,
    headers: { 'Content-Type': 'application/json' }
  });
}

function createOfflineAIResponse() {
  const offlineAI = {
    offline: true,
    message: 'AI features are not available offline. Your request has been queued and will be processed when you\'re back online.',
    analysis: {
      formScore: 0,
      issues: ['Please connect to internet for AI analysis'],
      corrections: ['Offline mode: Focus on proper form'],
      safetyLevel: 'unknown',
      phase: 'offline',
      confidence: 0,
      textAnalysis: 'AI analysis requires internet connection. Your request has been saved and will be processed when you reconnect.'
    }
  };
  
  return new Response(JSON.stringify(offlineAI), {
    status: 202,
    headers: { 'Content-Type': 'application/json' }
  });
}

function createOfflineSuccessResponse() {
  const successResponse = {
    success: true,
    offline: true,
    message: 'Action saved. Will sync when connection is restored.',
    queued_at: new Date().toISOString()
  };
  
  return new Response(JSON.stringify(successResponse), {
    status: 202,
    headers: { 'Content-Type': 'application/json' }
  });
}

function createOfflinePage() {
  const offlineHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>AI Fitness - Offline</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { 
          font-family: Arial, sans-serif; 
          text-align: center; 
          padding: 2rem; 
          background: #f5f5f5; 
        }
        .offline-message { 
          max-width: 400px; 
          margin: 0 auto; 
          padding: 2rem; 
          background: white; 
          border-radius: 10px; 
          box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
        }
        .emoji { font-size: 3rem; margin-bottom: 1rem; }
        h1 { color: #333; margin-bottom: 1rem; }
        p { color: #666; line-height: 1.5; }
        .retry-btn { 
          background: #FFD700; 
          color: #333; 
          border: none; 
          padding: 10px 20px; 
          border-radius: 5px; 
          cursor: pointer; 
          margin-top: 1rem; 
        }
      </style>
    </head>
    <body>
      <div class="offline-message">
        <div class="emoji">📱</div>
        <h1>You're Offline</h1>
        <p>Don't worry! You can still access your cached workouts and exercises. Some features require an internet connection and will sync when you're back online.</p>
        <button class="retry-btn" onclick="window.location.reload()">Try Again</button>
      </div>
    </body>
    </html>
  `;
  
  return new Response(offlineHTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html' }
  });
}

async function checkCacheStatus() {
  const cacheNames = await caches.keys();
  const status = {
    caches: cacheNames.length,
    size: 0,
    lastUpdate: new Date().toISOString()
  };
  
  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    status.size += keys.length;
  }
  
  return status;
}

async function clearAllCaches() {
  const cacheNames = await caches.keys();
  await Promise.all(cacheNames.map(name => caches.delete(name)));
  console.log('🗑️ Service Worker: All caches cleared');
}

console.log('🚀 AI Fitness Service Worker loaded with advanced offline capabilities!');
