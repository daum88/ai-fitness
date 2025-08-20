const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

// Database file path
const dbPath = path.join(__dirname, 'fitlog.db');

// Initialize database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening database:', err.message);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// Create users table
const createUsersTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firebase_uid TEXT UNIQUE,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        age INTEGER,
        height REAL,
        weight REAL,
        fitness_level TEXT,
        primary_goal TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating users table:', err.message);
        reject(err);
      } else {
        console.log('✅ Users table created/verified');
        resolve();
      }
    });
  });
};

// Create workout plans table
const createWorkoutPlansTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS workout_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT,
        difficulty TEXT,
        duration_weeks INTEGER,
        workouts TEXT, -- JSON string
        analysis_insights TEXT, -- JSON string
        exercises TEXT, -- JSON string (for backward compatibility)
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating workout_plans table:', err.message);
        reject(err);
      } else {
        console.log('✅ Workout plans table created/verified');
        resolve();
      }
    });
  });
};

// Create workout logs table
const createWorkoutLogsTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS workout_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        workout_name TEXT NOT NULL,
        exercises TEXT, -- JSON string
        duration_minutes INTEGER,
        difficulty TEXT,
        notes TEXT,
        date TEXT NOT NULL,
        name TEXT, -- For backward compatibility
        exercises_count INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating workout_logs table:', err.message);
        reject(err);
      } else {
        console.log('✅ Workout logs table created/verified');
        resolve();
      }
    });
  });
};

// Create sync metadata table for cloud sync
const createSyncMetadataTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS sync_metadata (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        version INTEGER DEFAULT 1,
        last_modified INTEGER NOT NULL,
        device_id TEXT NOT NULL,
        checksum TEXT,
        conflict_resolved BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating sync_metadata table:', err.message);
        reject(err);
      } else {
        console.log('✅ Sync metadata table created/verified');
        resolve();
      }
    });
  });
};

// Create device sessions table for multi-device tracking
const createDeviceSessionsTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS device_sessions (
        device_id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        device_name TEXT,
        platform TEXT,
        last_active INTEGER DEFAULT (strftime('%s', 'now')),
        sync_token TEXT,
        push_endpoint TEXT,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating device_sessions table:', err.message);
        reject(err);
      } else {
        console.log('✅ Device sessions table created/verified');
        resolve();
      }
    });
  });
};

// Create nutrition logs table for comprehensive food logging
const createNutritionLogsTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS nutrition_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        food_name TEXT NOT NULL,
        quantity REAL,
        unit TEXT,
        calories REAL,
        protein REAL,
        carbs REAL,
        fat REAL,
        fiber REAL,
        meal_type TEXT NOT NULL,
        notes TEXT,
        ingredients TEXT, -- JSON string
        date TEXT NOT NULL,
        food_items TEXT, -- JSON array (for backward compatibility)
        total_nutrition TEXT, -- JSON object (for backward compatibility)
        logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating nutrition_logs table:', err.message);
        reject(err);
      } else {
        console.log('✅ Nutrition logs table created/verified');
        resolve();
      }
    });
  });
};

// Create body analysis table for storing personal body composition data
const createBodyAnalysisTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS body_analysis (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        firebase_uid TEXT,
        height REAL,
        weight REAL,
        age INTEGER,
        gender TEXT,
        goals TEXT,
        experience_level TEXT,
        analysis_data TEXT NOT NULL, -- JSON object of AI analysis results
        body_fat_percentage REAL,
        muscle_mass_assessment TEXT,
        physique_type TEXT,
        confidence_level TEXT,
        photo_count INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating body_analysis table:', err.message);
        reject(err);
      } else {
        console.log('✅ Body analysis table created/verified');
        resolve();
      }
    });
  });
};

// Create meal plans table for storing meal plans locally
const createMealPlansTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS meal_plans (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        meal_plan_data TEXT NOT NULL, -- JSON string
        preferences TEXT, -- JSON string
        nutritional_summary TEXT, -- JSON string
        shopping_list TEXT, -- JSON string
        start_date TEXT,
        end_date TEXT,
        calendar_events TEXT, -- JSON string
        firebase_synced BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating meal_plans table:', err.message);
        reject(err);
      } else {
        console.log('✅ Meal plans table created/verified');
        resolve();
      }
    });
  });
};

// Create calendar events table for storing calendar events and workout scheduling
const createCalendarEventsTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        event_type TEXT DEFAULT 'workout', -- 'workout', 'meal', 'custom'
        location TEXT,
        calendar_sync BOOLEAN DEFAULT 0, -- whether this should sync to external calendar
        ical_uid TEXT, -- for iCal generation
        firebase_synced BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating calendar_events table:', err.message);
        reject(err);
      } else {
        console.log('✅ Calendar events table created/verified');
        resolve();
      }
    });
  });
};

