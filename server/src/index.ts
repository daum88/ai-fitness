import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth';
import workoutRoutes from './routes/workouts';
import aiRoutes from './routes/ai';
import wellnessRoutes from './routes/wellness';
import achievementsRoutes from './routes/achievements';
import bodyCompositionRoutes from './routes/bodyComposition';
import exerciseLibraryRoutes from './routes/exerciseLibrary';
import visionRoutes from './routes/vision';
import Database from './database';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
const initDatabase = async () => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    await db.init();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
};

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/wellness', wellnessRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/body-composition', bodyCompositionRoutes);
app.use('/api/exercise-library', exerciseLibraryRoutes);
app.use('/api/vision', visionRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
const startServer = async () => {
  await initDatabase();
  
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
};

startServer().catch(console.error);
