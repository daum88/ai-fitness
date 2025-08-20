import { 
  collection, 
  doc, 
  addDoc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc,
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
  increment
} from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';

export interface WorkoutPlan {
  id?: string;
  userId: string;
  name: string;
  description: string;
  exercises: any[];
  difficulty?: string;
  estimatedDuration?: number;
  isPublic?: boolean;
  createdAt: any;
  updatedAt: any;
  // Compatibility fields for components expecting different structure
  days?: any[];   // For components expecting days structure
  daysPerWeek?: number;  // For scheduling
  scheduledDays?: string[];  // For scheduling
}

export interface WorkoutLog {
  id?: string;
  userId: string;
  planId?: string;
  name: string;
  date: any;
  duration: number;
  exercises: any[];
  exercisesCount: number;
  completedAt: any;
}

export interface SleepEntry {
  id?: string;
  userId: string;
  date: any;
  duration: number;    // hours of sleep
  quality: number;     // 1-10 scale
  notes?: string;
  bedtime?: string;
  wakeTime?: string;
  // For compatibility with existing components
  hours?: number;      // alias for duration
  wake_time?: string;  // alias for wakeTime
  bedtime_str?: string; // formatted bedtime
}

export interface DiaryEntry {
  id?: string;
  userId: string;
  date: any;
  title?: string;
  content: string;
  mood: number;      // 1-10 scale
  stress: number;    // 1-10 scale
  energy: number;    // 1-10 scale
  // Aliases for compatibility with existing components
  energy_level?: number;   // alias for energy
  stress_level?: number;   // alias for stress
}

export interface UserStats {
  userId: string;
  workouts_completed: number;
  streak_count: number;
  pr_count: number;
  rest_compliance: number;
  sleep_compliance: number;
  avg_sleep_duration: number;
  avg_sleep_quality: number;
  totalExercises: number;
  averageWorkoutDuration: number;
  personalRecords: { [key: string]: any };
  lastUpdated: any;
}

export class FirebaseApiService {
  
  private isDemo = isDemoMode;

  constructor() {
    console.log('🔥 FirebaseApiService initialized:', this.isDemo ? 'Demo Mode' : 'Firebase Mode');
  }

