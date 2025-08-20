import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { FirebaseAuthProvider } from './contexts/FirebaseAuthContext';
import Layout from './components/layout/Layout';
import DemoAuth from './pages/auth/DemoAuth';
import GoogleAuthCallback from './pages/auth/GoogleAuthCallback';
import OutlookAuthCallback from './pages/auth/OutlookAuthCallback';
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
import SavedMealPlans from './pages/nutrition/SavedMealPlans';
import FoodScanner from './pages/nutrition/FoodScanner';
import NutritionTracking from './pages/nutrition/NutritionTracking';
import WorkoutNutrition from './pages/nutrition/WorkoutNutrition';
import FoodDatabase from './pages/nutrition/FoodDatabase';
import FoodLogger from './pages/nutrition/FoodLogger';
import NetworkStatusIndicator from './components/ui/NetworkStatusIndicator';
import { offlineManager } from './services/offlineManager';
import './App.css';

const LocationTracker: React.FC = () => {
  const location = useLocation();
  
  useEffect(() => {
    console.log('🗺️ Route changed to:', location.pathname);
    console.log('🗺️ Location state:', location.state);
    console.log('🗺️ Location search:', location.search);
    console.log('🗺️ Full location object:', location);
    
    // Check if this is the problematic redirect
    if (location.pathname === '/dashboard' && 
        (location.state as any)?.from === '/ai-body-analysis') {
      console.log('🚨 FOUND THE REDIRECT! Dashboard navigation from ai-body-analysis');
    }
  }, [location]);
  
  return null;
};

function App() {
  console.log('🚀 App component rendering, current path:', window.location.pathname);
  
  // Initialize offline capabilities when app starts
  useEffect(() => {
    const initializeOffline = async () => {
      try {
        console.log('🚀 App: Initializing offline capabilities...');
        
        // Re-enable offline manager now that Safari is working
        await offlineManager.init();
        
        console.log('✅ App: Offline capabilities initialized');
      } catch (error) {
        console.error('❌ App: Failed to initialize offline capabilities:', error);
      }
    };
    
    initializeOffline();
  }, []);

  return (
    <FirebaseAuthProvider>
      <Router>
        <LocationTracker />
        <div className="App">
          {/* Network status indicator with online/offline state */}
          <NetworkStatusIndicator />
          <Routes>
            {/* Auth Routes */}
            <Route path="/auth" element={<DemoAuth />} />
            <Route path="/auth/google/callback" element={<GoogleAuthCallback />} />
            <Route path="/auth/outlook/callback" element={<OutlookAuthCallback />} />
            
            {/* Debug Route */}
            <Route path="/debug" element={<Debug />} />
            
            {/* Temporary direct route for body analysis to bypass Layout */}
            <Route path="/ai-body-analysis" element={
              <div style={{ background: '#000', color: '#fff', minHeight: '100vh' }}>
                <ErrorBoundary>
                  <div style={{ padding: '20px' }}>
                    <h1>🔬 DIRECT BODY ANALYSIS ROUTE</h1>
                    <p>This bypasses Layout completely</p>
                    <p>Current path: {window.location.pathname}</p>
                    <p>Timestamp: {new Date().toISOString()}</p>
                    <BodyAnalysis />
                  </div>
                </ErrorBoundary>
              </div>
            } />
            
            {/* Protected Routes with Layout */}
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="ai-coach" element={<AICoach />} />
              <Route path="ai-advanced" element={<AICoachPage />} />
              <Route path="benchmarks" element={<StrengthBenchmarksPage />} />
              <Route path="ai-chat" element={<AIChat />} />
              <Route path="ai-form-coach" element={<AIFormCoachAdvanced />} />
              
              {/* Debug route to test routing */}
              <Route path="test-route" element={
                <div style={{ padding: '20px', color: 'white', background: '#000' }}>
                  <h1>🧪 TEST ROUTE WORKS!</h1>
                  <p>Path: {window.location.pathname}</p>
                </div>
              } />
              
              <Route path="ai-body-analysis-old" element={
                <ErrorBoundary>
                  <div style={{ padding: '20px', color: 'white', background: '#000' }}>
                    <h1>🔬 BODY ANALYSIS TEST ROUTE</h1>
                    <p>If you see this, the route is working!</p>
                    <p>Current path: {window.location.pathname}</p>
                    <p>Timestamp: {new Date().toISOString()}</p>
                    <BodyAnalysis />
                  </div>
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
              <Route path="nutrition/saved-meal-plans" element={<SavedMealPlans />} />
              <Route path="nutrition/food-scanner" element={<FoodScanner />} />
              <Route path="nutrition/tracking" element={<NutritionTracking />} />
              <Route path="nutrition/workout-nutrition" element={<WorkoutNutrition />} />
              <Route path="nutrition/food-database" element={<FoodDatabase />} />
              <Route path="nutrition/food-logger" element={<FoodLogger />} />
              <Route path="profile" element={<Profile />} />
              {/* Add other routes as needed */}
            </Route>
            
            {/* TEMPORARY: Comment out catch-all to test if this is the issue */}
            {/* <Route path="*" element={<Navigate to="/dashboard" replace />} /> */}
          </Routes>
        </div>
      </Router>
    </FirebaseAuthProvider>
  );
}

export default App;