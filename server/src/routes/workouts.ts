import express from 'express';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all workout plans for user
router.get('/plans', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const plans = await db.all(
      'SELECT * FROM workout_plans WHERE user_id = ? ORDER BY updated_at DESC',
      [req.user!.id]
    );

    // Get exercises for each plan
    const plansWithExercises = await Promise.all(
      plans.map(async (plan) => {
        const exercises = await db.all(
          'SELECT * FROM exercises WHERE plan_id = ? ORDER BY exercise_order',
          [plan.id]
        );
        return { ...plan, exercises };
      })
    );

    res.json(plansWithExercises);
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Failed to get workout plans' });
  }
});

// Get single workout plan
router.get('/plans/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const plan = await db.get(
      'SELECT * FROM workout_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.user!.id]
    );

    if (!plan) {
      return res.status(404).json({ error: 'Workout plan not found' });
    }

    const exercises = await db.all(
      'SELECT * FROM exercises WHERE plan_id = ? ORDER BY exercise_order',
      [plan.id]
    );

    res.json({ ...plan, exercises });
  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({ error: 'Failed to get workout plan' });
  }
});

// Create workout plan
router.post('/plans', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, description, exercises } = req.body;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Create workout plan
    const planResult = await db.run(
      'INSERT INTO workout_plans (user_id, name, description) VALUES (?, ?, ?)',
      [req.user!.id, name, description]
    );

    // Create exercises
    if (exercises && exercises.length > 0) {
      for (let i = 0; i < exercises.length; i++) {
        const exercise = exercises[i];
        await db.run(
          'INSERT INTO exercises (plan_id, name, sets, reps, weight, rest_time, exercise_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [planResult.lastID, exercise.name, exercise.sets, exercise.reps, exercise.weight, exercise.rest_time, i + 1]
        );
      }
    }

    // Return created plan with exercises
    const createdPlan = await db.get(
      'SELECT * FROM workout_plans WHERE id = ?',
      [planResult.lastID]
    );

    const createdExercises = await db.all(
      'SELECT * FROM exercises WHERE plan_id = ? ORDER BY exercise_order',
      [planResult.lastID]
    );

    res.status(201).json({ ...createdPlan, exercises: createdExercises });
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({ error: 'Failed to create workout plan' });
  }
});

// Update workout plan
router.put('/plans/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, description, exercises } = req.body;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Check if plan belongs to user
    const existingPlan = await db.get(
      'SELECT * FROM workout_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.user!.id]
    );

    if (!existingPlan) {
      return res.status(404).json({ error: 'Workout plan not found' });
    }

    // Update workout plan
    await db.run(
      'UPDATE workout_plans SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, description, req.params.id]
    );

    // Delete existing exercises
    await db.run('DELETE FROM exercises WHERE plan_id = ?', [req.params.id]);

    // Create new exercises
    if (exercises && exercises.length > 0) {
      for (let i = 0; i < exercises.length; i++) {
        const exercise = exercises[i];
        await db.run(
          'INSERT INTO exercises (plan_id, name, sets, reps, weight, rest_time, exercise_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [req.params.id, exercise.name, exercise.sets, exercise.reps, exercise.weight, exercise.rest_time, i + 1]
        );
      }
    }

    // Return updated plan
    const updatedPlan = await db.get(
      'SELECT * FROM workout_plans WHERE id = ?',
      [req.params.id]
    );

    const updatedExercises = await db.all(
      'SELECT * FROM exercises WHERE plan_id = ? ORDER BY exercise_order',
      [req.params.id]
    );

    res.json({ ...updatedPlan, exercises: updatedExercises });
  } catch (error) {
    console.error('Update plan error:', error);
    res.status(500).json({ error: 'Failed to update workout plan' });
  }
});

// Get exercise library
router.get('/exercise-library', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const { muscle_group, equipment, difficulty, type } = req.query;
    
    const filters: any = {};
    if (muscle_group) filters.muscle_group = muscle_group;
    if (equipment) filters.equipment = equipment;
    if (difficulty) filters.difficulty = difficulty;
    if (type) filters.type = type;
    
    const exercises = await db.getExerciseLibrary(filters);
    res.json(exercises);
  } catch (error) {
    console.error('Error fetching exercise library:', error);
    res.status(500).json({ error: 'Failed to fetch exercise library' });
  }
});

// Delete workout plan
router.delete('/plans/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Check if plan belongs to user
    const existingPlan = await db.get(
      'SELECT * FROM workout_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.user!.id]
    );

    if (!existingPlan) {
      return res.status(404).json({ error: 'Workout plan not found' });
    }

    // Delete plan (exercises will be deleted by cascade)
    await db.run('DELETE FROM workout_plans WHERE id = ?', [req.params.id]);

    res.status(204).send();
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ error: 'Failed to delete workout plan' });
  }
});

