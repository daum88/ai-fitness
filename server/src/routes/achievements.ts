import express from 'express';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all achievements
router.get('/achievements', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const achievements = await db.all(`
      SELECT 
        a.*,
        ua.earned_at,
        CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END as earned
      FROM achievements a
      LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
      ORDER BY a.category, a.points
    `, [req.user!.id]);

    res.json(achievements);
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ error: 'Failed to get achievements' });
  }
});

// Check and award achievements
router.post('/check-achievements', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    // Get user stats
    const workoutCount = await db.get(
      'SELECT COUNT(*) as count FROM workout_logs WHERE user_id = ?',
      [userId]
    );
    
    const currentStreak = await db.get(`
      SELECT current_streak FROM workout_streaks 
      WHERE user_id = ? AND is_active = 1 
      ORDER BY id DESC LIMIT 1
    `, [userId]);
    
    const userWeight = await db.get('SELECT weight FROM users WHERE id = ?', [userId]);
    
    // Check workout count achievements
    const workoutAchievements = await db.all(`
      SELECT * FROM achievements 
      WHERE condition_type = 'workout_count' 
      AND CAST(condition_value AS INTEGER) <= ?
      AND id NOT IN (SELECT achievement_id FROM user_achievements WHERE user_id = ?)
    `, [workoutCount.count, userId]);
    
    // Check streak achievements
    const streakValue = currentStreak?.current_streak || 0;
    const streakAchievements = await db.all(`
      SELECT * FROM achievements 
      WHERE condition_type = 'workout_streak' 
      AND CAST(condition_value AS INTEGER) <= ?
      AND id NOT IN (SELECT achievement_id FROM user_achievements WHERE user_id = ?)
    `, [streakValue, userId]);
    
    const newAchievements = [];
    
    // Award new achievements
    for (const achievement of [...workoutAchievements, ...streakAchievements]) {
      await db.run(
        'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)',
        [userId, achievement.id]
      );
      newAchievements.push(achievement);
    }
    
    res.json({ newAchievements });
  } catch (error) {
    console.error('Check achievements error:', error);
    res.status(500).json({ error: 'Failed to check achievements' });
  }
});

// Get user stats for achievements
router.get('/stats', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    const workoutCount = await db.get(
      'SELECT COUNT(*) as count FROM workout_logs WHERE user_id = ?',
      [userId]
    );
    
    const currentStreak = await db.get(`
      SELECT current_streak, longest_streak FROM workout_streaks 
      WHERE user_id = ? AND is_active = 1 
      ORDER BY id DESC LIMIT 1
    `, [userId]);
    
    const achievementCount = await db.get(
      'SELECT COUNT(*) as count FROM user_achievements WHERE user_id = ?',
      [userId]
    );
    
    const totalPoints = await db.get(`
      SELECT COALESCE(SUM(a.points), 0) as total 
      FROM user_achievements ua 
      JOIN achievements a ON ua.achievement_id = a.id 
      WHERE ua.user_id = ?
    `, [userId]);
    
    res.json({
      totalWorkouts: workoutCount.count,
      currentStreak: currentStreak?.current_streak || 0,
      longestStreak: currentStreak?.longest_streak || 0,
      achievementsEarned: achievementCount.count,
      totalPoints: totalPoints.total
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get user stats' });
  }
});

export default router;