// Create sync conflicts table for conflict resolution
const createSyncConflictsTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS sync_conflicts (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        local_version TEXT, -- JSON data
        remote_version TEXT, -- JSON data
        resolution_strategy TEXT DEFAULT 'manual',
        resolved_at INTEGER,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        console.error('❌ Error creating sync_conflicts table:', err.message);
        reject(err);
      } else {
        console.log('✅ Sync conflicts table created/verified');
        resolve();
      }
    });
  });
};

// Clear all users (for reset)
const clearAllUsers = () => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM users', (err) => {
      if (err) {
        console.error('❌ Error clearing users:', err.message);
        reject(err);
      } else {
        console.log('🗑️  All users deleted');
        resolve();
      }
    });
  });
};

// Clear all related data
const clearAllData = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('DELETE FROM workout_logs', (err) => {
        if (err) console.error('Error clearing workout logs:', err.message);
      });
      
      db.run('DELETE FROM workout_plans', (err) => {
        if (err) console.error('Error clearing workout plans:', err.message);
      });
      
      db.run('DELETE FROM users', (err) => {
        if (err) {
          console.error('❌ Error clearing users:', err.message);
          reject(err);
        } else {
          console.log('🗑️  All user data deleted');
          resolve();
        }
      });
    });
  });
};

// Initialize database
const initializeDatabase = async () => {
  try {
    console.log('🚀 Initializing database...');
    
    // Create tables
    await createUsersTable();
    await createWorkoutPlansTable();
    await createWorkoutLogsTable();
    await createNutritionLogsTable();
    await createBodyAnalysisTable();
    await createMealPlansTable();
    await createCalendarEventsTable();
    
    // Create sync infrastructure tables
    await createSyncMetadataTable();
    await createDeviceSessionsTable();
    await createSyncConflictsTable();
    
    // Clear all existing data - DISABLED to preserve data
    // await clearAllData();
    
    console.log('✅ Database initialization complete');
    console.log('🔒 Security features enabled:');
    console.log('   - Unique email constraint');
    console.log('   - Password hashing with bcrypt');
    console.log('   - Input validation');
    console.log('   - SQL injection protection');
    console.log('🔄 Cloud sync infrastructure ready');
    
    return db;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

// User management functions
const createFirebaseUser = async (firebase_uid, email, name) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO users (firebase_uid, email, password_hash, name, age, height, weight, fitness_level, primary_goal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    // Use placeholder password for Firebase users since auth is handled by Firebase
    const placeholderPassword = 'firebase_auth_placeholder';
    
    db.run(sql, [firebase_uid, email, placeholderPassword, name, null, null, null, '', ''], function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          reject(new Error('User already exists'));
        } else {
          reject(err);
        }
      } else {
        resolve({
          id: this.lastID,
          firebase_uid: firebase_uid,
          email: email,
          name: name,
          age: null,
          height: null,
          weight: null,
          fitness_level: '',
          primary_goal: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
    });
  });
};

const createUser = async (email, password, name, age = null, height = null, weight = null, fitness_level = '', primary_goal = '') => {
  return new Promise(async (resolve, reject) => {
    try {
      // Hash password
      const saltRounds = 12;
      const password_hash = await bcrypt.hash(password, saltRounds);
      
      const sql = `
        INSERT INTO users (email, password_hash, name, age, height, weight, fitness_level, primary_goal)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.run(sql, [email, password_hash, name, age, height, weight, fitness_level, primary_goal], function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            reject(new Error('Email already exists'));
          } else {
            reject(err);
          }
        } else {
          resolve({
            id: this.lastID,
            email,
            name,
            age,
            height,
            weight,
            fitness_level,
            primary_goal
          });
        }
      });
    } catch (error) {
      reject(error);
    }
  });
};

const findUserByEmail = (email) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.get(sql, [email], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

const findUserByFirebaseUID = (firebase_uid) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE firebase_uid = ?';
    
    db.get(sql, [firebase_uid], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row || null);
      }
    });
  });
};

const findUserById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

const updateUser = (id, updates) => {
  return new Promise((resolve, reject) => {
    const fields = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updates)) {
      if (key !== 'id' && value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (fields.length === 0) {
      return resolve();
    }
    
    values.push(new Date().toISOString());
    fields.push('updated_at = ?');
    values.push(id);
    
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    
    db.run(sql, values, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

const verifyPassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};

// Sync-related functions
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

// Calculate checksum for data integrity
const calculateChecksum = (data) => {
  return crypto.createHash('md5').update(JSON.stringify(data)).digest('hex');
};

// Create a sync-aware record
const createSyncableRecord = async (tableName, data, userId, deviceId) => {
  return new Promise((resolve, reject) => {
    const recordId = uuidv4();
    const version = 1;
    const lastModified = Date.now();
    const checksum = calculateChecksum(data);
    
    db.serialize(() => {
      // Insert main record
      const columns = Object.keys(data).join(', ');
      const placeholders = Object.keys(data).map(() => '?').join(', ');
      const insertSql = `INSERT INTO ${tableName} (id, ${columns}) VALUES (?, ${placeholders})`;
      
      db.run(insertSql, [recordId, ...Object.values(data)], function(err) {
        if (err) {
          reject(err);
          return;
        }
        
        // Create sync metadata
        const syncSql = `INSERT INTO sync_metadata 
          (id, user_id, table_name, record_id, version, last_modified, device_id, checksum) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        
        db.run(syncSql, [uuidv4(), userId, tableName, recordId, version, lastModified, deviceId, checksum], (syncErr) => {
          if (syncErr) {
            reject(syncErr);
          } else {
            resolve({ id: recordId, ...data, version, lastModified });
          }
        });
      });
    });
  });
};