  // 🏋️ Workout Plans
  async createWorkoutPlan(userId: string, planData: Omit<WorkoutPlan, 'userId' | 'createdAt' | 'updatedAt'>) {
    if (this.isDemo) {
      console.log('📝 Demo: Creating workout plan');
      return `plan-${Date.now()}`;
    }

    try {
      const docRef = await addDoc(collection(db, 'workoutPlans'), {
        ...planData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating workout plan:', error);
      throw error;
    }
  }

  async getUserWorkoutPlans(userId: string) {
    if (this.isDemo) {
      console.log('📋 Demo: Getting workout plans');
      return [
        {
          id: 'plan-1',
          name: 'Full Body Strength',
          description: 'Complete strength training workout',
          exercises: [
            { name: 'Push-ups', sets: 3, reps: 12, type: 'strength' },
            { name: 'Squats', sets: 3, reps: 15, type: 'strength' },
            { name: 'Pull-ups', sets: 3, reps: 8, type: 'strength' }
          ],
          difficulty: 'Intermediate',
          estimatedDuration: 45,
          scheduledDays: ['Monday', 'Wednesday', 'Friday'],
          days: [
            { 
              dayName: 'Monday',
              exercises: [
                { name: 'Push-ups', sets: 3, reps: 12, type: 'strength' },
                { name: 'Squats', sets: 3, reps: 15, type: 'strength' }
              ]
            },
            { 
              dayName: 'Wednesday',
              exercises: [
                { name: 'Pull-ups', sets: 3, reps: 8, type: 'strength' },
                { name: 'Lunges', sets: 3, reps: 10, type: 'strength' }
              ]
            },
            { 
              dayName: 'Friday',
              exercises: [
                { name: 'Bench Press', sets: 3, reps: 10, type: 'strength' },
                { name: 'Deadlifts', sets: 3, reps: 8, type: 'strength' }
              ]
            }
          ]
        },
        {
          id: 'plan-2', 
          name: 'HIIT Cardio Blast',
          description: 'High intensity interval training',
          exercises: [
            { name: 'Burpees', sets: 4, reps: 10, type: 'cardio' },
            { name: 'Mountain Climbers', sets: 4, reps: 20, type: 'cardio' },
            { name: 'Jump Squats', sets: 4, reps: 15, type: 'cardio' }
          ],
          difficulty: 'Advanced',
          estimatedDuration: 30,
          scheduledDays: ['Tuesday', 'Thursday', 'Saturday'],
          days: [
            { 
              dayName: 'Tuesday',
              exercises: [
                { name: 'Burpees', sets: 4, reps: 10, type: 'cardio' },
                { name: 'High Knees', sets: 4, reps: 30, type: 'cardio' }
              ]
            },
            { 
              dayName: 'Thursday',
              exercises: [
                { name: 'Mountain Climbers', sets: 4, reps: 20, type: 'cardio' },
                { name: 'Jump Squats', sets: 4, reps: 15, type: 'cardio' }
              ]
            },
            { 
              dayName: 'Saturday',
              exercises: [
                { name: 'Sprints', sets: 6, reps: 30, type: 'cardio' },
                { name: 'Box Jumps', sets: 4, reps: 12, type: 'cardio' }
              ]
            }
          ]
        }
      ];
    }

    try {
      const q = query(
        collection(db, 'workoutPlans'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WorkoutPlan[];
    } catch (error) {
      console.error('Error getting workout plans:', error);
      throw error;
    }
  }

  async deleteWorkoutPlan(planId: string) {
    try {
      await deleteDoc(doc(db, 'workoutPlans', planId));
      console.log('🗑️ Workout plan deleted:', planId);
    } catch (error) {
      console.error('Error deleting workout plan:', error);
      throw error;
    }
  }

  async getWorkoutPlan(planId: string) {
    try {
      const docSnap = await getDoc(doc(db, 'workoutPlans', planId));
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as WorkoutPlan;
      }
      return null;
    } catch (error) {
      console.error('Error getting workout plan:', error);
      throw error;
    }
  }

  // 📝 Workout Logs
  async logWorkout(userId: string, workoutData: Omit<WorkoutLog, 'userId' | 'completedAt'>) {
    try {
      const docRef = await addDoc(collection(db, 'workoutLogs'), {
        ...workoutData,
        userId,
        exercisesCount: workoutData.exercises?.length || 0,
        completedAt: serverTimestamp(),
        date: workoutData.date || serverTimestamp()
      });
      
      // Update user stats
      await this.updateUserStatsAfterWorkout(userId, workoutData);
      
      return docRef.id;
    } catch (error) {
      console.error('Error logging workout:', error);
      throw error;
    }
  }

  async getRecentWorkouts(userId: string, limitCount: number = 5) {
    if (this.isDemo) {
      console.log('🏋️ Demo: Getting recent workouts - returning empty array');
      return [];
    }

    try {
      const q = query(
        collection(db, 'workoutLogs'),
        where('userId', '==', userId),
        limit(limitCount)
      );
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          // Convert Firestore timestamps to strings for compatibility
          date: data.date?.toDate?.()?.toISOString() || data.date,
          created_at: data.completedAt?.toDate?.()?.toISOString() || data.completedAt,
          duration_minutes: data.duration,
          exercises_count: data.exercisesCount
        };
      });
    } catch (error) {
      console.error('Error getting recent workouts:', error);
      throw error;
    }
  }

