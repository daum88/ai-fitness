// 🚀 AI FITNESS OFFLINE WORKOUT LOGGER
// Component for logging workouts with offline support

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Minus, Save, Clock, Zap, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import useOffline from '../../hooks/useOffline';
import { theme } from '../../config/theme';

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
  duration?: number;
  completed: boolean;
}

interface WorkoutLog {
  id: string;
  name: string;
  date: string;
  exercises: Exercise[];
  totalDuration: number;
  notes: string;
}

const OfflineWorkoutLogger: React.FC = () => {
  const [workoutName, setWorkoutName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentExercise, setCurrentExercise] = useState('');
  const [notes, setNotes] = useState('');
  const [workoutStartTime, setWorkoutStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [savedWorkouts, setSavedWorkouts] = useState<WorkoutLog[]>([]);
  
  const {
    isOnline,
    saveWorkoutOffline,
    getOfflineWorkouts,
    queueAction,
    pendingActions
  } = useOffline();

  // Load saved workouts on component mount
  useEffect(() => {
    const loadSavedWorkouts = async () => {
      try {
        const workouts = await getOfflineWorkouts() as WorkoutLog[];
        setSavedWorkouts(workouts || []);
      } catch (error) {
        console.error('❌ Failed to load saved workouts:', error);
      }
    };
    
    loadSavedWorkouts();
  }, [getOfflineWorkouts]);

  // Timer for workout duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isWorkoutActive && workoutStartTime) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - workoutStartTime.getTime());
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isWorkoutActive, workoutStartTime]);

  // Start workout
  const startWorkout = () => {
    setWorkoutStartTime(new Date());
    setIsWorkoutActive(true);
    setElapsedTime(0);
  };

  // Stop workout
  const stopWorkout = () => {
    setIsWorkoutActive(false);
  };

  // Add exercise to workout
  const addExercise = () => {
    if (!currentExercise.trim()) return;
    
    const newExercise: Exercise = {
      id: Date.now().toString(),
      name: currentExercise.trim(),
      sets: 1,
      reps: 10,
      weight: 0,
      completed: false
    };
    
    setExercises([...exercises, newExercise]);
    setCurrentExercise('');
  };

  // Update exercise
  const updateExercise = (id: string, field: keyof Exercise, value: any) => {
    setExercises(exercises.map(ex => 
      ex.id === id ? { ...ex, [field]: value } : ex
    ));
  };

  // Remove exercise
  const removeExercise = (id: string) => {
    setExercises(exercises.filter(ex => ex.id !== id));
  };

  // Save workout
  const saveWorkout = async () => {
    if (!workoutName.trim() || exercises.length === 0) {
      alert('Please add a workout name and at least one exercise');
      return;
    }
    
    const workoutLog: WorkoutLog = {
      id: Date.now().toString(),
      name: workoutName.trim(),
      date: new Date().toISOString(),
      exercises,
      totalDuration: Math.floor(elapsedTime / 1000),
      notes: notes.trim()
    };
    
    try {
      // Save offline first
      await saveWorkoutOffline(workoutLog);
      
      // Update local state
      setSavedWorkouts([workoutLog, ...savedWorkouts]);
      
      // Clear form
      setWorkoutName('');
      setExercises([]);
      setNotes('');
      stopWorkout();
      
      // Show success message
      alert('Workout saved successfully!' + (isOnline ? '' : ' (Will sync when online)'));
      
    } catch (error) {
      console.error('❌ Failed to save workout:', error);
      alert('Failed to save workout. Please try again.');
    }
  };

  // Format time
  const formatTime = (milliseconds: number): string => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    }
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ background: theme.bg, minHeight: '100vh', padding: '20px' }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px', 
        marginBottom: '24px',
        color: '#fff'
      }}>
        <Link to="/dashboard" style={{ color: theme.accent }}>
          <ArrowLeft size={24} />
        </Link>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>
          Offline Workout Logger
        </h1>
        
        {/* Connection status */}
        <div style={{
          marginLeft: 'auto',
          padding: '8px 16px',
          borderRadius: '20px',
          fontSize: '14px',
          fontWeight: '600',
          backgroundColor: isOnline ? '#10B981' : '#F59E0B',
          color: 'white'
        }}>
          {isOnline ? '🟢 Online' : '📱 Offline'}
          {pendingActions > 0 && ` (${pendingActions} pending)`}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        {/* Workout Form */}
        <div style={{
          flex: 1,
          minWidth: '400px',
          background: '#1a1a1a',
          border: '1px solid #333',
          borderRadius: '12px',
          padding: '24px'
        }}>
          <h2 style={{ color: '#fff', marginBottom: '20px', fontSize: '20px' }}>
            📝 Current Workout
          </h2>

          {/* Workout Name */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ color: '#ccc', display: 'block', marginBottom: '8px', fontSize: '14px' }}>
              Workout Name
            </label>
            <input
              type="text"
              value={workoutName}
              onChange={(e) => setWorkoutName(e.target.value)}
              placeholder="e.g., Upper Body Strength"
              style={{
                width: '100%',
                padding: '12px',
                background: '#2a2a2a',
                border: '1px solid #444',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px'
              }}
            />
          </div>

          {/* Timer */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '20px',
            padding: '16px',
            background: '#2a2a2a',
            borderRadius: '8px'
          }}>
            <Clock style={{ color: theme.accent }} size={20} />
            <div>
              <div style={{ color: '#fff', fontSize: '24px', fontWeight: 'bold' }}>
                {formatTime(elapsedTime)}
              </div>
              <div style={{ color: '#888', fontSize: '12px' }}>
                {isWorkoutActive ? 'Workout in progress' : 'Ready to start'}
              </div>
            </div>
            <button
              onClick={isWorkoutActive ? stopWorkout : startWorkout}
              style={{
                marginLeft: 'auto',
                padding: '8px 16px',
                background: isWorkoutActive ? '#EF4444' : '#10B981',
                border: 'none',
                borderRadius: '6px',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {isWorkoutActive ? 'Stop' : 'Start'}
            </button>
          </div>

          {/* Add Exercise */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ color: '#ccc', display: 'block', marginBottom: '8px', fontSize: '14px' }}>
              Add Exercise
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={currentExercise}
                onChange={(e) => setCurrentExercise(e.target.value)}
                placeholder="Exercise name"
                onKeyPress={(e) => e.key === 'Enter' && addExercise()}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#2a2a2a',
                  border: '1px solid #444',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px'
                }}
              />
              <button
                onClick={addExercise}
                style={{
                  padding: '12px',
                  background: theme.accent,
                  border: 'none',
                  borderRadius: '8px',
                  color: '#000',
                  cursor: 'pointer'
                }}
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          {/* Exercise List */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ color: '#fff', marginBottom: '12px', fontSize: '16px' }}>
              Exercises ({exercises.length})
            </h3>
            {exercises.length === 0 ? (
              <p style={{ color: '#888', textAlign: 'center', padding: '20px' }}>
                No exercises added yet
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {exercises.map((exercise) => (
                  <div
                    key={exercise.id}
                    style={{
                      background: '#2a2a2a',
                      border: '1px solid #444',
                      borderRadius: '8px',
                      padding: '16px'
                    }}
                  >
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}>
                      <h4 style={{ color: '#fff', margin: 0, fontSize: '16px' }}>
                        {exercise.name}
                      </h4>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => updateExercise(exercise.id, 'completed', !exercise.completed)}
                          style={{
                            padding: '4px 8px',
                            background: exercise.completed ? '#10B981' : '#6B7280',
                            border: 'none',
                            borderRadius: '4px',
                            color: 'white',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          {exercise.completed ? '✓' : '○'}
                        </button>
                        <button
                          onClick={() => removeExercise(exercise.id)}
                          style={{
                            padding: '4px 8px',
                            background: '#EF4444',
                            border: 'none',
                            borderRadius: '4px',
                            color: 'white',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      {/* Sets */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: '#ccc', fontSize: '14px' }}>Sets:</span>
                        <button
                          onClick={() => updateExercise(exercise.id, 'sets', Math.max(1, exercise.sets - 1))}
                          style={{
                            width: '24px',
                            height: '24px',
                            background: '#444',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#fff',
                            cursor: 'pointer'
                          }}
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ color: '#fff', fontSize: '16px', minWidth: '20px', textAlign: 'center' }}>
                          {exercise.sets}
                        </span>
                        <button
                          onClick={() => updateExercise(exercise.id, 'sets', exercise.sets + 1)}
                          style={{
                            width: '24px',
                            height: '24px',
                            background: '#444',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#fff',
                            cursor: 'pointer'
                          }}
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Reps */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: '#ccc', fontSize: '14px' }}>Reps:</span>
                        <button
                          onClick={() => updateExercise(exercise.id, 'reps', Math.max(1, exercise.reps - 1))}
                          style={{
                            width: '24px',
                            height: '24px',
                            background: '#444',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#fff',
                            cursor: 'pointer'
                          }}
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ color: '#fff', fontSize: '16px', minWidth: '20px', textAlign: 'center' }}>
                          {exercise.reps}
                        </span>
                        <button
                          onClick={() => updateExercise(exercise.id, 'reps', exercise.reps + 1)}
                          style={{
                            width: '24px',
                            height: '24px',
                            background: '#444',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#fff',
                            cursor: 'pointer'
                          }}
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Weight */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: '#ccc', fontSize: '14px' }}>Weight:</span>
                        <input
                          type="number"
                          value={exercise.weight || 0}
                          onChange={(e) => updateExercise(exercise.id, 'weight', parseFloat(e.target.value) || 0)}
                          style={{
                            width: '60px',
                            padding: '4px 8px',
                            background: '#333',
                            border: '1px solid #555',
                            borderRadius: '4px',
                            color: '#fff',
                            fontSize: '14px'
                          }}
                        />
                        <span style={{ color: '#888', fontSize: '12px' }}>kg</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ color: '#ccc', display: 'block', marginBottom: '8px', fontSize: '14px' }}>
              Workout Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did the workout feel? Any observations..."
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                background: '#2a2a2a',
                border: '1px solid #444',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Save Button */}
          <button
            onClick={saveWorkout}
            disabled={!workoutName.trim() || exercises.length === 0}
            style={{
              width: '100%',
              padding: '16px',
              background: (!workoutName.trim() || exercises.length === 0) ? '#444' : theme.accent,
              border: 'none',
              borderRadius: '8px',
              color: (!workoutName.trim() || exercises.length === 0) ? '#888' : '#000',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: (!workoutName.trim() || exercises.length === 0) ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <Save size={20} />
            Save Workout {!isOnline && '(Offline)'}
          </button>
        </div>

        {/* Saved Workouts */}
        <div style={{
          flex: 1,
          minWidth: '300px',
          background: '#1a1a1a',
          border: '1px solid #333',
          borderRadius: '12px',
          padding: '24px'
        }}>
          <h2 style={{ color: '#fff', marginBottom: '20px', fontSize: '20px' }}>
            📋 Saved Workouts ({savedWorkouts.length})
          </h2>

          {savedWorkouts.length === 0 ? (
            <p style={{ color: '#888', textAlign: 'center', padding: '40px 20px' }}>
              No saved workouts yet.
              <br />
              Complete your first workout to see it here!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {savedWorkouts.slice(0, 10).map((workout) => (
                <div
                  key={workout.id}
                  style={{
                    background: '#2a2a2a',
                    border: '1px solid #444',
                    borderRadius: '8px',
                    padding: '16px'
                  }}
                >
                  <div style={{ marginBottom: '8px' }}>
                    <h3 style={{ color: '#fff', margin: 0, fontSize: '16px', marginBottom: '4px' }}>
                      {workout.name}
                    </h3>
                    <p style={{ color: '#888', margin: 0, fontSize: '12px' }}>
                      {new Date(workout.date).toLocaleDateString()} at {new Date(workout.date).toLocaleTimeString()}
                    </p>
                  </div>
                  
                  <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '8px',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Target size={14} style={{ color: theme.accent }} />
                      <span style={{ color: '#ccc', fontSize: '12px' }}>
                        {workout.exercises.length} exercises
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} style={{ color: theme.accent }} />
                      <span style={{ color: '#ccc', fontSize: '12px' }}>
                        {Math.floor(workout.totalDuration / 60)}m {workout.totalDuration % 60}s
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Zap size={14} style={{ color: theme.accent }} />
                      <span style={{ color: '#ccc', fontSize: '12px' }}>
                        {workout.exercises.filter(ex => ex.completed).length}/{workout.exercises.length} completed
                      </span>
                    </div>
                  </div>

                  {workout.notes && (
                    <p style={{ 
                      color: '#aaa', 
                      fontSize: '12px', 
                      margin: '8px 0 0 0',
                      fontStyle: 'italic'
                    }}>
                      "{workout.notes}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OfflineWorkoutLogger;