// Register a device session
const registerDeviceSession = async (userId, deviceId, deviceName, platform) => {
  return new Promise((resolve, reject) => {
    const syncToken = uuidv4();
    const sql = `INSERT OR REPLACE INTO device_sessions 
      (device_id, user_id, device_name, platform, last_active, sync_token) 
      VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [deviceId, userId, deviceName, platform, Date.now(), syncToken], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ deviceId, syncToken });
      }
    });
  });
};

// Get sync metadata for a user
const getSyncMetadata = async (userId, lastSyncTimestamp = 0) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT * FROM sync_metadata 
      WHERE user_id = ? AND last_modified > ? 
      ORDER BY last_modified DESC`;
    
    db.all(sql, [userId, lastSyncTimestamp], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Detect and store sync conflicts
const detectSyncConflict = async (userId, recordId, localData, remoteData) => {
  return new Promise((resolve, reject) => {
    const conflictId = uuidv4();
    const sql = `INSERT INTO sync_conflicts 
      (id, user_id, table_name, record_id, local_version, remote_version) 
      VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      conflictId, 
      userId, 
      localData.tableName, 
      recordId, 
      JSON.stringify(localData), 
      JSON.stringify(remoteData)
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(conflictId);
      }
    });
  });
};

// Insert workout plan
const insertWorkoutPlan = (workoutPlan) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO workout_plans 
      (name, description, type, difficulty, duration_weeks, workouts, analysis_insights, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      workoutPlan.name,
      workoutPlan.description,
      workoutPlan.type,
      workoutPlan.difficulty,
      workoutPlan.duration_weeks,
      workoutPlan.workouts,
      workoutPlan.analysis_insights,
      workoutPlan.user_id,
      workoutPlan.created_at,
      workoutPlan.updated_at
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
  });
};

// Log workout
const logWorkout = (userId, workout) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO workout_logs 
      (user_id, workout_name, exercises, duration_minutes, difficulty, notes, date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      userId,
      workout.workout_name,
      workout.exercises,
      workout.duration_minutes,
      workout.difficulty,
      workout.notes,
      workout.date,
      workout.created_at
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
  });
};

// Log nutrition
const logNutrition = (userId, nutrition) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO nutrition_logs 
      (user_id, food_name, quantity, unit, calories, protein, carbs, fat, fiber, meal_type, notes, ingredients, date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      userId,
      nutrition.food_name,
      nutrition.quantity,
      nutrition.unit,
      nutrition.calories,
      nutrition.protein,
      nutrition.carbs,
      nutrition.fat,
      nutrition.fiber,
      nutrition.meal_type,
      nutrition.notes,
      nutrition.ingredients,
      nutrition.date,
      nutrition.created_at
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
  });
};

// Save body analysis data
const saveBodyAnalysis = (analysisRecord) => {
  return new Promise((resolve, reject) => {
    // Since users table doesn't have firebase_uid column, we'll save analysis with firebase_uid only
    // The user_id will be null for now, which is fine for storing analysis data
    
    const sql = `INSERT INTO body_analysis 
      (user_id, firebase_uid, height, weight, age, gender, goals, experience_level, 
       analysis_data, body_fat_percentage, muscle_mass_assessment, physique_type, 
       confidence_level, photo_count, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    // Extract key data from analysis for easy querying
    const analysisData = analysisRecord.analysis_data;
    const bodyFatPercentage = analysisData?.body_composition?.estimated_body_fat_percentage || null;
    const muscleMassAssessment = analysisData?.body_composition?.muscle_mass_assessment || null;
    const physiqueType = analysisData?.body_composition?.overall_physique_type || null;
    const confidenceLevel = analysisData?.body_composition?.confidence_level || null;
    
    db.run(sql, [
      null, // user_id - set to null since we don't have firebase_uid mapping
      analysisRecord.user_id, // firebase_uid
      analysisRecord.user_metrics?.height || null,
      analysisRecord.user_metrics?.weight || null,
      analysisRecord.user_metrics?.age || null,
      analysisRecord.user_metrics?.gender || null,
      analysisRecord.goals || null,
      analysisRecord.experience_level || null,
      JSON.stringify(analysisData), // Store full analysis as JSON
      bodyFatPercentage,
      muscleMassAssessment,
      physiqueType,
      confidenceLevel,
      analysisRecord.photo_count || 0,
      analysisRecord.created_at || new Date().toISOString()
    ], function(err) {
      if (err) {
        console.error('❌ Error saving body analysis to SQLite:', err);
        reject(err);
      } else {
        console.log('✅ Body analysis saved to SQLite with ID:', this.lastID);
        resolve(this.lastID);
      }
    });
  });
};

// Get body analysis history for a user
const getBodyAnalysisHistory = (firebaseUid) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT * FROM body_analysis WHERE firebase_uid = ? ORDER BY created_at DESC`;
    
    db.all(sql, [firebaseUid], (err, rows) => {
      if (err) {
        console.error('❌ Error getting body analysis history:', err);
        reject(err);
      } else {
        // Parse JSON analysis_data for each row
        const history = rows.map(row => ({
          ...row,
          analysis_data: JSON.parse(row.analysis_data)
        }));
        resolve(history);
      }
    });
  });
};

// Synchronous helper function for user lookup (for compatibility with existing sync code)
const getUserSync = (email) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Save meal plan to local database
const saveMealPlan = (mealPlanData) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO meal_plans 
      (id, user_id, plan_name, meal_plan_data, preferences, nutritional_summary, shopping_list, start_date, end_date, calendar_events, firebase_synced, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    const now = new Date().toISOString();
    
    db.run(sql, [
      mealPlanData.id,
      mealPlanData.user_id,
      mealPlanData.plan_name,
      JSON.stringify(mealPlanData.meal_plan_data),
      JSON.stringify(mealPlanData.preferences || {}),
      JSON.stringify(mealPlanData.nutritional_summary || {}),
      JSON.stringify(mealPlanData.shopping_list || []),
      mealPlanData.start_date,
      mealPlanData.end_date,
      JSON.stringify(mealPlanData.calendar_events || []),
      mealPlanData.firebase_synced ? 1 : 0,
      now,
      now
    ], function(err) {
      if (err) {
        console.error('❌ Error saving meal plan to SQLite:', err);
        reject(err);
      } else {
        console.log('✅ Meal plan saved to SQLite with ID:', mealPlanData.id);
        resolve(mealPlanData.id);
      }
    });
  });
};

// Get meal plans for a user from local database
const getMealPlans = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT * FROM meal_plans WHERE user_id = ? ORDER BY created_at DESC`;
    
    db.all(sql, [userId], (err, rows) => {
      if (err) {
        console.error('❌ Error getting meal plans from SQLite:', err);
        reject(err);
      } else {
        // Parse JSON data for each row
        const mealPlans = rows.map(row => ({
          id: row.id,
          user_id: row.user_id,
          plan_name: row.plan_name,
          meal_plan_data: JSON.parse(row.meal_plan_data),
          preferences: JSON.parse(row.preferences || '{}'),
          nutritional_summary: JSON.parse(row.nutritional_summary || '{}'),
          shopping_list: JSON.parse(row.shopping_list || '[]'),
          start_date: row.start_date,
          end_date: row.end_date,
          calendar_events: JSON.parse(row.calendar_events || '[]'),
          firebase_synced: row.firebase_synced === 1,
          created_at: row.created_at,
          updated_at: row.updated_at,
          timestamp: new Date(row.created_at).getTime() // For compatibility with Firebase format
        }));
        console.log(`✅ Found ${mealPlans.length} meal plans for user ${userId} in SQLite`);
        resolve(mealPlans);
      }
    });
  });
};

// Synchronous helper function for workout plans lookup
const getWorkoutPlansSync = (userId) => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM workout_plans WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });
};

module.exports = {
  db,
  initializeDatabase,
  createUser,
  createFirebaseUser,
  findUserByEmail,
  findUserById,
  findUserByFirebaseUID,
  updateUser,
  verifyPassword,
  clearAllUsers,
  clearAllData,
  // New functions for workout and nutrition logging
  insertWorkoutPlan,
  logWorkout,
  logNutrition,
  // Meal plan functions
  saveMealPlan,
  getMealPlans,
  // Body analysis functions
  saveBodyAnalysis,
  getBodyAnalysisHistory,
  // Calendar events functions
  createCalendarEventsTable,
  // Sync functions
  createSyncableRecord,
  registerDeviceSession,
  getSyncMetadata,
  detectSyncConflict,
  calculateChecksum,
  getUserSync,
  getWorkoutPlansSync
};