  // 📊 User Statistics
  async updateUserStatsAfterWorkout(userId: string, workoutData: any) {
    try {
      const statsRef = doc(db, 'userStats', userId);
      const statsDoc = await getDoc(statsRef);
      
      if (statsDoc.exists()) {
        // Update existing stats
        await updateDoc(statsRef, {
          workouts_completed: increment(1),
          totalExercises: increment(workoutData.exercises?.length || 0),
          lastUpdated: serverTimestamp()
        });
        
        // Calculate new average duration
        const currentStats = statsDoc.data();
        const newAvgDuration = (
          (currentStats.averageWorkoutDuration * currentStats.workouts_completed) + 
          workoutData.duration
        ) / (currentStats.workouts_completed + 1);
        
        await updateDoc(statsRef, {
          averageWorkoutDuration: newAvgDuration
        });
      } else {
        // Create new stats document
        const newStats: UserStats = {
          userId,
          workouts_completed: 1,
          streak_count: 1,
          pr_count: 0,
          rest_compliance: 0,
          sleep_compliance: 0,
          avg_sleep_duration: 0,
          avg_sleep_quality: 0,
          totalExercises: workoutData.exercises?.length || 0,
          averageWorkoutDuration: workoutData.duration,
          personalRecords: {},
          lastUpdated: serverTimestamp()
        };
        
        await setDoc(statsRef, newStats);
      }
    } catch (error) {
      console.error('Error updating user stats:', error);
      throw error;
    }
  }

  async getUserStats(userId: string) {
    if (this.isDemo) {
      console.log('📊 Demo: Getting user stats - returning default stats');
      return {
        workouts_completed: 0,
        streak_count: 0,
        pr_count: 0,
        rest_compliance: 0,
        sleep_compliance: 0,
        avg_sleep_duration: 0,
        avg_sleep_quality: 0
      };
    }

    try {
      const statsDoc = await getDoc(doc(db, 'userStats', userId));
      if (statsDoc.exists()) {
        return statsDoc.data() as UserStats;
      } else {
        // Return default stats if none exist
        return {
          workouts_completed: 0,
          streak_count: 0,
          pr_count: 0,
          rest_compliance: 0,
          sleep_compliance: 0,
          avg_sleep_duration: 0,
          avg_sleep_quality: 0
        };
      }
    } catch (error) {
      console.error('Error getting user stats:', error);
      throw error;
    }
  }

  // 😴 Sleep Tracking
  async logSleepEntry(userId: string, sleepData: Omit<SleepEntry, 'userId'>) {
    try {
      // Handle aliases and format standardization
      const entry = {
        ...sleepData,
        userId,
        // Ensure duration field is set (might come as hours)
        duration: sleepData.duration || sleepData.hours || 0,
        // Add hours as alias for duration for compatibility
        hours: sleepData.duration || sleepData.hours || 0,
        // Ensure date is set
        date: sleepData.date || serverTimestamp(),
        // Set wake time and bedtime from any provided format
        wakeTime: sleepData.wakeTime || sleepData.wake_time || null,
        wake_time: sleepData.wakeTime || sleepData.wake_time || null,
        // Add other fields
        notes: sleepData.notes || ''
      };
      
      const docRef = await addDoc(collection(db, 'sleepEntries'), entry);
      
      // Update sleep stats
      await this.updateSleepStats(userId);
      
      return docRef.id;
    } catch (error) {
      console.error('Error logging sleep entry:', error);
      throw error;
    }
  }

