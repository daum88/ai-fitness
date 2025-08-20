import sqlite3 from 'sqlite3';
import { promisify } from 'util';

export class Database {
  private db: sqlite3.Database;

  constructor(dbPath: string) {
    this.db = new sqlite3.Database(dbPath);
  }

  async init() {
    await this.initTables();
  }

  private async initTables() {
    const run = promisify(this.db.run.bind(this.db));
    
    // Users table
    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        avatar TEXT,
        age INTEGER,
        height INTEGER,
        weight INTEGER,
        gender TEXT CHECK(gender IN ('male', 'female', 'other')),
        fitness_level TEXT CHECK(fitness_level IN ('beginner', 'intermediate', 'advanced')),
        primary_goal TEXT CHECK(primary_goal IN ('weight_loss', 'muscle_gain', 'strength', 'endurance', 'general_fitness')),
        available_equipment TEXT,
        workout_frequency INTEGER,
        session_duration INTEGER,
        injuries_limitations TEXT,
        preferred_workout_time TEXT CHECK(preferred_workout_time IN ('morning', 'afternoon', 'evening')),
        activity_level TEXT CHECK(activity_level IN ('sedentary', 'lightly_active', 'moderately_active', 'very_active')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Workout Plans table
    await run(`
      CREATE TABLE IF NOT EXISTS workout_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Exercises table
    await run(`
      CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        sets INTEGER NOT NULL,
        reps INTEGER NOT NULL,
        weight REAL NOT NULL,
        rest_time INTEGER NOT NULL,
        exercise_order INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (plan_id) REFERENCES workout_plans (id) ON DELETE CASCADE
      )
    `);

    // Workout Logs table
    await run(`
      CREATE TABLE IF NOT EXISTS workout_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        plan_id INTEGER,
        date DATETIME NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (plan_id) REFERENCES workout_plans (id) ON DELETE SET NULL
      )
    `);

    // Exercise Logs table
    await run(`
      CREATE TABLE IF NOT EXISTS exercise_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        log_id INTEGER NOT NULL,
        exercise_id INTEGER,
        exercise_name TEXT NOT NULL,
        sets_done INTEGER NOT NULL,
        reps_done INTEGER NOT NULL,
        weight_done REAL NOT NULL,
        duration INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (log_id) REFERENCES workout_logs (id) ON DELETE CASCADE,
        FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
      )
    `);

    // Migration: Add exercise_name column if it doesn't exist
    await this.migrateExerciseLogsTable();

    // AI Requests table
    await run(`
      CREATE TABLE IF NOT EXISTS ai_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        input_data TEXT NOT NULL,
        output_data TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // User Preferences table
    await run(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE NOT NULL,
        units TEXT DEFAULT 'lbs',
        theme TEXT DEFAULT 'light',
        target_sleep_duration INTEGER DEFAULT 480,
        sleep_reminder_time TEXT,
        sleep_tracking_enabled BOOLEAN DEFAULT 1,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Sleep logs table
    await run(`
      CREATE TABLE IF NOT EXISTS sleep_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date DATE NOT NULL,
        sleep_duration INTEGER NOT NULL,
        sleep_quality TEXT CHECK(sleep_quality IN ('poor', 'fair', 'good', 'excellent')) NOT NULL,
        bedtime TEXT,
        wake_time TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        UNIQUE(user_id, date)
      )
    `);

    // Rest day logs table
    await run(`
      CREATE TABLE IF NOT EXISTS rest_day_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date DATE NOT NULL,
        type TEXT CHECK(type IN ('scheduled', 'recovery', 'sick', 'other')) NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        UNIQUE(user_id, date)
      )
    `);

    // Exercise Library table (for suggested exercises)
    await run(`
      CREATE TABLE IF NOT EXISTS exercise_library (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        muscle_group TEXT NOT NULL,
        equipment TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        type TEXT NOT NULL,
        video_url TEXT,
        description TEXT,
        form_tips TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(name, muscle_group)
      )
    `);

    // Body Composition Tracking table
    await run(`
      CREATE TABLE IF NOT EXISTS body_composition (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date DATE NOT NULL,
        weight REAL,
        body_fat_percentage REAL,
        muscle_mass REAL,
        chest_measurement REAL,
        waist_measurement REAL,
        hips_measurement REAL,
        arm_measurement REAL,
        thigh_measurement REAL,
        notes TEXT,
        progress_photo_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Achievements table
    await run(`
      CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        category TEXT NOT NULL,
        condition_type TEXT NOT NULL,
        condition_value TEXT NOT NULL,
        points INTEGER DEFAULT 0
      )
    `);

    // User Achievements table
    await run(`
      CREATE TABLE IF NOT EXISTS user_achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        achievement_id INTEGER NOT NULL,
        earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (achievement_id) REFERENCES achievements (id) ON DELETE CASCADE,
        UNIQUE(user_id, achievement_id)
      )
    `);

    // Injury Prevention & Alerts table
    await run(`
      CREATE TABLE IF NOT EXISTS injury_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        alert_type TEXT NOT NULL,
        severity TEXT CHECK(severity IN ('low', 'medium', 'high')) NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        exercise_name TEXT,
        recommendation TEXT,
        is_acknowledged BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Workout Streaks table
    await run(`
      CREATE TABLE IF NOT EXISTS workout_streaks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE,
        current_streak INTEGER DEFAULT 1,
        longest_streak INTEGER DEFAULT 1,
        is_active BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Add migration for new user profile columns
    await this.migrateUserProfile();
    
    // Seed initial data
    await this.seedAchievements();
    await this.seedExerciseLibrary();
  }

  async get(query: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      this.db.get(query, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  async all(query: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async run(query: string, params: any[] = []): Promise<{ lastID: number; changes: number }> {
    return new Promise((resolve, reject) => {
      this.db.run(query, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }

  // Get exercise library
  async getExerciseLibrary(filters?: {
    muscle_group?: string;
    equipment?: string;
    difficulty?: string;
    type?: string;
  }): Promise<any[]> {
    let query = 'SELECT * FROM exercise_library';
    let params: any[] = [];
    
    if (filters) {
      const conditions = [];
      if (filters.muscle_group) {
        conditions.push('muscle_group = ?');
        params.push(filters.muscle_group);
      }
      if (filters.equipment) {
        conditions.push('equipment = ?');
        params.push(filters.equipment);
      }
      if (filters.difficulty) {
        conditions.push('difficulty = ?');
        params.push(filters.difficulty);
      }
      if (filters.type) {
        conditions.push('type = ?');
        params.push(filters.type);
      }
      
      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }
    }
    
    query += ' ORDER BY muscle_group, name';
    
    return await this.all(query, params);
  }

  // Delete workout plan
  async deleteWorkoutPlan(id: string, userId: number): Promise<void> {
    // First delete all exercises for this plan
    await this.run('DELETE FROM exercises WHERE plan_id = ?', [id]);
    
    // Then delete the plan itself
    await this.run('DELETE FROM workout_plans WHERE id = ? AND user_id = ?', [id, userId]);
  }

  // Create freestyle workout log (without a plan)
  async createFreestyleWorkoutLog(userId: number, notes: string): Promise<string> {
    const result = await this.run(`
      INSERT INTO workout_logs (user_id, plan_id, date, notes)
      VALUES (?, NULL, datetime('now'), ?)
    `, [userId, notes]);
    
    return result.lastID.toString();
  }

  // Create exercise log for freestyle workouts
  async createExerciseLog(logId: string, exerciseData: {
    exercise_id?: string | null;
    exercise_name: string;
    sets_completed: number;
    reps_completed: number;
    weight_used: number;
    duration?: number;
  }): Promise<string> {
    const result = await this.run(`
      INSERT INTO exercise_logs (log_id, exercise_id, exercise_name, sets_done, reps_done, weight_done, duration)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      logId,
      exerciseData.exercise_id || null,
      exerciseData.exercise_name,
      exerciseData.sets_completed,
      exerciseData.reps_completed,
      exerciseData.weight_used,
      exerciseData.duration || 0
    ]);
    
    return result.lastID.toString();
  }

  private async migrateExerciseLogsTable() {
    const run = promisify(this.db.run.bind(this.db));
    
    try {
      // Check if exercise_name column exists
      const tableInfo = await this.all("PRAGMA table_info(exercise_logs)");
      const hasExerciseName = tableInfo.some((col: any) => col.name === 'exercise_name');
      const exerciseIdColumn = tableInfo.find((col: any) => col.name === 'exercise_id');
      
      if (!hasExerciseName || (exerciseIdColumn && exerciseIdColumn.notnull === 1)) {
        // Need to recreate the table with proper schema
        await run(`
          CREATE TABLE IF NOT EXISTS exercise_logs_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            log_id INTEGER NOT NULL,
            exercise_id INTEGER,
            exercise_name TEXT NOT NULL,
            sets_done INTEGER NOT NULL,
            reps_done INTEGER NOT NULL,
            weight_done REAL NOT NULL,
            duration INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (log_id) REFERENCES workout_logs (id) ON DELETE CASCADE,
            FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
          )
        `);
        
        // Copy existing data, adding exercise_name from exercises table
        await run(`
          INSERT INTO exercise_logs_new (id, log_id, exercise_id, exercise_name, sets_done, reps_done, weight_done, duration, created_at)
          SELECT el.id, el.log_id, el.exercise_id, COALESCE(e.name, 'Unknown Exercise'), el.sets_done, el.reps_done, el.weight_done, el.duration, el.created_at
          FROM exercise_logs el
          LEFT JOIN exercises e ON el.exercise_id = e.id
        `);
        
        // Replace the old table
        await run('DROP TABLE exercise_logs');
        await run('ALTER TABLE exercise_logs_new RENAME TO exercise_logs');
      }
    } catch (error) {
      console.error('Migration error:', error);
      // If migration fails, we'll just continue with the existing table
    }
  }

  private async migrateUserProfile() {
    const run = promisify(this.db.run.bind(this.db));
    
    // Check if new columns exist, if not add them
    const columns = [
      'age INTEGER',
      'height INTEGER',
      'weight INTEGER',
      'gender TEXT CHECK(gender IN (\'male\', \'female\', \'other\'))',
      'fitness_level TEXT CHECK(fitness_level IN (\'beginner\', \'intermediate\', \'advanced\'))',
      'primary_goal TEXT CHECK(primary_goal IN (\'weight_loss\', \'muscle_gain\', \'strength\', \'endurance\', \'general_fitness\'))',
      'available_equipment TEXT',
      'workout_frequency INTEGER',
      'session_duration INTEGER',
      'injuries_limitations TEXT',
      'preferred_workout_time TEXT CHECK(preferred_workout_time IN (\'morning\', \'afternoon\', \'evening\'))',
      'activity_level TEXT CHECK(activity_level IN (\'sedentary\', \'lightly_active\', \'moderately_active\', \'very_active\'))'
    ];

    for (const column of columns) {
      try {
        await run(`ALTER TABLE users ADD COLUMN ${column}`);
        console.log(`Added column: ${column.split(' ')[0]}`);
      } catch (error: any) {
        // Column likely already exists, ignore error
        console.log(`Column ${column.split(' ')[0]} already exists or error: ${error?.message || 'Unknown error'}`);
      }
    }
  }

  // Seed initial achievements
  private async seedAchievements() {
    const achievements = [
      {
        name: 'First Workout',
        description: 'Complete your very first workout',
        icon: '🏋️',
        category: 'milestones',
        condition_type: 'workout_count',
        condition_value: '1',
        points: 10
      },
      {
        name: 'Week Warrior',
        description: 'Complete 7 workouts',
        icon: '💪',
        category: 'milestones',
        condition_type: 'workout_count',
        condition_value: '7',
        points: 25
      },
      {
        name: 'Consistency King',
        description: 'Maintain a 7-day workout streak',
        icon: '🔥',
        category: 'streaks',
        condition_type: 'workout_streak',
        condition_value: '7',
        points: 50
      },
      {
        name: 'Century Club',
        description: 'Complete 100 workouts',
        icon: '🎯',
        category: 'milestones',
        condition_type: 'workout_count',
        condition_value: '100',
        points: 100
      },
      {
        name: 'Squatter',
        description: 'Squat your body weight',
        icon: '🦵',
        category: 'strength',
        condition_type: 'exercise_weight',
        condition_value: 'squat_bodyweight',
        points: 75
      },
      {
        name: 'Bench Beast',
        description: 'Bench press your body weight',
        icon: '💪',
        category: 'strength',
        condition_type: 'exercise_weight',
        condition_value: 'bench_bodyweight',
        points: 75
      },
      {
        name: 'Deadlift Destroyer',
        description: 'Deadlift 1.5x your body weight',
        icon: '⚡',
        category: 'strength',
        condition_type: 'exercise_weight',
        condition_value: 'deadlift_1.5x_bodyweight',
        points: 100
      },
      {
        name: 'Monthly Maven',
        description: 'Work out consistently for 30 days',
        icon: '📅',
        category: 'streaks',
        condition_type: 'workout_streak',
        condition_value: '30',
        points: 150
      }
    ];

    for (const achievement of achievements) {
      try {
        await this.run(`
          INSERT OR IGNORE INTO achievements (name, description, icon, category, condition_type, condition_value, points)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          achievement.name,
          achievement.description,
          achievement.icon,
          achievement.category,
          achievement.condition_type,
          achievement.condition_value,
          achievement.points
        ]);
      } catch (error) {
        console.log(`Achievement ${achievement.name} already exists or error:`, error);
      }
    }
  }

  // Seed exercise library with video URLs
  private async seedExerciseLibrary() {
    const exercises = [
      {
        name: 'Push-ups',
        muscle_group: 'chest',
        equipment: 'bodyweight',
        difficulty: 'beginner',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/IODxDxX7oi4',
        description: 'A fundamental upper body exercise that targets chest, shoulders, and triceps',
        form_tips: 'Keep your body in a straight line, lower until chest nearly touches floor, push up explosively'
      },
      {
        name: 'Squats',
        muscle_group: 'legs',
        equipment: 'bodyweight',
        difficulty: 'beginner',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/YaXPRqUwItQ',
        description: 'King of all exercises, targets quads, glutes, and core',
        form_tips: 'Feet shoulder-width apart, sit back like sitting in a chair, knees track over toes'
      },
      {
        name: 'Pull-ups',
        muscle_group: 'back',
        equipment: 'pull-up bar',
        difficulty: 'intermediate',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/eGo4IYlbE5g',
        description: 'Ultimate upper body pulling exercise for back and biceps',
        form_tips: 'Hang with arms fully extended, pull up until chin clears bar, control the descent'
      },
      {
        name: 'Deadlifts',
        muscle_group: 'back',
        equipment: 'barbell',
        difficulty: 'intermediate',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/ytGaGIn3SjE',
        description: 'Powerful posterior chain exercise working hamstrings, glutes, and back',
        form_tips: 'Keep bar close to body, chest up, drive through heels, hips forward at top'
      },
      {
        name: 'Bench Press',
        muscle_group: 'chest',
        equipment: 'barbell',
        difficulty: 'intermediate',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/rT7DgCr-3pg',
        description: 'Classic chest building exercise',
        form_tips: 'Retract shoulder blades, lower bar to chest, press up explosively'
      },
      {
        name: 'Overhead Press',
        muscle_group: 'shoulders',
        equipment: 'barbell',
        difficulty: 'intermediate',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/2yjwXTZQDDI',
        description: 'Builds strong shoulders and core stability',
        form_tips: 'Core tight, press straight up, bar path over shoulders'
      },
      {
        name: 'Lunges',
        muscle_group: 'legs',
        equipment: 'bodyweight',
        difficulty: 'beginner',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/QOVaHwm-Q6U',
        description: 'Unilateral leg exercise for strength and balance',
        form_tips: 'Step forward, lower back knee toward ground, push off front heel'
      },
      {
        name: 'Plank',
        muscle_group: 'core',
        equipment: 'bodyweight',
        difficulty: 'beginner',
        type: 'isometric',
        video_url: 'https://www.youtube.com/embed/ASdvN_XEl_c',
        description: 'Core strengthening isometric hold',
        form_tips: 'Straight line from head to heels, engage core, breathe normally'
      },
      {
        name: 'Dumbbell Rows',
        muscle_group: 'back',
        equipment: 'dumbbells',
        difficulty: 'beginner',
        type: 'compound',
        video_url: 'https://www.youtube.com/embed/roCP6wCXPqo',
        description: 'Builds back strength and improves posture',
        form_tips: 'Hinge at hips, pull elbow back, squeeze shoulder blade'
      },
      {
        name: 'Burpees',
        muscle_group: 'full_body',
        equipment: 'bodyweight',
        difficulty: 'advanced',
        type: 'cardio',
        video_url: 'https://www.youtube.com/embed/TU8QYVW0gDU',
        description: 'Full body explosive movement for conditioning',
        form_tips: 'Smooth transition between movements, maintain good push-up form'
      }
    ];

    for (const exercise of exercises) {
      try {
        await this.run(`
          INSERT OR IGNORE INTO exercise_library (name, muscle_group, equipment, difficulty, type, video_url, description, form_tips)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          exercise.name,
          exercise.muscle_group,
          exercise.equipment,
          exercise.difficulty,
          exercise.type,
          exercise.video_url,
          exercise.description,
          exercise.form_tips
        ]);
      } catch (error) {
        console.log(`Exercise ${exercise.name} already exists or error:`, error);
      }
    }
  }

  close() {
    this.db.close();
  }
}

export default Database;
