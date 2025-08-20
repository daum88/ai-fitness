import express from 'express';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get body composition history
router.get('/history', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const history = await db.all(`
      SELECT * FROM body_composition 
      WHERE user_id = ? 
      ORDER BY date DESC
    `, [req.user!.id]);

    res.json(history);
  } catch (error) {
    console.error('Get body composition history error:', error);
    res.status(500).json({ error: 'Failed to get body composition history' });
  }
});

// Add body composition entry
router.post('/entry', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const {
      date,
      weight,
      body_fat_percentage,
      muscle_mass,
      chest_measurement,
      waist_measurement,
      hips_measurement,
      arm_measurement,
      thigh_measurement,
      notes,
      progress_photo_url
    } = req.body;

    const db = new Database(process.env.DB_PATH || './fitlog.db');

    const result = await db.run(`
      INSERT INTO body_composition (
        user_id, date, weight, body_fat_percentage, muscle_mass,
        chest_measurement, waist_measurement, hips_measurement,
        arm_measurement, thigh_measurement, notes, progress_photo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      req.user!.id,
      date,
      weight,
      body_fat_percentage,
      muscle_mass,
      chest_measurement,
      waist_measurement,
      hips_measurement,
      arm_measurement,
      thigh_measurement,
      notes,
      progress_photo_url
    ]);

    res.json({ id: result.lastID, message: 'Body composition entry added successfully' });
  } catch (error) {
    console.error('Add body composition entry error:', error);
    res.status(500).json({ error: 'Failed to add body composition entry' });
  }
});

// Update body composition entry
router.put('/entry/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const {
      date,
      weight,
      body_fat_percentage,
      muscle_mass,
      chest_measurement,
      waist_measurement,
      hips_measurement,
      arm_measurement,
      thigh_measurement,
      notes,
      progress_photo_url
    } = req.body;

    const db = new Database(process.env.DB_PATH || './fitlog.db');

    await db.run(`
      UPDATE body_composition SET
        date = ?, weight = ?, body_fat_percentage = ?, muscle_mass = ?,
        chest_measurement = ?, waist_measurement = ?, hips_measurement = ?,
        arm_measurement = ?, thigh_measurement = ?, notes = ?, progress_photo_url = ?
      WHERE id = ? AND user_id = ?
    `, [
      date, weight, body_fat_percentage, muscle_mass,
      chest_measurement, waist_measurement, hips_measurement,
      arm_measurement, thigh_measurement, notes, progress_photo_url,
      id, req.user!.id
    ]);

    res.json({ message: 'Body composition entry updated successfully' });
  } catch (error) {
    console.error('Update body composition entry error:', error);
    res.status(500).json({ error: 'Failed to update body composition entry' });
  }
});

// Delete body composition entry
router.delete('/entry/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    await db.run(
      'DELETE FROM body_composition WHERE id = ? AND user_id = ?',
      [id, req.user!.id]
    );

    res.json({ message: 'Body composition entry deleted successfully' });
  } catch (error) {
    console.error('Delete body composition entry error:', error);
    res.status(500).json({ error: 'Failed to delete body composition entry' });
  }
});

// Get body composition analytics
router.get('/analytics', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const userId = req.user!.id;
    
    // Get recent entries for trend analysis
    const recent = await db.all(`
      SELECT * FROM body_composition 
      WHERE user_id = ? 
      ORDER BY date DESC 
      LIMIT 30
    `, [userId]);

    if (recent.length < 2) {
      return res.json({ 
        message: 'Need at least 2 entries for analytics',
        entries: recent.length 
      });
    }

    const latest = recent[0];
    const previous = recent[1];
    
    const weightChange = latest.weight - previous.weight;
    const bodyFatChange = latest.body_fat_percentage - previous.body_fat_percentage;
    const muscleMassChange = latest.muscle_mass - previous.muscle_mass;
    
    // Calculate trends
    const weightTrend = weightChange > 0 ? 'increasing' : weightChange < 0 ? 'decreasing' : 'stable';
    const bodyFatTrend = bodyFatChange > 0 ? 'increasing' : bodyFatChange < 0 ? 'decreasing' : 'stable';
    const muscleTrend = muscleMassChange > 0 ? 'increasing' : muscleMassChange < 0 ? 'decreasing' : 'stable';

    res.json({
      latest,
      changes: {
        weight: weightChange,
        bodyFat: bodyFatChange,
        muscleMass: muscleMassChange
      },
      trends: {
        weight: weightTrend,
        bodyFat: bodyFatTrend,
        muscle: muscleTrend
      },
      totalEntries: recent.length
    });
  } catch (error) {
    console.error('Get body composition analytics error:', error);
    res.status(500).json({ error: 'Failed to get body composition analytics' });
  }
});

export default router;
