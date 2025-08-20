import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { FirebaseAuthProvider } from './contexts/FirebaseAuthContext';
import FirebaseLayout from './components/layout/FirebaseLayout';
import DemoAuth from './pages/auth/DemoAuth';
import Profile from './pages/Profile';
import Dashboard from './pages/Dashboard';
import Debug from './pages/Debug';
import AICoach from './pages/ai/AICoach';
import AICoachPage from './pages/AICoachPage';
import StrengthBenchmarksPage from './pages/StrengthBenchmarksPage';
import AIChat from './pages/ai/AIChat';
import AIFormCoachAdvanced from './pages/ai/AIFormCoachAdvanced';
import BodyAnalysis from './pages/ai/BodyAnalysis';
import ErrorBoundary from './components/ErrorBoundary';
import ExecuteWorkout from './pages/fitness/ExecuteWorkout';
import WorkoutPlans from './pages/fitness/WorkoutPlans';
import WorkoutPlanDetail from './pages/fitness/WorkoutPlanDetail';
import ExerciseLibrary from './pages/fitness/ExerciseLibrary';
import CreatePlan from './pages/fitness/CreatePlan';
import ExerciseDetail from './pages/fitness/ExerciseDetail';
import SleepWellness from './pages/wellness/SleepWellness';
import OfflineWorkoutLogger from './pages/fitness/OfflineWorkoutLogger';
import CalendarPage from './pages/fitness/CalendarPage';
import Nutrition from './pages/nutrition/Nutrition';
import MealPlanner from './pages/nutrition/MealPlanner';
import FoodScanner from './pages/nutrition/FoodScanner';
import NutritionTracking from './pages/nutrition/NutritionTracking';
import WorkoutNutrition from './pages/nutrition/WorkoutNutrition';
import FoodDatabase from './pages/nutrition/FoodDatabase';
import FoodLogger from './pages/nutrition/FoodLogger';
import NetworkStatusIndicator from './components/ui/NetworkStatusIndicator';
import { offlineManager } from './services/offlineManager';
import { isDemoMode, db } from './config/firebase';
import { enableIndexedDbPersistence } from 'firebase/firestore';
import './App.css';

function FirebaseApp() {
  console.log('🚀 FirebaseApp initialized:', isDemoMode ? 'Demo Mode' : 'Firebase Mode');
  
  // Initialize offline capabilities when app starts
  useEffect(() => {
    const initializeOffline = async () => {
      try {
        console.log('🚀 FirebaseApp: Initializing offline capabilities...');
        
        // Skip offline manager in demo mode or if Firebase errors occur
        if (!isDemoMode) {
          // Initialize offline manager for IndexedDB support
          await offlineManager.init();
          
          // Also initialize Firestore's native offline persistence
          try {
            // Enable Firestore persistence for offline support
            await enableIndexedDbPersistence(db).catch((err) => {
              if (err.code === 'failed-precondition') {
                // Multiple tabs open, persistence can only be enabled in one tab at a time
                console.warn('⚠️ Multiple tabs open, persistence can only be enabled in one tab at a time.');
              } else if (err.code === 'unimplemented') {
                // The current browser doesn't support all features required for persistence
                console.warn('⚠️ This browser does not support offline persistence.');
              }
              throw err;
            });
            
            // Also enable in our offline manager
            await offlineManager.enableFirestorePersistence();
            console.log('✅ FirebaseApp: Firestore offline persistence enabled');
          } catch (fbError: any) {
            console.warn('⚠️ FirebaseApp: Firestore persistence issue:', fbError?.code || fbError);
            // Non-critical, can continue even if this fails
          }
          
          // Setup event listeners for online/offline events
          window.addEventListener('online', () => {
            console.log('📶 Device came online, syncing data...');
            offlineManager.goFirestoreOnline();
          });
          
          window.addEventListener('offline', () => {
            console.log('📶 Device went offline, enabling offline mode...');
            offlineManager.goFirestoreOffline();
          });
        }
        
        console.log('✅ FirebaseApp: Offline capabilities initialized');
      } catch (error) {
        console.error('❌ FirebaseApp: Failed to initialize offline capabilities:', error);
      }
    };
    
    initializeOffline();
    
    // Clean up listeners on unmount
    return () => {
      window.removeEventListener('online', () => offlineManager.goFirestoreOnline());
      window.removeEventListener('offline', () => offlineManager.goFirestoreOffline());
    };
  }, []);

  return (
    <FirebaseAuthProvider>
      <Router>
        <div className="App">
          {/* Network status indicator with offline/sync status */}
          <NetworkStatusIndicator />
          <Routes>
            {/* Auth Route */}
            <Route path="/auth" element={<DemoAuth />} />
            
            {/* Debug Route */}
            <Route path="/debug" element={<Debug />} />
            
            {/* Protected Routes with Layout */}
            <Route path="/" element={<FirebaseLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="ai-coach" element={<AICoach />} />
              <Route path="ai-advanced" element={<AICoachPage />} />
              <Route path="benchmarks" element={<StrengthBenchmarksPage />} />
              <Route path="ai-chat" element={<AIChat />} />
              <Route path="ai-form-coach" element={<AIFormCoachAdvanced />} />
              <Route path="ai-body-analysis" element={
                <ErrorBoundary>
                  <BodyAnalysis />
                </ErrorBoundary>
              } />
              <Route path="workout-plans" element={<WorkoutPlans />} />
              <Route path="workout-plans/:id" element={<WorkoutPlanDetail />} />
              <Route path="exercise-library" element={<ExerciseLibrary />} />
              <Route path="exercise/:id" element={<ExerciseDetail />} />
              <Route path="create-plan" element={<CreatePlan />} />
              <Route path="create-workout" element={<CreatePlan />} />
              <Route path="execute-workout/:id" element={<ExecuteWorkout />} />
              <Route path="offline-workout" element={<OfflineWorkoutLogger />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="wellness" element={<SleepWellness />} />
              <Route path="nutrition" element={<Nutrition />} />
              <Route path="nutrition/meal-planner" element={<MealPlanner key={Date.now()} />} />
              <Route path="nutrition/food-scanner" element={<FoodScanner />} />
              <Route path="nutrition/tracking" element={<NutritionTracking />} />
              <Route path="nutrition/workout-nutrition" element={<WorkoutNutrition />} />
              <Route path="nutrition/food-database" element={<FoodDatabase />} />
              <Route path="nutrition/food-logger" element={<FoodLogger />} />
              <Route path="profile" element={<Profile />} />
              {/* Add other routes as needed */}
            </Route>
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </Router>
    </FirebaseAuthProvider>
  );
}

export default FirebaseApp;
