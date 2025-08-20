import { Timestamp, FieldValue } from 'firebase/firestore';

// Base types - These should be used across the application
// -------------------------------------------------------

// Type for any field that can be a timestamp
export type FirestoreTimestamp = Timestamp | Date | string | FieldValue | null;

export interface UserProfile {
  name: string;
  email: string;
  profile: {
    age?: number;
    height?: number;
    weight?: number;
    fitnessLevel?: string;
    primaryGoal?: string;
  };
  stats: {
    workoutsCompleted: number;
    streakCount: number;
    prCount: number;
    sleepCompliance: number;
    avgSleepDuration: number;
    avgSleepQuality: number;
  };
  uid?: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface WorkoutPlan {
  id?: string;
  userId: string;
  name: string;
  description: string;
  
  // Either days or exercises must be provided
  days?: WorkoutDay[];
  exercises?: Exercise[];
  
  // Metadata
  difficulty?: string;
  estimatedDuration?: number;
  daysPerWeek?: number;
  scheduledDays?: string[];
  isPublic?: boolean;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface WorkoutDay {
  name: string;
  day?: string;
  exercises: Exercise[];
}

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number | string;
  weight?: number;
  rest_time: number;
  instructions?: string;
  equipment?: string[];
  muscle_groups?: string[];
}

export interface WorkoutLog {
  id?: string;
  userId: string;
  planId?: string;
  name: string;
  description?: string;
  date: FirestoreTimestamp;
  duration: number;
  exercises: PerformedExercise[];
  exercisesCount: number;
  completedAt: FirestoreTimestamp;
}

export interface PerformedExercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
  duration?: number;
}

export interface SleepEntry {
  id?: string;
  userId: string;
  date: FirestoreTimestamp;
  duration: number;     // hours of sleep
  quality: number;      // 1-10 scale
  notes?: string;
  bedtime?: string;     // time string or timestamp
  wakeTime?: string;    // time string or timestamp
  
  // Legacy compatibility fields - don't use in new code
  hours?: number;       // alias for duration
  wake_time?: string;   // alias for wakeTime
  bedtime_str?: string; // alias for bedtime
}

export interface DiaryEntry {
  id?: string;
  userId: string;
  date: FirestoreTimestamp;
  title?: string;
  content: string;
  mood: number;       // 1-10 scale 
  stress: number;     // 1-10 scale
  energy: number;     // 1-10 scale
  
  // Legacy compatibility fields - don't use in new code
  energy_level?: number;  // alias for energy
  stress_level?: number;  // alias for stress
}

// Firebase specific helpers
// ------------------------

export function convertTimestamps<T>(obj: T): T {
  if (!obj) return obj;
  
  if (obj instanceof Timestamp) {
    return obj as unknown as T;
  }
  
  if (typeof obj !== 'object') {
    return obj;
  }
  
  const result = { ...obj } as any;
  
  // Convert each field recursively
  Object.keys(obj as object).forEach(key => {
    const value = (obj as any)[key];
    
    if (value instanceof Timestamp) {
      // Convert Timestamp to ISO string for consistent handling
      result[key] = value.toDate().toISOString();
    } else if (value && typeof value === 'object') {
      // Recursively convert nested objects
      result[key] = convertTimestamps(value);
    }
  });
  
  return result as T;
}
