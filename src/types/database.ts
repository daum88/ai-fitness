// Database types and interfaces for AI Fitness App

export interface WorkoutStats {
  workouts_completed: number;
  streak_count: number;
  pr_count: number;
  rest_compliance: number;
  sleep_compliance: number;
  avg_sleep_duration: number;
  avg_sleep_quality: number;
}

export interface WorkoutLog {
  id: string;
  name: string;
  date: string;
  duration: number;
  exercises_completed: number;
  total_exercises: number;
  calories_burned?: number;
  notes?: string;
}

export interface AICoachFormData {
  goal: string;
  training_style: string;
  muscle_groups: string[];
  equipment: string[];
  days_per_week: number;
  session_duration: number;
  experience_level: string;
  injuries: string;
  preferences: string;
  preferred_days: string[];
}

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
  rest_time: number;
  order?: number;
  instructions?: string;
  equipment?: string[];
  muscle_groups?: string[];
  isCustom?: boolean;
}

export interface WorkoutDay {
  day: string;
  exercises: Exercise[];
}

export interface ScheduleDay {
  date: string;
  dayOfWeek: string;
  dayOfMonth: number;
  month: number;
  type: 'workout' | 'rest';
  workoutDay?: number;
  isToday?: boolean;
}

export interface ScheduleInfo {
  timeframe: string;
  totalWorkoutDays: number;
  totalRestDays: number;
}

export interface GeneratedWorkoutPlan {
  name: string;
  description: string;
  days: WorkoutDay[];
  monthlySchedule?: ScheduleDay[];
  scheduleInfo?: ScheduleInfo;
}

export interface PerformedExercise {
  id: string;
  name: string;
  sets: Array<{
    reps: number;
    weight: number;
    completed: boolean;
  }>;
}

export interface FormAnalysis {
  formScore: number;
  issues: string[];
  corrections: string[];
  safetyLevel: "safe" | "warning" | "danger";
  phase: "preparation" | "execution" | "recovery";
  confidence: number;
  textAnalysis: string;
  biomechanics: {
    kneeAngle: number;
    hipAngle: number;
    ankleAngle: number;
    shoulderAngle: number;
    spineAlignment: number;
    symmetryScore: number;
    stability: number;
  };
}

export interface SleepEntry {
  id: string;
  user_id: string;
  date: string;
  bedtime: string;
  wake_time: string;
  duration: number; // in hours
  quality: number; // 1-10 scale
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DiaryEntry {
  id: string;
  user_id: string;
  date: string;
  title: string;
  content: string;
  mood: number; // 1-10 scale
  energy_level: number; // 1-10 scale
  stress_level: number; // 1-10 scale
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface WellnessStats {
  avg_sleep_duration: number;
  avg_sleep_quality: number;
  avg_mood: number;
  avg_energy: number;
  avg_stress: number;
  total_diary_entries: number;
  streak_days: number;
}

// Calendar Integration Types
export type CalendarProvider = 'google' | 'apple' | 'outlook' | 'yahoo';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  reminder?: number; // minutes before
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    interval: number;
    until?: Date;
    daysOfWeek?: number[];
  };
}

export interface WorkoutPlan {
  id?: string;
  name: string;
  description: string;
  difficulty?: string;
  duration?: number;
  estimatedDuration?: number;
  exercises?: Exercise[];
  days?: WorkoutDay[];
  scheduledDays?: string[];
  is_ai_generated?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WorkoutSession {
  id: string;
  workout_plan_id: string;
  scheduled_time: Date;
  completed_time?: Date;
  duration?: number; // minutes
  exercises_completed?: PerformedExercise[];
  notes?: string;
  calendar_event_id?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'skipped';
}
