const Database = require('better-sqlite3');
const path = require('path');

console.log('🗄️ Initializing database tables...');

const db = new Database('./fitlog.db');

// Create workout_logs table if it doesn't exist
const createWorkoutLogsTable = `
  CREATE TABLE IF NOT EXISTS workout_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    plan_id TEXT,
    date TEXT NOT NULL,
    duration_minutes INTEGER DEFAULT 0,
    exercises_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`;

// Create exercise_logs table if it doesn't exist
const createExerciseLogsTable = `
  CREATE TABLE IF NOT EXISTS exercise_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workout_log_id INTEGER NOT NULL,
    exercise_id TEXT NOT NULL,
    sets_done INTEGER DEFAULT 0,
    reps_done INTEGER DEFAULT 0,
    weight_done REAL DEFAULT 0,
    duration_seconds INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workout_log_id) REFERENCES workout_logs (id)
  )
`;

try {
  // Create tables
  db.exec(createWorkoutLogsTable);
  db.exec(createExerciseLogsTable);
  
  console.log('✅ Tables created successfully');
  
  // Check if we have users
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  console.log(`👤 Found ${userCount.count} users in database`);
  console.log('✅ Database tables ready for real user data');
  
} catch (error) {
  console.error('❌ Error initializing database:', error);
} finally {
  db.close();
  console.log('🏁 Database initialization complete');
}
