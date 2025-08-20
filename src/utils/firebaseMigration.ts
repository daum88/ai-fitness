/**
 * Firebase Data Migration Utility
 * 
 * This script migrates data from SQLite to Firebase Firestore
 * Run this after setting up your Firebase project
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

// Import your Firebase config here
const firebaseConfig = {
  // Add your Firebase config
  apiKey: "your-api-key-here",
  authDomain: "ai-fitness-portfolio.firebaseapp.com",
  projectId: "ai-fitness-portfolio",
  storageBucket: "ai-fitness-portfolio.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdefghijklmnop"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// SQLite data interfaces
interface SQLiteUser {
  id: number;
  email: string;
  name: string;
  age: number | null;
  height: number | null;
  weight: number | null;
  fitness_level: string;
  primary_goal: string;
}

interface SQLiteWorkoutLog {
  id: number;
  user_id: number;
  name: string;
  date: string;
  duration_minutes: number;
  exercises_count: number;
  created_at: string;
}

interface SQLiteWorkoutPlan {
  id: number;
  user_id: number;
  name: string;
  description: string;
  exercises: string;
  created_at: string;
}

// SQLite data (you would fetch this from your actual SQLite database)
const sqliteData = {
  users: [
    {
      id: 1,
      email: 'mattiasdaum@gmail.com',
      name: 'Mattias Daum',
      age: null,
      height: null,
      weight: null,
      fitness_level: '',
      primary_goal: ''
    }
    // Add more users from your SQLite database
  ] as SQLiteUser[],
  
  workout_logs: [
    // Add your workout logs here
    // {
    //   id: 1,
    //   user_id: 1,
    //   name: 'Morning Workout',
    //   date: '2025-01-01',
    //   duration_minutes: 45,
    //   exercises_count: 5,
    //   created_at: '2025-01-01T10:00:00Z'
    // }
  ] as SQLiteWorkoutLog[],
  
  workout_plans: [
    // Add your workout plans here
    // {
    //   id: 1,
    //   user_id: 1,
    //   name: 'Full Body Beginner',
    //   description: 'A complete workout for beginners',
    //   exercises: '[]',
    //   created_at: '2025-01-01T09:00:00Z'
    // }
  ] as SQLiteWorkoutPlan[]
};

interface MigrationResult {
  success: boolean;
  message: string;
  usersCreated: number;
  workoutLogsMigrated: number;
  workoutPlansMigrated: number;
  errors: string[];
}

class FirebaseMigrationService {
  private userIdMapping: { [sqliteId: number]: string } = {};
  private errors: string[] = [];

  async migrateData(): Promise<MigrationResult> {
    console.log('🚀 Starting Firebase migration...');
    
    try {
      // Step 1: Migrate users and create Firebase Auth accounts
      const usersCreated = await this.migrateUsers();
      
      // Step 2: Migrate workout logs
      const workoutLogsMigrated = await this.migrateWorkoutLogs();
      
      // Step 3: Migrate workout plans
      const workoutPlansMigrated = await this.migrateWorkoutPlans();
      
      console.log('✅ Migration completed successfully!');
      
      return {
        success: true,
        message: 'Data migration completed successfully',
        usersCreated,
        workoutLogsMigrated,
        workoutPlansMigrated,
        errors: this.errors
      };
      
    } catch (error) {
      console.error('❌ Migration failed:', error);
      
      return {
        success: false,
        message: `Migration failed: ${error}`,
        usersCreated: 0,
        workoutLogsMigrated: 0,
        workoutPlansMigrated: 0,
        errors: this.errors
      };
    }
  }

  private async migrateUsers(): Promise<number> {
    console.log('👥 Migrating users...');
    let usersCreated = 0;

    for (const sqliteUser of sqliteData.users) {
      try {
        // Create Firebase Auth user (with temporary password)
        const tempPassword = 'TempPassword123!';
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          sqliteUser.email,
          tempPassword
        );
        
        const firebaseUser = userCredential.user;
        
        // Update display name
        await updateProfile(firebaseUser, {
          displayName: sqliteUser.name
        });
        
        // Store the mapping for later use
        this.userIdMapping[sqliteUser.id] = firebaseUser.uid;
        
        // Create Firestore user document
        const userProfile = {
          name: sqliteUser.name,
          email: sqliteUser.email,
          profile: {
            age: sqliteUser.age,
            height: sqliteUser.height,
            weight: sqliteUser.weight,
            fitnessLevel: sqliteUser.fitness_level || '',
            primaryGoal: sqliteUser.primary_goal || ''
          },
          stats: {
            workoutsCompleted: 0,
            streakCount: 0,
            prCount: 0,
            sleepCompliance: 0,
            avgSleepDuration: 0,
            avgSleepQuality: 0
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          // Keep reference to SQLite ID for debugging
          migrationMeta: {
            sqliteId: sqliteUser.id,
            migratedAt: serverTimestamp(),
            tempPassword: tempPassword // Store temp password for user reference
          }
        };
        
        await setDoc(doc(db, 'users', firebaseUser.uid), userProfile);
        
        console.log(`✅ User migrated: ${sqliteUser.email} -> ${firebaseUser.uid}`);
        usersCreated++;
        
      } catch (error) {
        const errorMsg = `Failed to migrate user ${sqliteUser.email}: ${error}`;
        console.error(errorMsg);
        this.errors.push(errorMsg);
      }
    }
    
    console.log(`👥 Users migration complete: ${usersCreated} users created`);
    return usersCreated;
  }

  private async migrateWorkoutLogs(): Promise<number> {
    console.log('🏋️ Migrating workout logs...');
    let workoutLogsMigrated = 0;

    for (const sqliteLog of sqliteData.workout_logs) {
      try {
        const firebaseUserId = this.userIdMapping[sqliteLog.user_id];
        if (!firebaseUserId) {
          throw new Error(`No Firebase user found for SQLite user ID ${sqliteLog.user_id}`);
        }

        const workoutLog = {
          userId: firebaseUserId,
          name: sqliteLog.name,
          duration: sqliteLog.duration_minutes,
          exercisesCount: sqliteLog.exercises_count,
          exercises: [], // Empty for now, could be populated if you have exercise details
          date: new Date(sqliteLog.date),
          completedAt: new Date(sqliteLog.created_at),
          migrationMeta: {
            sqliteId: sqliteLog.id,
            migratedAt: serverTimestamp()
          }
        };

        // Create workout log document
        const workoutRef = doc(collection(db, 'workoutLogs'));
        await setDoc(workoutRef, workoutLog);

        console.log(`✅ Workout log migrated: ${sqliteLog.name} (${workoutRef.id})`);
        workoutLogsMigrated++;

      } catch (error) {
        const errorMsg = `Failed to migrate workout log ${sqliteLog.id}: ${error}`;
        console.error(errorMsg);
        this.errors.push(errorMsg);
      }
    }

    console.log(`🏋️ Workout logs migration complete: ${workoutLogsMigrated} logs migrated`);
    return workoutLogsMigrated;
  }

  private async migrateWorkoutPlans(): Promise<number> {
    console.log('📋 Migrating workout plans...');
    let workoutPlansMigrated = 0;

    for (const sqlitePlan of sqliteData.workout_plans) {
      try {
        const firebaseUserId = this.userIdMapping[sqlitePlan.user_id];
        if (!firebaseUserId) {
          throw new Error(`No Firebase user found for SQLite user ID ${sqlitePlan.user_id}`);
        }

        const workoutPlan = {
          userId: firebaseUserId,
          name: sqlitePlan.name,
          description: sqlitePlan.description,
          exercises: JSON.parse(sqlitePlan.exercises || '[]'),
          difficulty: 'beginner', // Default value
          estimatedDuration: 45, // Default value
          isPublic: false,
          createdAt: new Date(sqlitePlan.created_at),
          updatedAt: serverTimestamp(),
          migrationMeta: {
            sqliteId: sqlitePlan.id,
            migratedAt: serverTimestamp()
          }
        };

        // Create workout plan document
        const planRef = doc(collection(db, 'workoutPlans'));
        await setDoc(planRef, workoutPlan);

        console.log(`✅ Workout plan migrated: ${sqlitePlan.name} (${planRef.id})`);
        workoutPlansMigrated++;

      } catch (error) {
        const errorMsg = `Failed to migrate workout plan ${sqlitePlan.id}: ${error}`;
        console.error(errorMsg);
        this.errors.push(errorMsg);
      }
    }

    console.log(`📋 Workout plans migration complete: ${workoutPlansMigrated} plans migrated`);
    return workoutPlansMigrated;
  }

  // Helper method to update user stats based on migrated workout logs
  async updateUserStats(): Promise<void> {
    console.log('📊 Updating user statistics...');
    
    for (const [sqliteUserId, firebaseUserId] of Object.entries(this.userIdMapping)) {
      try {
        // Count workouts for this user
        const userWorkouts = sqliteData.workout_logs.filter(
          log => log.user_id === parseInt(sqliteUserId)
        );
        
        if (userWorkouts.length > 0) {
          const userStats = {
            userId: firebaseUserId,
            workouts_completed: userWorkouts.length,
            streak_count: 1, // Would need more complex logic to calculate actual streak
            pr_count: 0,
            rest_compliance: 0,
            sleep_compliance: 0,
            avg_sleep_duration: 0,
            avg_sleep_quality: 0,
            totalExercises: userWorkouts.reduce((sum, w) => sum + w.exercises_count, 0),
            averageWorkoutDuration: userWorkouts.reduce((sum, w) => sum + w.duration_minutes, 0) / userWorkouts.length,
            personalRecords: {},
            lastUpdated: serverTimestamp()
          };

          await setDoc(doc(db, 'userStats', firebaseUserId), userStats);
          console.log(`✅ Stats updated for user ${firebaseUserId}`);
        }
        
      } catch (error) {
        console.error(`Failed to update stats for user ${firebaseUserId}:`, error);
      }
    }
  }
}

// Export the migration service
export const migrationService = new FirebaseMigrationService();

// Example usage:
export async function runMigration() {
  try {
    const result = await migrationService.migrateData();
    
    if (result.success) {
      // Update user stats after migration
      await migrationService.updateUserStats();
    }
    
    return result;
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

// For manual testing/running
if (typeof window === 'undefined') {
  // This is running in Node.js, not the browser
  console.log('To run the migration:');
  console.log('1. Update the firebaseConfig with your actual values');
  console.log('2. Update the sqliteData with your actual SQLite data');
  console.log('3. Call runMigration()');
}
