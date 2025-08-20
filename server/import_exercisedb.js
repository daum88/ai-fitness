const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Dynamic import for node-fetch (ES module)
let fetch;
(async () => {
  const fetchModule = await import('node-fetch');
  fetch = fetchModule.default;
})();

// Connect to database
const dbPath = path.join(__dirname, 'fitlog.db');
const db = new sqlite3.Database(dbPath);

// ExerciseDB API configuration
const EXERCISEDB_API_BASE = 'https://v1.exercisedb.dev/api/v1';
const BATCH_SIZE = 25; // Maximum allowed by API
const TOTAL_TO_IMPORT = 100; // Import first 100 exercises for demo

async function fetchExercisesFromAPI(offset = 0, limit = BATCH_SIZE) {
  try {
    // Ensure fetch is loaded
    if (!fetch) {
      const fetchModule = await import('node-fetch');
      fetch = fetchModule.default;
    }
    
    const url = `${EXERCISEDB_API_BASE}/exercises?offset=${offset}&limit=${limit}`;
    console.log(`Fetching exercises from: ${url}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching exercises:', error);
    throw error;
  }
}

function mapExerciseData(exercise) {
  return {
    exerciseId: exercise.exerciseId,
    name: exercise.name,
    category: exercise.bodyParts?.[0] || 'general',
    equipment: exercise.equipments?.[0] || 'body weight',
    difficulty: 'intermediate', // Default since API doesn't provide this
    muscle_groups: JSON.stringify({
      primary: exercise.targetMuscles || [],
      secondary: exercise.secondaryMuscles || []
    }),
    instructions: JSON.stringify(exercise.instructions || []),
    video_url: exercise.gifUrl || null,
    body_parts: JSON.stringify(exercise.bodyParts || []),
    equipment_list: JSON.stringify(exercise.equipments || []),
    tips: JSON.stringify([
      'Maintain proper form throughout the exercise',
      'Control the movement - avoid rushing',
      'Breathe properly during execution',
      'Start with lighter weights if needed'
    ])
  };
}

async function clearExistingExercises() {
  return new Promise((resolve, reject) => {
    console.log('Clearing existing exercises...');
    db.run('DELETE FROM exercise_library', (err) => {
      if (err) {
        reject(err);
      } else {
        console.log('Existing exercises cleared');
        resolve();
      }
    });
  });
}

async function insertExercise(exercise) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO exercise_library (
        name, category, equipment, difficulty, muscle_groups, 
        instructions, video_url, body_parts, equipment_list, tips
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const mapped = mapExerciseData(exercise);
    
    db.run(sql, [
      mapped.name,
      mapped.category,
      mapped.equipment,
      mapped.difficulty,
      mapped.muscle_groups,
      mapped.instructions,
      mapped.video_url,
      mapped.body_parts,
      mapped.equipment_list,
      mapped.tips
    ], function(err) {
      if (err) {
        console.error('Error inserting exercise:', exercise.name, err);
        reject(err);
      } else {
        console.log(`✅ Inserted: ${exercise.name} (ID: ${this.lastID})`);
        resolve(this.lastID);
      }
    });
  });
}

async function importExercises() {
  try {
    console.log('🏋️ Starting ExerciseDB import...');
    
    // Clear existing exercises
    await clearExistingExercises();
    
    let totalImported = 0;
    let offset = 0;
    
    while (totalImported < TOTAL_TO_IMPORT) {
      const remainingToImport = Math.min(BATCH_SIZE, TOTAL_TO_IMPORT - totalImported);
      
      console.log(`\n📥 Fetching batch: offset=${offset}, limit=${remainingToImport}`);
      const response = await fetchExercisesFromAPI(offset, remainingToImport);
      
      if (!response.success || !response.data || response.data.length === 0) {
        console.log('No more exercises to import');
        break;
      }
      
      console.log(`Processing ${response.data.length} exercises...`);
      
      // Insert exercises sequentially to avoid database locks
      for (const exercise of response.data) {
        try {
          await insertExercise(exercise);
          totalImported++;
        } catch (error) {
          console.error(`Failed to insert exercise: ${exercise.name}`, error);
        }
      }
      
      offset += BATCH_SIZE;
      
      // Add a small delay between batches
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n🎉 Import completed! Total exercises imported: ${totalImported}`);
    
    // Display some stats
    db.get('SELECT COUNT(*) as count FROM exercise_library', (err, row) => {
      if (!err) {
        console.log(`📊 Total exercises in database: ${row.count}`);
      }
      
      // Display sample by category
      db.all(`
        SELECT category, COUNT(*) as count 
        FROM exercise_library 
        GROUP BY category 
        ORDER BY count DESC 
        LIMIT 10
      `, (err, rows) => {
        if (!err) {
          console.log('\n📈 Exercises by category:');
          rows.forEach(row => {
            console.log(`  ${row.category}: ${row.count}`);
          });
        }
        
        db.close();
      });
    });
    
  } catch (error) {
    console.error('❌ Import failed:', error);
    db.close();
    process.exit(1);
  }
}

// Run the import
if (require.main === module) {
  importExercises();
}

module.exports = { importExercises, fetchExercisesFromAPI, mapExerciseData };
