import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Check if user already exists
    const existingUser = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await db.run(
      'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
      [email, hashedPassword, name]
    );

    // Create default preferences
    await db.run(
      'INSERT INTO user_preferences (user_id, units, theme) VALUES (?, ?, ?)',
      [result.lastID, 'lbs', 'light']
    );

    // Generate JWT token
    const token = jwt.sign(
      { id: result.lastID, email, name },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: result.lastID,
        email,
        name
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Find user
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    const user = await db.get(`
      SELECT 
        id, email, name, avatar, age, height, weight, gender, 
        fitness_level, primary_goal, available_equipment, workout_frequency, 
        session_duration, injuries_limitations, preferred_workout_time, activity_level
      FROM users WHERE id = ?
    `, [req.user!.id]);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Parse available_equipment JSON
    if (user.available_equipment) {
      try {
        user.available_equipment = JSON.parse(user.available_equipment);
      } catch (e) {
        user.available_equipment = [];
      }
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { 
      name, 
      avatar, 
      age, 
      height, 
      weight, 
      gender, 
      fitness_level, 
      primary_goal, 
      available_equipment, 
      workout_frequency, 
      session_duration, 
      injuries_limitations, 
      preferred_workout_time, 
      activity_level 
    } = req.body;
    
    console.log('Profile update request:', req.body);
    
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Get current user data first
    const currentUser = await db.get('SELECT * FROM users WHERE id = ?', [req.user!.id]);
    if (!currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Helper function to clean values - convert empty strings to null
    const cleanValue = (value: any) => {
      if (value === '' || value === undefined || value === null) {
        return null;
      }
      return value;
    };

    // Convert available_equipment to JSON string if it's an array
    const equipmentJson = Array.isArray(available_equipment) 
      ? JSON.stringify(available_equipment) 
      : cleanValue(available_equipment);

    // Prepare update values - use current values if new values are undefined or null
    const updateValues = {
      name: name !== undefined ? name : currentUser.name,
      avatar: avatar !== undefined ? avatar : currentUser.avatar,
      age: cleanValue(age) !== null ? cleanValue(age) : currentUser.age,
      height: cleanValue(height) !== null ? cleanValue(height) : currentUser.height,
      weight: cleanValue(weight) !== null ? cleanValue(weight) : currentUser.weight,
      gender: cleanValue(gender) !== null ? cleanValue(gender) : currentUser.gender,
      fitness_level: cleanValue(fitness_level) !== null ? cleanValue(fitness_level) : currentUser.fitness_level,
      primary_goal: cleanValue(primary_goal) !== null ? cleanValue(primary_goal) : currentUser.primary_goal,
      available_equipment: equipmentJson !== null ? equipmentJson : currentUser.available_equipment,
      workout_frequency: cleanValue(workout_frequency) !== null ? cleanValue(workout_frequency) : currentUser.workout_frequency,
      session_duration: cleanValue(session_duration) !== null ? cleanValue(session_duration) : currentUser.session_duration,
      injuries_limitations: cleanValue(injuries_limitations) !== null ? cleanValue(injuries_limitations) : currentUser.injuries_limitations,
      preferred_workout_time: cleanValue(preferred_workout_time) !== null ? cleanValue(preferred_workout_time) : currentUser.preferred_workout_time,
      activity_level: cleanValue(activity_level) !== null ? cleanValue(activity_level) : currentUser.activity_level
    };

    console.log('Updating user profile for ID:', req.user!.id);
    console.log('Update values:', updateValues);

    await db.run(`
      UPDATE users SET 
        name = ?, 
        avatar = ?, 
        age = ?, 
        height = ?, 
        weight = ?, 
        gender = ?, 
        fitness_level = ?, 
        primary_goal = ?, 
        available_equipment = ?, 
        workout_frequency = ?, 
        session_duration = ?, 
        injuries_limitations = ?, 
        preferred_workout_time = ?, 
        activity_level = ?, 
        updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [
      updateValues.name,
      updateValues.avatar,
      updateValues.age,
      updateValues.height,
      updateValues.weight,
      updateValues.gender,
      updateValues.fitness_level,
      updateValues.primary_goal,
      updateValues.available_equipment,
      updateValues.workout_frequency,
      updateValues.session_duration,
      updateValues.injuries_limitations,
      updateValues.preferred_workout_time,
      updateValues.activity_level,
      req.user!.id
    ]);

    const updatedUser = await db.get(`
      SELECT 
        id, email, name, avatar, age, height, weight, gender, 
        fitness_level, primary_goal, available_equipment, workout_frequency, 
        session_duration, injuries_limitations, preferred_workout_time, activity_level
      FROM users WHERE id = ?
    `, [req.user!.id]);

    // Parse available_equipment JSON
    if (updatedUser.available_equipment) {
      try {
        updatedUser.available_equipment = JSON.parse(updatedUser.available_equipment);
      } catch (e) {
        console.log('Failed to parse available_equipment:', updatedUser.available_equipment);
        updatedUser.available_equipment = [];
      }
    } else {
      updatedUser.available_equipment = [];
    }

    console.log('Profile update successful, returning user:', updatedUser);
    res.json(updatedUser);
  } catch (error) {
    console.error('Update profile error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : 'No stack trace';
    console.error('Error details:', errorMessage);
    console.error('Stack trace:', errorStack);
    res.status(500).json({ error: 'Failed to update profile', details: errorMessage });
  }
});

export default router;
