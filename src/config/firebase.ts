// Firebase Configuration for AI Fitness App
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

// Check if we're in demo mode
const isDemoMode = import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key";

// Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "demo.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "demo-ai-fitness",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "demo.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:demo"
};

console.log('🔥 Firebase Config:', isDemoMode ? 'Demo Mode' : 'Production Mode');
console.log('📊 Project ID:', firebaseConfig.projectId);

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const functions = getFunctions(app);

// Setup persistence configuration options
export const persistenceSettings = {
  cacheSizeBytes: 50000000, // 50MB cache size
  experimentalAutoDetectLongPolling: true,
  experimentalForceLongPolling: true, // Better for mobile
};

// Connect to emulators in demo mode or when explicitly enabled
const useEmulators = isDemoMode || import.meta.env.VITE_USE_EMULATORS === 'true';

if (useEmulators && import.meta.env.DEV) {
  try {
    console.log('🔥 Connecting to Firebase emulators...');
    connectFirestoreEmulator(db, 'localhost', 8080);
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectFunctionsEmulator(functions, 'localhost', 5001);
    console.log('✅ Firebase emulators connected');
  } catch (error) {
    console.log('⚠️ Emulators already connected or not available');
  }
}

export default app;
export { isDemoMode };
