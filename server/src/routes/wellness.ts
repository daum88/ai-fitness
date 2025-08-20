import express from 'express';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get sleep logs for a user
router.get('/sleep', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { limit = 30, offset = 0 } = req.query;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const sleepLogs = await db.all(`
      SELECT * FROM sleep_logs 
      WHERE user_id = ? 
      ORDER BY date DESC 
      LIMIT ? OFFSET ?
    `, [req.user!.id, limit, offset]);
    
    res.json(sleepLogs);
  } catch (error) {
    console.error('Get sleep logs error:', error);
    res.status(500).json({ error: 'Failed to get sleep logs' });
  }
});

// Add or update sleep log
router.post('/sleep', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { date, sleep_duration, sleep_quality, bedtime, wake_time, notes } = req.body;
    
    if (!date || !sleep_duration || !sleep_quality) {
      return res.status(400).json({ error: 'Date, sleep duration, and sleep quality are required' });
    }
    
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    // Check if sleep log already exists for this date
    const existingLog = await db.get(
      'SELECT id FROM sleep_logs WHERE user_id = ? AND date = ?',
      [req.user!.id, date]
    );
    
    if (existingLog) {
      // Update existing log
      await db.run(`
        UPDATE sleep_logs SET 
          sleep_duration = ?, 
          sleep_quality = ?, 
          bedtime = ?, 
          wake_time = ?, 
          notes = ?
        WHERE id = ?
      `, [sleep_duration, sleep_quality, bedtime, wake_time, notes, existingLog.id]);
      
      const updatedLog = await db.get('SELECT * FROM sleep_logs WHERE id = ?', [existingLog.id]);
      res.json(updatedLog);
    } else {
      // Create new log
      const result = await db.run(`
        INSERT INTO sleep_logs (user_id, date, sleep_duration, sleep_quality, bedtime, wake_time, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [req.user!.id, date, sleep_duration, sleep_quality, bedtime, wake_time, notes]);
      
      const newLog = await db.get('SELECT * FROM sleep_logs WHERE id = ?', [result.lastID]);
      res.status(201).json(newLog);
    }
  } catch (error) {
    console.error('Create/update sleep log error:', error);
    res.status(500).json({ error: 'Failed to save sleep log' });
  }
});

// Get rest day logs for a user
router.get('/rest-days', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { limit = 30, offset = 0 } = req.query;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const restDayLogs = await db.all(`
      SELECT * FROM rest_day_logs 
      WHERE user_id = ? 
      ORDER BY date DESC 
      LIMIT ? OFFSET ?
    `, [req.user!.id, limit, offset]);
    
    res.json(restDayLogs);
  } catch (error) {
    console.error('Get rest day logs error:', error);
    res.status(500).json({ error: 'Failed to get rest day logs' });
  }
});

// Add or update rest day log
router.post('/rest-days', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { date, type, notes } = req.body;
    
    if (!date || !type) {
      return res.status(400).json({ error: 'Date and type are required' });
    }
    
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    // Check if rest day log already exists for this date
    const existingLog = await db.get(
      'SELECT id FROM rest_day_logs WHERE user_id = ? AND date = ?',
      [req.user!.id, date]
    );
    
    if (existingLog) {
      // Update existing log
      await db.run(`
        UPDATE rest_day_logs SET 
          type = ?, 
          notes = ?
        WHERE id = ?
      `, [type, notes, existingLog.id]);
      
      const updatedLog = await db.get('SELECT * FROM rest_day_logs WHERE id = ?', [existingLog.id]);
      res.json(updatedLog);
    } else {
      // Create new log
      const result = await db.run(`
        INSERT INTO rest_day_logs (user_id, date, type, notes)
        VALUES (?, ?, ?, ?)
      `, [req.user!.id, date, type, notes]);
      
      const newLog = await db.get('SELECT * FROM rest_day_logs WHERE id = ?', [result.lastID]);
      res.status(201).json(newLog);
    }
  } catch (error) {
    console.error('Create/update rest day log error:', error);
    res.status(500).json({ error: 'Failed to save rest day log' });
  }
});

// Get wellness stats (sleep compliance, rest compliance)
router.get('/wellness-stats', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { days = 30 } = req.query;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));
    
    // Get user's target sleep duration
    const userPrefs = await db.get(
      'SELECT target_sleep_duration FROM user_preferences WHERE user_id = ?',
      [req.user!.id]
    );
    const targetSleepDuration = userPrefs?.target_sleep_duration || 480; // 8 hours default
    
    // Get sleep stats
    const sleepStats = await db.get(`
      SELECT 
        COUNT(*) as total_sleep_logs,
        AVG(sleep_duration) as avg_sleep_duration,
        AVG(CASE 
          WHEN sleep_quality = 'poor' THEN 1 
          WHEN sleep_quality = 'fair' THEN 2 
          WHEN sleep_quality = 'good' THEN 3 
          WHEN sleep_quality = 'excellent' THEN 4 
          ELSE 0 
        END) as avg_sleep_quality,
        COUNT(CASE WHEN sleep_duration >= ? THEN 1 END) as good_sleep_count
      FROM sleep_logs 
      WHERE user_id = ? AND date >= ?
    `, [targetSleepDuration, req.user!.id, startDate.toISOString().split('T')[0]]);
    
    // Get rest day stats
    const restDayStats = await db.get(`
      SELECT 
        COUNT(*) as total_rest_days
      FROM rest_day_logs 
      WHERE user_id = ? AND date >= ?
    `, [req.user!.id, startDate.toISOString().split('T')[0]]);
    
    // Get workout stats for comparison
    const workoutStats = await db.get(`
      SELECT 
        COUNT(*) as total_workouts
      FROM workout_logs 
      WHERE user_id = ? AND date >= ?
    `, [req.user!.id, startDate.toISOString().split('T')[0]]);
    
    // Calculate compliance rates
    const sleepCompliance = sleepStats.total_sleep_logs > 0 
      ? (sleepStats.good_sleep_count / sleepStats.total_sleep_logs) * 100 
      : 0;
    
    // Basic rest compliance: should have at least 1-2 rest days per week
    const expectedRestDays = Math.floor(Number(days) / 7) * 2; // 2 rest days per week
    const restCompliance = expectedRestDays > 0 
      ? Math.min((restDayStats.total_rest_days / expectedRestDays) * 100, 100)
      : 0;
    
    res.json({
      sleep_compliance: Math.round(sleepCompliance),
      rest_compliance: Math.round(restCompliance),
      avg_sleep_duration: Math.round(sleepStats.avg_sleep_duration || 0),
      avg_sleep_quality: Math.round((sleepStats.avg_sleep_quality || 0) * 100) / 100,
      total_sleep_logs: sleepStats.total_sleep_logs || 0,
      total_rest_days: restDayStats.total_rest_days || 0,
      total_workouts: workoutStats.total_workouts || 0
    });
  } catch (error) {
    console.error('Get wellness stats error:', error);
    res.status(500).json({ error: 'Failed to get wellness stats' });
  }
});

// Delete sleep log
router.delete('/sleep/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    await db.run('DELETE FROM sleep_logs WHERE id = ? AND user_id = ?', [id, req.user!.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete sleep log error:', error);
    res.status(500).json({ error: 'Failed to delete sleep log' });
  }
});

// Delete rest day log
router.delete('/rest-days/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    await db.run('DELETE FROM rest_day_logs WHERE id = ? AND user_id = ?', [id, req.user!.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete rest day log error:', error);
    res.status(500).json({ error: 'Failed to delete rest day log' });
  }
});

export default router;