// Create workout log
router.post('/logs', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { plan_id, date, notes, exercises } = req.body;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Create workout log
    const logResult = await db.run(
      'INSERT INTO workout_logs (user_id, plan_id, date, notes) VALUES (?, ?, ?, ?)',
      [req.user!.id, plan_id, date, notes]
    );

    // Create exercise logs
    if (exercises && exercises.length > 0) {
      for (const exercise of exercises) {
        await db.run(
          'INSERT INTO exercise_logs (log_id, exercise_id, exercise_name, sets_done, reps_done, weight_done, duration) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [logResult.lastID, exercise.exercise_id, exercise.exercise_name || exercise.name, exercise.sets_done, exercise.reps_done, exercise.weight_done, exercise.duration]
        );
      }
    }

    // Return created log
    const createdLog = await db.get(
      'SELECT * FROM workout_logs WHERE id = ?',
      [logResult.lastID]
    );

    res.status(201).json(createdLog);
  } catch (error) {
    console.error('Create log error:', error);
    res.status(500).json({ error: 'Failed to create workout log' });
  }
});

// Get workout logs
router.get('/logs', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const logs = await db.all(
      `SELECT 
        wl.*,
        wp.name as plan_name,
        wp.description as plan_description
      FROM workout_logs wl
      LEFT JOIN workout_plans wp ON wl.plan_id = wp.id
      WHERE wl.user_id = ? 
      ORDER BY wl.created_at DESC`,
      [req.user!.id]
    );

    res.json(logs);
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ error: 'Failed to get workout logs' });
  }
});

// Get workout statistics
router.get('/stats', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    // Get basic stats
    const workoutCount = await db.get(
      'SELECT COUNT(*) as count FROM workout_logs WHERE user_id = ?',
      [req.user!.id]
    );

    // Get streak count (simplified)
    const recentLogs = await db.all(
      'SELECT date FROM workout_logs WHERE user_id = ? ORDER BY date DESC LIMIT 30',
      [req.user!.id]
    );

    let streakCount = 0;
    const today = new Date();
    
    for (const log of recentLogs) {
      const logDate = new Date(log.date);
      const daysDiff = Math.floor((today.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === streakCount || (streakCount === 0 && daysDiff <= 1)) {
        streakCount++;
      } else {
        break;
      }
    }

    // Get PR count (unique exercises with max weight)
    const prCount = await db.get(
      `SELECT COUNT(DISTINCT exercise_id) as count 
       FROM exercise_logs el 
       JOIN workout_logs wl ON el.log_id = wl.id 
       WHERE wl.user_id = ?`,
      [req.user!.id]
    );

    res.json({
      workouts_completed: workoutCount.count,
      streak_count: streakCount,
      pr_count: prCount.count,
      rest_compliance: 85 // Placeholder
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get workout statistics' });
  }
});

// Create freestyle workout log
router.post('/freestyle-log', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { notes, exercises } = req.body;
    console.log('Freestyle log request:', { notes, exercises });
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    // Create the freestyle workout log
    const logResult = await db.run(
      'INSERT INTO workout_logs (user_id, plan_id, date, notes) VALUES (?, ?, CURRENT_TIMESTAMP, ?)',
      [userId, null, notes || 'Freestyle workout']
    );

    console.log('Log created with ID:', logResult.lastID);

    // Create exercise logs if exercises are provided
    if (exercises && exercises.length > 0) {
      for (const exercise of exercises) {
        console.log('Creating exercise log for:', exercise);
        await db.run(
          'INSERT INTO exercise_logs (log_id, exercise_id, exercise_name, sets_done, reps_done, weight_done, duration) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [logResult.lastID, null, exercise.name, exercise.sets_done, exercise.reps_done, exercise.weight_done, exercise.duration]
        );
      }
    }

    res.status(201).json({ message: 'Freestyle workout logged successfully', logId: logResult.lastID });
  } catch (error) {
    console.error('Error creating freestyle workout log:', error);
    res.status(500).json({ error: 'Failed to log freestyle workout' });
  }
});

// Save AI-generated workout as a plan
router.post('/save-ai-plan', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, description, days, exercises } = req.body;
    console.log('Save AI plan request:', { name, description, days, exercises });
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    // Create the workout plan
    const planResult = await db.run(
      'INSERT INTO workout_plans (user_id, name, description) VALUES (?, ?, ?)',
      [userId, name, description]
    );

    console.log('Plan created with ID:', planResult.lastID);

    // Add exercises - handle both formats (days array or direct exercises array)
    let exerciseOrder = 1;
    
    if (days && days.length > 0) {
      // Multi-day format
      for (const day of days) {
        for (const exercise of day.exercises) {
          await db.run(
            'INSERT INTO exercises (plan_id, name, sets, reps, weight, rest_time, exercise_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [planResult.lastID, exercise.name, exercise.sets, exercise.reps, exercise.weight || 0, exercise.rest_time, exerciseOrder++]
          );
        }
      }
    } else if (exercises && exercises.length > 0) {
      // Single day format
      for (const exercise of exercises) {
        await db.run(
          'INSERT INTO exercises (plan_id, name, sets, reps, weight, rest_time, exercise_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [planResult.lastID, exercise.name, exercise.sets, exercise.reps, exercise.weight || 0, exercise.rest_time, exercise.order || exerciseOrder++]
        );
      }
    }
    
    res.status(201).json({ message: 'AI workout plan saved successfully', planId: planResult.lastID });
  } catch (error) {
    console.error('Error saving AI workout plan:', error);
    res.status(500).json({ error: 'Failed to save AI workout plan' });
  }
});

export default router;