  async getSleepEntries(userId: string, days = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      // Simplified query without the date filter to avoid index requirement
      const q = query(
        collection(db, 'sleepEntries'),
        where('userId', '==', userId)
        // Removed date filter to avoid index requirement
        // where('date', '>=', Timestamp.fromDate(cutoffDate))
      );
      
      const snapshot = await getDocs(q);
      
      // Filter the date client-side instead
      const entries = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id,
          ...data,
          // Add compatibility aliases
          hours: data.duration || data.hours || 0,
          wake_time: data.wakeTime || data.wake_time || null 
        };
      }) as SleepEntry[];
      
      return entries.filter(entry => {
        const entryDate = entry.date instanceof Timestamp 
          ? entry.date.toDate() 
          : new Date(entry.date);
        return entryDate >= cutoffDate;
      });
    } catch (error: any) {
      // Check for missing index error
      if (error.code === 'failed-precondition' && error.message?.includes('index')) {
        console.warn('⚠️ Firebase index required for sleep entries. Returning empty array.');
        console.log('📌 Create the index in Firebase console if needed.');
        return []; // Return empty array instead of throwing
      }
      
      console.error('Error getting sleep entries:', error);
      return []; // Return empty array on error
    }
  }
  
  // 📓 Diary Entries
  async logDiaryEntry(userId: string, diaryData: Omit<DiaryEntry, 'userId'>) {
    try {
      // Standardize format
      const entry = {
        ...diaryData,
        userId,
        date: diaryData.date || serverTimestamp(),
        // Ensure all required fields are present
        mood: diaryData.mood || 5,
        stress: diaryData.stress || diaryData.stress_level || 5,
        energy: diaryData.energy || diaryData.energy_level || 5,
        // Add compatibility aliases
        energy_level: diaryData.energy || diaryData.energy_level || 5,
        stress_level: diaryData.stress || diaryData.stress_level || 5
      };
      
      const docRef = await addDoc(collection(db, 'diaryEntries'), entry);
      return docRef.id;
    } catch (error) {
      console.error('Error logging diary entry:', error);
      throw error;
    }
  }
  
  async getDiaryEntries(userId: string, days = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      // Simplified query without the date filter to avoid index requirement
      const q = query(
        collection(db, 'diaryEntries'),
        where('userId', '==', userId)
      );
      
      const snapshot = await getDocs(q);
      
      // Filter the date client-side instead
      const entries = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id,
          ...data,
          // Add compatibility aliases
          energy_level: data.energy || data.energy_level || 5,
          stress_level: data.stress || data.stress_level || 5
        };
      }) as DiaryEntry[];
      
      return entries.filter(entry => {
        const entryDate = entry.date instanceof Timestamp 
          ? entry.date.toDate() 
          : new Date(entry.date);
        return entryDate >= cutoffDate;
      });
    } catch (error) {
      console.error('Error getting diary entries:', error);
      throw error;
    }
  }

  private async updateSleepStats(userId: string) {
    try {
      const sleepEntries = await this.getSleepEntries(userId, 30);
      
      if (sleepEntries.length === 0) return;
      
      const avgDuration = sleepEntries.reduce((sum, entry) => sum + entry.duration, 0) / sleepEntries.length;
      const avgQuality = sleepEntries.reduce((sum, entry) => sum + entry.quality, 0) / sleepEntries.length;
      const compliance = (sleepEntries.filter(entry => entry.quality >= 7).length / sleepEntries.length) * 100;
      
      const statsRef = doc(db, 'userStats', userId);
      await updateDoc(statsRef, {
        avg_sleep_duration: avgDuration,
        avg_sleep_quality: avgQuality,
        sleep_compliance: compliance,
        lastUpdated: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating sleep stats:', error);
    }
  }

  // 🔄 Real-time Subscriptions
  subscribeToUserStats(userId: string, callback: (stats: any) => void) {
    const statsRef = doc(db, 'userStats', userId);
    return onSnapshot(statsRef, (doc) => {
      if (doc.exists()) {
        callback(doc.data());
      } else {
        // Return default stats if document doesn't exist
        callback({
          workouts_completed: 0,
          streak_count: 0,
          pr_count: 0,
          rest_compliance: 0,
          sleep_compliance: 0,
          avg_sleep_duration: 0,
          avg_sleep_quality: 0
        });
      }
    });
  }

  subscribeToRecentWorkouts(userId: string, callback: (workouts: any[]) => void) {
    const q = query(
      collection(db, 'workoutLogs'),
      where('userId', '==', userId),
      limit(10)
    );
    
    return onSnapshot(q, (snapshot) => {
      const workouts = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          // Convert Firestore timestamps to strings for compatibility
          date: data.date?.toDate?.()?.toISOString() || data.date,
          created_at: data.completedAt?.toDate?.()?.toISOString() || data.completedAt,
          duration_minutes: data.duration,
          exercises_count: data.exercisesCount
        };
      });
      callback(workouts);
    });
  }

  // 🔧 Auth-related methods (for compatibility with existing code)
  async login(email: string, password: string) {
    throw new Error('Use FirebaseAuthContext login method instead');
  }

  async getUserProfile() {
    throw new Error('Use FirebaseAuthContext userProfile instead');
  }

  async updateProfile(data: any) {
    throw new Error('Use FirebaseAuthContext updateUserProfile method instead');
  }
}

export const firebaseApi = new FirebaseApiService();
