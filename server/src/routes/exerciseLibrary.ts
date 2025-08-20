import express from 'express';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get exercise library
router.get('/exercises', async (req, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const { muscle_group, equipment, difficulty } = req.query;
    
    let query = 'SELECT * FROM exercise_library WHERE 1=1';
    const params: any[] = [];
    
    if (muscle_group) {
      query += ' AND muscle_group = ?';
      params.push(muscle_group);
    }
    
    if (equipment) {
      query += ' AND equipment = ?';
      params.push(equipment);
    }
    
    if (difficulty) {
      query += ' AND difficulty = ?';
      params.push(difficulty);
    }
    
    query += ' ORDER BY muscle_group, difficulty, name';
    
    const exercises = await db.all(query, params);
    res.json(exercises);
  } catch (error) {
    console.error('Get exercise library error:', error);
    res.status(500).json({ error: 'Failed to get exercise library' });
  }
});

// Get exercise by ID
router.get('/exercises/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const exercise = await db.get(
      'SELECT * FROM exercise_library WHERE id = ?',
      [id]
    );
    
    if (!exercise) {
      return res.status(404).json({ error: 'Exercise not found' });
    }
    
    res.json(exercise);
  } catch (error) {
    console.error('Get exercise error:', error);
    res.status(500).json({ error: 'Failed to get exercise' });
  }
});

// Get muscle groups
router.get('/muscle-groups', async (req, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const muscleGroups = await db.all(`
      SELECT DISTINCT muscle_group, COUNT(*) as exercise_count 
      FROM exercise_library 
      GROUP BY muscle_group 
      ORDER BY muscle_group
    `);
    
    res.json(muscleGroups);
  } catch (error) {
    console.error('Get muscle groups error:', error);
    res.status(500).json({ error: 'Failed to get muscle groups' });
  }
});

// Search exercises
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.toString().length < 2) {
      return res.json([]);
    }
    
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const exercises = await db.all(`
      SELECT * FROM exercise_library 
      WHERE name LIKE ? OR description LIKE ? OR muscle_group LIKE ?
      ORDER BY 
        CASE WHEN name LIKE ? THEN 1 ELSE 2 END,
        name
      LIMIT 20
    `, [
      `%${q}%`, `%${q}%`, `%${q}%`, `${q}%`
    ]);
    
    res.json(exercises);
  } catch (error) {
    console.error('Search exercises error:', error);
    res.status(500).json({ error: 'Failed to search exercises' });
  }
});

// Get injury prevention alerts
router.get('/injury-alerts', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const alerts = await db.all(`
      SELECT * FROM injury_alerts 
      WHERE user_id = ? AND is_acknowledged = FALSE 
      ORDER BY severity DESC, created_at DESC
    `, [req.user!.id]);

    res.json(alerts);
  } catch (error) {
    console.error('Get injury alerts error:', error);
    res.status(500).json({ error: 'Failed to get injury alerts' });
  }
});

// Acknowledge injury alert
router.put('/injury-alerts/:id/acknowledge', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    await db.run(
      'UPDATE injury_alerts SET is_acknowledged = TRUE WHERE id = ? AND user_id = ?',
      [id, req.user!.id]
    );

    res.json({ message: 'Alert acknowledged successfully' });
  } catch (error) {
    console.error('Acknowledge injury alert error:', error);
    res.status(500).json({ error: 'Failed to acknowledge alert' });
  }
});

// Check for injury prevention issues
router.post('/check-injury-prevention', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    // Get recent workout logs
    const recentWorkouts = await db.all(`
      SELECT wl.*, el.exercise_name, el.weight_done, el.sets_done, el.reps_done
      FROM workout_logs wl
      LEFT JOIN exercise_logs el ON wl.id = el.log_id
      WHERE wl.user_id = ? AND wl.date >= date('now', '-7 days')
      ORDER BY wl.date DESC, el.id
    `, [userId]);

    const alerts = [];
    
    // Check for overtraining (more than 6 workouts in 7 days)
    const workoutDays = new Set(recentWorkouts.map(w => w.date)).size;
    if (workoutDays > 6) {
      alerts.push({
        alert_type: 'overtraining',
        severity: 'high',
        title: 'Overtraining Risk',
        message: 'You\'ve worked out 7 days straight. Consider taking a rest day for recovery.',
        recommendation: 'Take 1-2 rest days to allow muscle recovery and prevent injury.'
      });
    }
    
    // Check for volume spikes (exercises with weight increases > 10% from previous week)
    const exerciseGroups: Record<string, any[]> = recentWorkouts.reduce((acc: Record<string, any[]>, workout) => {
      if (!workout.exercise_name) return acc;
      
      const key = workout.exercise_name.toLowerCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push({
        date: workout.date,
        weight: workout.weight_done || 0,
        volume: (workout.weight_done || 0) * (workout.sets_done || 0) * (workout.reps_done || 0)
      });
      return acc;
    }, {});
    
    for (const [exerciseName, sessions] of Object.entries(exerciseGroups)) {
      if (sessions.length >= 2) {
        const sorted = sessions.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const latest = sorted[0];
        const previous = sorted[1];
        
        if (latest.weight > 0 && previous.weight > 0) {
          const weightIncrease = (latest.weight - previous.weight) / previous.weight;
          if (weightIncrease > 0.15) { // More than 15% increase
            alerts.push({
              alert_type: 'volume_spike',
              severity: 'medium',
              title: 'Rapid Weight Increase',
              message: `Weight increased by ${Math.round(weightIncrease * 100)}% for ${exerciseName}`,
              exercise_name: exerciseName,
              recommendation: 'Consider smaller weight increments (2.5-5%) to reduce injury risk.'
            });
          }
        }
      }
    }
    
    // Save new alerts to database
    for (const alert of alerts) {
      await db.run(`
        INSERT INTO injury_alerts 
        (user_id, alert_type, severity, title, message, exercise_name, recommendation)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        userId,
        alert.alert_type,
        alert.severity,
        alert.title,
        alert.message,
        alert.exercise_name || null,
        alert.recommendation
      ]);
    }

    res.json({ alertsGenerated: alerts.length, alerts });
  } catch (error) {
    console.error('Check injury prevention error:', error);
    res.status(500).json({ error: 'Failed to check injury prevention' });
  }
});

export default router;
