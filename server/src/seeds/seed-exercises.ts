import { Database } from 'sqlite3';
import { exercises } from './exercises';

const db = new Database('./fitlog.db');

// Create exercises table
const createExercisesTable = () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS exercise_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      muscle_group TEXT NOT NULL,
      equipment TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, muscle_group)
    );
  `;
  
  db.run(createTableQuery, (err) => {
    if (err) {
      console.error('Error creating exercise_library table:', err);
    } else {
      console.log('Exercise library table created successfully');
    }
  });
};

// Insert exercises into database
const insertExercises = () => {
  const insertQuery = `
    INSERT OR IGNORE INTO exercise_library (name, muscle_group, equipment, difficulty, type)
    VALUES (?, ?, ?, ?, ?)
  `;
  
  const stmt = db.prepare(insertQuery);
  
  exercises.forEach((exercise) => {
    stmt.run([
      exercise.name,
      exercise.muscle_group,
      exercise.equipment,
      exercise.difficulty,
      exercise.type
    ], (err) => {
      if (err) {
        console.error(`Error inserting exercise ${exercise.name}:`, err);
      }
    });
  });
  
  stmt.finalize((err) => {
    if (err) {
      console.error('Error finalizing statement:', err);
    } else {
      console.log(`Successfully inserted ${exercises.length} exercises`);
    }
  });
};

// Run the seeding
createExercisesTable();
setTimeout(() => {
  insertExercises();
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
    });
  }, 1000);
}, 500);
