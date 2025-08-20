import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { theme } from '../../config/theme';
import { ArrowLeft, Play, Edit2, Save, X, RefreshCw } from 'lucide-react';
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import ExerciseSubstituteAI from '../../components/ai/ExerciseSubstituteAIWorkout';

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
  rest_time: number;
  instructions?: string;
  equipment?: string[];
  muscle_groups?: string[];
}

interface WorkoutDay {
  name: string;
  exercises: Exercise[];
}

interface WorkoutPlan {
  id?: string;
  name: string;
  description: string;
  days?: WorkoutDay[];
  exercises?: Exercise[];
  daysPerWeek?: number;
  scheduledDays?: string[];
  userId?: string;
  difficulty?: string;
  estimatedDuration?: number;
  createdAt?: any;
  updatedAt?: any;
}

const WorkoutPlanDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useFirebaseAuth();
  
  const [plan, setPlan] = useState<WorkoutPlan | null>(location.state?.plan || null);
  const [loading, setLoading] = useState(!plan);
  const [editingExercise, setEditingExercise] = useState<string | null>(null);
  const [showSubstituteAI, setShowSubstituteAI] = useState<string | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  useEffect(() => {
    if (!plan && id && user) {
      loadPlan();
    }
  }, [id, plan, user]);

  const loadPlan = async () => {
    if (!user || !id) return;
    
    try {
      setLoading(true);
      let foundPlan = null;
      
      // First try to get the specific plan
      try {
        foundPlan = await firebaseApi.getWorkoutPlan(id);
      } catch (directLookupError) {
        console.warn('Direct plan lookup failed, trying alternative methods', directLookupError);
      }
      
      // If direct lookup fails, try getting all plans
      if (!foundPlan) {
        const plans = await firebaseApi.getUserWorkoutPlans(user.uid);
        console.log('📋 Available plans:', plans.length);
        foundPlan = plans.find(p => p.id === id);
      }
      
      if (foundPlan) {
        console.log('✅ Found plan:', foundPlan.name);
        
        // Create a plan with the expected structure
        const convertedPlan = {
          ...foundPlan,
          id: foundPlan.id || id,
          exercises: Array.isArray(foundPlan.exercises) ? 
            foundPlan.exercises.map((e: any) => ({
              id: e.id || `ex-${Date.now()}-${Math.random()}`,
              name: e.name || "Exercise",
              sets: e.sets || 3,
              reps: e.reps || 10,
              rest_time: e.rest_time || 60,
            })) : [],
          days: [
            {
              name: "Day 1",
              exercises: Array.isArray(foundPlan.exercises) ? 
                foundPlan.exercises.map((e: any) => ({
                  id: e.id || `ex-${Date.now()}`,
                  name: e.name || "Exercise",
                  sets: e.sets || 3,
                  reps: e.reps || 10,
                  rest_time: e.rest_time || 60,
                })) : []
            }
          ]
        };
        
        setPlan(convertedPlan);
      } else {
        console.error('❌ Plan not found');
        navigate('/workout-plans');
      }
    } catch (error) {
      console.error('Failed to load workout plan:', error);
      navigate('/workout-plans');
    } finally {
      setLoading(false);
    }
  };

  const updateExercise = (dayIndex: number, exerciseIndex: number, updates: Partial<Exercise>) => {
    if (!plan || !plan.days || !plan.days[dayIndex]) return;
    
    const updatedPlan = { ...plan };
    updatedPlan.days = [...(plan.days || [])];
    updatedPlan.days[dayIndex] = { ...(plan.days[dayIndex] || { name: 'Day', exercises: [] }) };
    updatedPlan.days[dayIndex].exercises = [...(plan.days[dayIndex]?.exercises || [])];
    if (updatedPlan.days[dayIndex].exercises[exerciseIndex]) {
      updatedPlan.days[dayIndex].exercises[exerciseIndex] = {
        ...plan.days[dayIndex]?.exercises[exerciseIndex],
        ...updates
      };
    }
    
    setPlan(updatedPlan);
  };

  const savePlan = async () => {
    if (!plan) return;
    
    try {
      // For now, just save locally. In a real app, you'd save to backend
      console.log('Saving plan:', plan);
      alert('Plan saved successfully!');
    } catch (error) {
      console.error('Failed to save plan:', error);
      alert('Failed to save plan. Please try again.');
    }
  };

  const startWorkout = (dayIndex: number) => {
    if (!plan) return;
    
    console.log('🚀 Plan object:', plan);
    console.log('🚀 Plan ID:', plan.id, 'Type:', typeof plan.id);
    
    // Create the day data in the format ExecuteWorkout expects
    const dayData = {
      name: plan.days?.[dayIndex]?.name || 'Workout Day',
      exercises: plan.days?.[dayIndex]?.exercises || [],
      day: plan.days?.[dayIndex]?.name || 'Workout Day'
    };
    
    console.log('🚀 Starting workout for day:', dayData.name);
    console.log('📋 Day exercises:', dayData.exercises);
    console.log('🔗 Navigating to:', `/execute-workout/${plan.id}`);
    
    navigate(`/execute-workout/${plan.id}`, { 
      state: { 
        selectedDay: dayIndex,
        dayData: dayData,
        planName: plan.name 
      } 
    });
  };

  const handleSubstitute = (dayIndex: number, exerciseIndex: number, newExercise: any) => {
    updateExercise(dayIndex, exerciseIndex, {
      name: newExercise.name,
      instructions: newExercise.instructions,
      equipment: newExercise.equipment,
      muscle_groups: newExercise.target ? [newExercise.target] : []
    });
    setShowSubstituteAI(null);
  };

  if (loading) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px' }}>Loading workout plan...</div>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px' }}>Workout plan not found</div>
          <button
            onClick={() => navigate('/workout-plans')}
            style={{
              background: theme.accent,
              color: '#000',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '25px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            Back to Workout Plans
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '30px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => navigate('/workout-plans')}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                padding: '12px',
                borderRadius: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 style={{ 
                fontSize: '32px', 
                fontWeight: '700', 
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: '0 0 8px 0'
              }}>
                {plan.name}
              </h1>
              <p style={{ color: '#888', margin: 0 }}>{plan.description}</p>
            </div>
          </div>
          
          <button
            onClick={savePlan}
            style={{
              background: theme.accent,
              color: '#000',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '25px',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Save size={18} />
            Save Changes
          </button>
        </div>

        {/* Workout Days */}
        <div style={{ display: 'grid', gap: '24px' }}>
          {plan.days?.map((day, dayIndex) => (
            <div
              key={dayIndex}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
              }}
            >
              {/* Day Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px'
              }}>
                <h2 style={{
                  fontSize: '24px',
                  fontWeight: '600',
                  color: theme.accent,
                  margin: 0
                }}>
                  {day.name}
                </h2>
                <button
                  onClick={() => startWorkout(dayIndex)}
                  style={{
                    background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Play size={16} />
                  Start Workout
                </button>
              </div>

              {/* Exercises */}
              <div style={{ display: 'grid', gap: '16px' }}>
                {day.exercises?.map((exercise, exerciseIndex) => (
                  <div
                    key={exerciseIndex}
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}>
                      <h3 style={{
                        fontSize: '18px',
                        fontWeight: '600',
                        color: '#ffffff',
                        margin: 0
                      }}>
                        {exercise.name}
                      </h3>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => setEditingExercise(`${dayIndex}-${exerciseIndex}`)}
                          style={{
                            background: 'rgba(255, 215, 0, 0.2)',
                            border: '1px solid rgba(255, 215, 0, 0.3)',
                            color: theme.accent,
                            padding: '6px',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => setShowSubstituteAI(`${dayIndex}-${exerciseIndex}`)}
                          style={{
                            background: 'rgba(76, 175, 80, 0.2)',
                            border: '1px solid rgba(76, 175, 80, 0.3)',
                            color: '#4CAF50',
                            padding: '6px',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <RefreshCw size={14} />
                        </button>
                      </div>
                    </div>

                    {editingExercise === `${dayIndex}-${exerciseIndex}` ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#888' }}>Sets</label>
                          <input
                            type="number"
                            value={exercise.sets}
                            onChange={(e) => updateExercise(dayIndex, exerciseIndex, { sets: parseInt(e.target.value) || 0 })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              color: '#ffffff',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#888' }}>Reps</label>
                          <input
                            type="number"
                            value={exercise.reps}
                            onChange={(e) => updateExercise(dayIndex, exerciseIndex, { reps: parseInt(e.target.value) || 0 })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              color: '#ffffff',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#888' }}>Weight (kg)</label>
                          <input
                            type="number"
                            value={exercise.weight || ''}
                            onChange={(e) => updateExercise(dayIndex, exerciseIndex, { weight: parseFloat(e.target.value) || undefined })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              color: '#ffffff',
                              fontSize: '14px'
                            }}
                            placeholder="Optional"
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#888' }}>Rest (sec)</label>
                          <input
                            type="number"
                            value={exercise.rest_time}
                            onChange={(e) => updateExercise(dayIndex, exerciseIndex, { rest_time: parseInt(e.target.value) || 0 })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              color: '#ffffff',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                        <button
                          onClick={() => setEditingExercise(null)}
                          style={{
                            background: theme.accent,
                            color: '#000',
                            border: 'none',
                            padding: '8px',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <Save size={16} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ color: '#888' }}>
                          {exercise.sets} sets × {exercise.reps} reps
                          {exercise.weight && ` @ ${exercise.weight}kg`}
                          {exercise.rest_time && ` • Rest: ${exercise.rest_time}s`}
                        </span>
                      </div>
                    )}

                    {exercise.instructions && (
                      <p style={{ 
                        color: '#aaa', 
                        fontSize: '14px', 
                        margin: '8px 0 0 0',
                        fontStyle: 'italic'
                      }}>
                        {exercise.instructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Exercise Substitute AI Modal */}
        {showSubstituteAI && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '20px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
              borderRadius: '20px',
              padding: '24px',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '80vh',
              overflow: 'auto',
              position: 'relative'
            }}>
              <button
                onClick={() => setShowSubstituteAI(null)}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
              
              <h3 style={{ color: theme.accent, marginBottom: '20px' }}>
                Find Exercise Substitute
              </h3>
              
              <ExerciseSubstituteAI
                onSubstituteSelected={(exercise: any) => {
                  const [dayIndex, exerciseIndex] = showSubstituteAI.split('-').map(Number);
                  handleSubstitute(dayIndex, exerciseIndex, exercise);
                }}
                currentExercise={(() => {
                  const [dayIndex, exerciseIndex] = showSubstituteAI.split('-').map(Number);
                  const exercise = plan.days?.[dayIndex]?.exercises[exerciseIndex];
                  return exercise ? {
                    name: exercise.name,
                    sets: exercise.sets,
                    reps: exercise.reps,
                    weight: exercise.weight || 0
                  } : {
                    name: 'Unknown Exercise',
                    sets: 0,
                    reps: 0,
                    weight: 0
                  };
                })()}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkoutPlanDetail;
