import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp, ArrowLeft, Timer, Check, Eye, EyeOff, RefreshCw, Activity, Edit3, Save, X } from 'lucide-react';
import AIFormAnalyzer from '../../components/ai/AIFormAnalyzer';
import ExerciseSubstituteAIWorkout from '../../components/ai/ExerciseSubstituteAIWorkoutEnhanced';
import ExerciseGif from '../../components/ui/ExerciseGif';
// import { apiService } from '../../services/api'; // Removing this in favor of Firebase
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';

interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  exercises: Exercise[];
  days?: Array<{
    day: number;
    name: string;
    description?: string;
    exercises: any[];
  }>;
}

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
  rest_time: number;
  order: number;
}

// Simple interface for tracking performed exercises
interface PerformedExercise {
  exercise_id: string;
  sets_done: number;
  reps_done: number;
  weight_done: number;
  duration: number;
}

// Simple interface for form analysis
interface FormAnalysis {
  formScore: number;
  feedback: string | string[];
  form_score?: number;
}

interface ExerciseLog {
  id: string;
  log_id: string;
  exercise_id: string;
  sets_done: number;
  reps_done: number;
  weight_done: number;
  duration: number;
}

const ExecuteWorkout: React.FC = () => {
  const { id: planId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useFirebaseAuth();
  
  // Get day-specific data if available
  const { selectedDay, dayData } = location.state || {};
  
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [restTime, setRestTime] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set());
  const [performedExercises, setPerformedExercises] = useState<PerformedExercise[]>([]);
  const [editingExercise, setEditingExercise] = useState<string | null>(null);
  const [tempValues, setTempValues] = useState<{ sets: number; reps: number; weight: number }>({
    sets: 0,
    reps: 0,
    weight: 0
  });
  
  // AI Form Analysis State
  const [isAIAnalysisActive, setIsAIAnalysisActive] = useState(false);
  const [currentFormAnalysis, setCurrentFormAnalysis] = useState<FormAnalysis | null>(null);
  const [aiRepCount, setAiRepCount] = useState(0);
  
  // Exercise Substitute AI State
  const [showSubstituteAI, setShowSubstituteAI] = useState(false);
  
  // Add Exercise Modal State
  const [showAddExercise, setShowAddExercise] = useState(false);
  
  // Workout timing state
  const [workoutStartTime, setWorkoutStartTime] = useState<number | null>(null);
  
  const [isWorkoutStarted, setIsWorkoutStarted] = useState(false);

  useEffect(() => {
    const loadPlan = async () => {
      try {
        if (!user) return;
        
        // Load the actual workout plan from Firebase
        const workoutPlans = await firebaseApi.getUserWorkoutPlans(user.uid);
        console.log('🔍 Looking for plan with ID:', planId, 'Type:', typeof planId);
        console.log('📋 Available plans:', workoutPlans.map(p => ({ id: p.id, type: typeof p.id, name: p.name })));
        
        // Find plan by string ID (Firebase uses string IDs)
        const currentPlan = workoutPlans.find(p => p.id === planId);
        
        if (!currentPlan) {
          console.error('❌ Workout plan not found. Looking for ID:', planId);
          console.error('📋 Available plan IDs:', workoutPlans.map(p => p.id));
          navigate('/workout-plans');
          return;
        }
        
        console.log('✅ Found workout plan:', currentPlan.name);

        let exercises = [];
        let planName = currentPlan.name;
        let planDescription = currentPlan.description;

        // If this is an AI plan with day-specific data from WorkoutPlanDetail
        if (dayData && dayData.exercises) {
          exercises = dayData.exercises.map((exercise: any, index: number) => ({
            id: `day_${selectedDay}_${index}`,
            name: exercise.name,
            sets: exercise.sets,
            reps: exercise.reps,
            weight: exercise.weight || 0,
            rest_time: exercise.rest_time || 60,
            order: index + 1
          }));
          planName = `${currentPlan.name} - ${dayData.day || `Day ${selectedDay + 1}`}`;
          planDescription = dayData.description || currentPlan.description;
        } else if (currentPlan && 'days' in currentPlan && Array.isArray(currentPlan.days) && currentPlan.days.length > 0) {
          // This is a multi-day plan but no specific day was selected
          // Redirect to the plan detail page to choose a day
          console.log('🔄 Multi-day plan detected, redirecting to plan details');
          navigate(`/workout-plans/${currentPlan.id}`);
          return;
        } else {
          // Use regular exercises - convert server format to component format
          console.log('🔧 Converting server exercises:', currentPlan.exercises);
          exercises = (currentPlan.exercises || []).map((exercise: any, index: number) => ({
            id: `exercise_${currentPlan.id || 'unknown'}_${index}`,
            name: exercise.name,
            sets: exercise.sets,
            reps: exercise.reps,
            weight: exercise.weight || 0,
            rest_time: exercise.rest || 60, // Server uses 'rest', component expects 'rest_time'
            order: index + 1
          }));
          console.log('✅ Converted exercises:', exercises);
        }

        const processedPlan: WorkoutPlan = {
          id: currentPlan.id || String(Date.now()), // Fallback ID if none exists
          name: planName,
          description: planDescription,
          exercises: exercises
        };

        console.log('🎯 Setting processed plan:', processedPlan);
        console.log('🎯 Plan has', exercises.length, 'exercises');
        console.log('🎯 Day data provided:', !!dayData);
        console.log('🎯 Selected day:', selectedDay);
        
        setPlan(processedPlan);
        
        // Set workout start time when plan is loaded
        setWorkoutStartTime(Date.now());
        setIsWorkoutStarted(true);
        
        console.log('✅ Plan set successfully, should show workout interface');
        
        // Initialize performed exercises with planned values using simple interface
        const initialPerformed: PerformedExercise[] = exercises.map((exercise: Exercise) => ({
          exercise_id: exercise.id,
          sets_done: exercise.sets,
          reps_done: exercise.reps,
          weight_done: exercise.weight || 0,
          duration: 0
        }));
        setPerformedExercises(initialPerformed);
        
        console.log('✅ Performed exercises initialized:', initialPerformed.length);
      } catch (error) {
        console.error('❌ Error loading workout plan:', error);
        console.error('❌ Error type:', typeof error);
        console.error('❌ Error message:', error instanceof Error ? error.message : 'Unknown error');
        
        // Show proper error state instead of fallback mock data
        console.log('⚠️ Unable to load workout plan. Please check connection.');
        console.error('Unable to load workout plan. Please check your connection and try again.');
        // Don't set mock data - let user know there's an issue
      }
    };

    if (planId) {
      loadPlan();
    }
  }, [planId, selectedDay, dayData, navigate]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isResting && restTime > 0) {
      interval = setInterval(() => {
        setRestTime(prev => {
          if (prev <= 1) {
            setIsResting(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isResting, restTime]);

  const startRest = () => {
    if (plan && currentExerciseIndex < plan.exercises.length) {
      const exercise = plan.exercises[currentExerciseIndex];
      setRestTime(exercise.rest_time);
      setIsResting(true);
    }
  };

  const skipRest = () => {
    setIsResting(false);
    setRestTime(0);
  };

  const completeSet = () => {
    if (plan && currentExerciseIndex < plan.exercises.length) {
      const exercise = plan.exercises[currentExerciseIndex];
      
      if (currentSet < exercise.sets) {
        setCurrentSet(prev => prev + 1);
        startRest();
      } else {
        // Exercise completed
        setCompletedExercises(prev => new Set(prev).add(exercise.id));
        
        if (currentExerciseIndex < plan.exercises.length - 1) {
          setCurrentExerciseIndex(prev => prev + 1);
          setCurrentSet(1);
        }
      }
    }
  };

  const editExercise = (exerciseId: string) => {
    const performed = performedExercises.find(p => p.exercise_id === exerciseId);
    if (performed) {
      setEditingExercise(exerciseId);
      setTempValues({
        sets: performed.sets_done,
        reps: performed.reps_done,
        weight: performed.weight_done
      });
    }
  };

  const saveExerciseEdit = () => {
    if (editingExercise) {
      setPerformedExercises(prev => 
        prev.map(p => 
          p.exercise_id === editingExercise 
            ? { ...p, sets_done: tempValues.sets, reps_done: tempValues.reps, weight_done: tempValues.weight }
            : p
        )
      );
      setEditingExercise(null);
    }
  };

  const cancelExerciseEdit = () => {
    setEditingExercise(null);
  };

  // AI Form Analysis Callbacks
  const handleFormAnalysis = (analysis: FormAnalysis) => {
    setCurrentFormAnalysis(analysis);
  };

  const handleRepCount = (count: number) => {
    setAiRepCount(count);
  };

  const toggleAIAnalysis = () => {
    setIsAIAnalysisActive(!isAIAnalysisActive);
    // Reset AI state when toggling
    if (isAIAnalysisActive) {
      setCurrentFormAnalysis(null);
      setAiRepCount(0);
    }
  };

  const completeWorkout = async () => {
    console.log('🏁 completeWorkout function called');
    if (!plan) {
      console.error('❌ No plan available to complete workout');
      return;
    }
    
    console.log('🔍 Current plan:', plan);
    console.log('🔍 Current performedExercises:', performedExercises);
    console.log('🔍 Current completedExercises:', completedExercises);
    
    try {
      console.log('🏁 Completing workout...');
      
      // Prepare exercise logs with actual performed values
      const exerciseLogsData = performedExercises.map(performed => ({
        exercise_id: performed.exercise_id,
        exercise_name: plan.exercises.find(e => e.id === performed.exercise_id)?.name || 'Exercise',
        sets_done: performed.sets_done,
        reps_done: performed.reps_done,
        weight_done: performed.weight_done,
        duration: performed.duration
      }));

      // Calculate workout duration
      const workoutEndTime = Date.now();
      const durationMs = workoutEndTime - (workoutStartTime || workoutEndTime);
      const workoutDuration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
      
      // Prepare workout log data
      const workoutLogData = {
        plan_id: plan.id,
        date: new Date().toISOString().split('T')[0],
        duration_minutes: Math.max(workoutDuration, 1), // At least 1 minute
        exercises_count: completedExercises.size,
        exercise_logs: exerciseLogsData
      };

      console.log('💾 Saving workout log:', workoutLogData);
      
      // Save to Firebase
      if (user) {
        const savedWorkoutId = await firebaseApi.logWorkout(user.uid, {
          name: plan.name,
          planId: plan.id,
          date: new Date().toISOString(),
          duration: workoutLogData.duration_minutes,
          exercises: workoutLogData.exercise_logs.map(log => ({
            id: log.exercise_id,
            name: log.exercise_name || 'Unknown Exercise',
            sets: log.sets_done,
            reps: log.reps_done,
            weight: log.weight_done || 0
          })),
          exercisesCount: workoutLogData.exercises_count
        });
        console.log('✅ Workout saved successfully to Firebase:', savedWorkoutId);
      } else {
        console.error('❌ Cannot save workout - no user logged in');
        alert('You must be logged in to save workouts');
      }
      console.log('🚀 Navigating to workout plans...');
      
      // Navigate back to workout plans
      navigate('/workout-plans');
    } catch (error) {
      console.error('❌ Error completing workout:', error);
      alert('Failed to save workout. Please try again.');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubstituteSelected = (substitute: any) => {
    console.log('Exercise substitute selected:', substitute);
    // Here you could update the current exercise with the substitute
    // For now, we'll just log it and hide the substitute AI
    setShowSubstituteAI(false);
    alert(`Substitute selected: ${substitute.name}\nReason: ${substitute.reason}`);
  };

  if (!plan) {
    console.log('⚠️ Plan is null/undefined, showing loading screen');
    console.log('⚠️ PlanId from params:', planId);
    console.log('⚠️ DayData available:', !!dayData);
    console.log('⚠️ SelectedDay:', selectedDay);
    
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f9fafb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="animate-spin" style={{
            borderRadius: '50%',
            height: '128px',
            width: '128px',
            borderBottom: '2px solid #2563eb',
            margin: '0 auto'
          }}></div>
          <p style={{ marginTop: '16px', color: '#4b5563' }}>Loading workout...</p>
          <p style={{ marginTop: '8px', color: '#9ca3af', fontSize: '14px' }}>Plan ID: {planId}</p>
          <p style={{ marginTop: '4px', color: '#9ca3af', fontSize: '14px' }}>Day Data: {dayData ? 'Yes' : 'No'}</p>
        </div>
      </div>
    );
  }

  const currentExercise = plan.exercises[currentExerciseIndex];
  const isWorkoutComplete = currentExerciseIndex >= plan.exercises.length;

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px 20px 120px 20px' // Added bottom padding for menu
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: '20px'
        }}>
          <h1 style={{
            margin: '0 0 16px 0',
            fontSize: '24px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            {plan.name}
          </h1>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '16px',
            fontSize: '14px',
            color: '#cccccc'
          }}>
            <span>Exercise {Math.min(currentExerciseIndex + 1, plan.exercises.length)} of {plan.exercises.length}</span>
            <span>{completedExercises.size} completed</span>
          </div>
          <div style={{
            width: '100%',
            height: '8px',
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%',
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              borderRadius: '20px',
              transition: 'all 0.3s ease',
              width: `${(completedExercises.size / plan.exercises.length) * 100}%`
            }}></div>
          </div>
        </div>

        {/* Persistent Action Bar */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '16px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: '20px',
          display: 'flex',
          gap: '12px'
        }}>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to end this workout? Your progress will be saved.')) {
                completeWorkout();
              }
            }}
            style={{
              flex: 1,
              background: 'rgba(255, 59, 48, 0.2)',
              color: '#ff6b6b',
              border: '1px solid rgba(255, 59, 48, 0.3)',
              borderRadius: '12px',
              padding: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 59, 48, 0.3)';
              e.currentTarget.style.borderColor = '#ff3b30';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 59, 48, 0.2)';
              e.currentTarget.style.borderColor = 'rgba(255, 59, 48, 0.3)';
            }}
          >
            End Workout
          </button>
          
          <button
            onClick={() => setShowAddExercise(true)}
            style={{
              flex: 1,
              background: 'rgba(0, 122, 255, 0.2)',
              color: '#007AFF',
              border: '1px solid rgba(0, 122, 255, 0.3)',
              borderRadius: '12px',
              padding: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(0, 122, 255, 0.3)';
              e.currentTarget.style.borderColor = '#007AFF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(0, 122, 255, 0.2)';
              e.currentTarget.style.borderColor = 'rgba(0, 122, 255, 0.3)';
            }}
          >
            Add Exercise
          </button>
        </div>

        {/* Rest Timer */}
        {isResting && (
          <div style={{
            background: 'rgba(255, 159, 10, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 159, 10, 0.3)',
            borderRadius: '20px',
            padding: '24px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: '18px',
              fontWeight: '600',
              color: '#FF9F0A'
            }}>
              Rest Time
            </h3>
            <div style={{
              fontSize: '48px',
              fontWeight: '700',
              color: '#FF9F0A',
              marginBottom: '20px'
            }}>
              {formatTime(restTime)}
            </div>
            <button
              onClick={skipRest}
              style={{
                background: 'linear-gradient(135deg, #FF9F0A 0%, #FF8500 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '16px',
                padding: '12px 24px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              Skip Rest
            </button>
          </div>
        )}

        {/* Current Exercise */}
        {!isWorkoutComplete && currentExercise && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            marginBottom: '20px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px'
            }}>
              <h2 style={{
                margin: 0,
                fontSize: '20px',
                fontWeight: '700',
                color: '#ffffff'
              }}>
                {currentExercise.name}
              </h2>
              {completedExercises.has(currentExercise.id) && (
                <Check style={{ width: '24px', height: '24px', color: '#00C851' }} />
              )}
            </div>
            
            {/* Exercise Demonstration GIF */}
            <div style={{ marginBottom: '24px' }}>
              <ExerciseGif 
                exercise={{
                  name: currentExercise.name,
                  gifUrl: (currentExercise as any).gifUrl,
                  bodyPart: (currentExercise as any).bodyPart || 'General',
                  target: (currentExercise as any).target || 'Multiple'
                }}
                height="200px"
                showControls={true}
                autoPlay={false}
              />
            </div>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '16px',
              marginBottom: '24px'
            }}>
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '16px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#FFD700',
                  marginBottom: '4px'
                }}>
                  {currentSet}
                </div>
                <div style={{
                  fontSize: '12px',
                  color: '#cccccc'
                }}>
                  Set
                </div>
              </div>
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '16px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#FFD700',
                  marginBottom: '4px'
                }}>
                  {currentExercise.reps}
                </div>
                <div style={{
                  fontSize: '12px',
                  color: '#cccccc'
                }}>
                  Reps
                </div>
              </div>
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '16px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#FFD700',
                  marginBottom: '4px'
                }}>
                  {currentExercise.weight}kg
                </div>
                <div style={{
                  fontSize: '12px',
                  color: '#cccccc'
                }}>
                  Weight
                </div>
              </div>
            </div>

            {/* AI Form Analysis Toggle */}
            <div style={{ marginBottom: '16px' }}>
              <button
                onClick={toggleAIAnalysis}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: isAIAnalysisActive 
                    ? 'linear-gradient(135deg, #007AFF 0%, #0056CC 100%)'
                    : 'rgba(0, 122, 255, 0.1)',
                  color: isAIAnalysisActive ? '#ffffff' : '#007AFF',
                  border: `1px solid ${isAIAnalysisActive ? 'transparent' : 'rgba(0, 122, 255, 0.3)'}`,
                  borderRadius: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  if (!isAIAnalysisActive) {
                    e.currentTarget.style.background = 'rgba(0, 122, 255, 0.2)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isAIAnalysisActive) {
                    e.currentTarget.style.background = 'rgba(0, 122, 255, 0.1)';
                  }
                }}
              >
                {isAIAnalysisActive ? <EyeOff size={16} /> : <Eye size={16} />}
                {isAIAnalysisActive ? 'Disable AI Form Analysis' : 'Enable AI Form Analysis'}
              </button>
            </div>

            {/* Exercise Substitute AI Toggle */}
            <div style={{ marginBottom: '16px' }}>
              <button
                onClick={() => setShowSubstituteAI(!showSubstituteAI)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: showSubstituteAI 
                    ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                    : 'rgba(255, 215, 0, 0.1)',
                  color: showSubstituteAI ? '#000' : '#FFD700',
                  border: `1px solid ${showSubstituteAI ? 'transparent' : 'rgba(255, 215, 0, 0.3)'}`,
                  borderRadius: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease'
                }}
              >
                <RefreshCw size={16} />
                {showSubstituteAI ? 'Hide Exercise Alternatives' : 'Need Exercise Alternative?'}
              </button>
            </div>

            {/* Exercise Substitute AI Component */}
            <ExerciseSubstituteAIWorkout
              isVisible={showSubstituteAI}
              onClose={() => setShowSubstituteAI(false)}
              currentExercise={currentExercise}
              onSubstituteSelected={handleSubstituteSelected}
            />

            {/* AI Form Analysis Component */}
            {isAIAnalysisActive && (
              <div style={{ marginBottom: '24px' }}>
                <AIFormAnalyzer
                  exerciseName={currentExercise.name}
                  onAnalysisComplete={handleFormAnalysis}
                />
                
                {/* AI Feedback Display */}
                {currentFormAnalysis && (
                  <div style={{
                    marginTop: '16px',
                    padding: '16px',
                    background: 'rgba(0, 122, 255, 0.1)',
                    borderRadius: '12px',
                    border: '1px solid rgba(0, 122, 255, 0.3)'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px'
                    }}>
                      <h4 style={{ fontWeight: '600', color: '#1e40af' }}>Form Analysis</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Activity style={{ width: '16px', height: '16px', color: '#2563eb' }} />
                        <span style={{ fontSize: '14px', fontWeight: '500', color: '#1d4ed8' }}>
                          Score: {currentFormAnalysis.form_score || currentFormAnalysis.formScore || 0}/10
                        </span>
                      </div>
                    </div>
                    {currentFormAnalysis.feedback && Array.isArray(currentFormAnalysis.feedback) && currentFormAnalysis.feedback.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {currentFormAnalysis.feedback.map((feedback: any, index: number) => (
                          <p key={index} style={{ fontSize: '14px', color: '#1d4ed8' }}>
                            • {feedback}
                          </p>
                        ))}
                      </div>
                    )}
                    {typeof currentFormAnalysis.feedback === 'string' && currentFormAnalysis.feedback && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <p style={{ fontSize: '14px', color: '#1d4ed8' }}>
                          • {currentFormAnalysis.feedback}
                        </p>
                      </div>
                    )}
                    {aiRepCount > 0 && (
                      <div style={{ marginTop: '8px', fontSize: '14px', color: '#1d4ed8' }}>
                        AI Detected Reps: <span style={{ fontWeight: '600' }}>{aiRepCount}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!completedExercises.has(currentExercise.id) && !isResting && (
              <button
                onClick={completeSet}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '16px',
                  padding: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease',
                  fontSize: '16px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)';
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 200, 81, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <Check size={20} />
                Complete Set {currentSet}
              </button>
            )}
          </div>
        )}

        {/* Exercise List */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: '20px'
        }}>
          <h3 style={{
            margin: '0 0 20px 0',
            fontSize: '18px',
            fontWeight: '600',
            color: '#ffffff'
          }}>
            Exercises
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {plan.exercises.map((exercise, index) => {
              const performed = performedExercises.find(p => p.exercise_id === exercise.id);
              const isCompleted = completedExercises.has(exercise.id);
              const isCurrent = index === currentExerciseIndex;
              const isEditing = editingExercise === exercise.id;

              return (
                <div 
                  key={exercise.id}
                  style={{
                    padding: '16px',
                    borderRadius: '16px',
                    border: `2px solid ${
                      isCurrent 
                        ? '#007AFF' 
                        : isCompleted 
                          ? '#00C851' 
                          : 'rgba(255, 255, 255, 0.1)'
                    }`,
                    background: isCurrent 
                      ? 'rgba(0, 122, 255, 0.1)' 
                      : isCompleted 
                        ? 'rgba(0, 200, 81, 0.1)' 
                        : 'rgba(255, 255, 255, 0.02)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px'
                  }}>
                    <h4 style={{
                      margin: 0,
                      fontWeight: '600',
                      color: '#ffffff',
                      fontSize: '16px'
                    }}>
                      {exercise.name}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isCompleted && <Check style={{ width: '20px', height: '20px', color: '#00C851' }} />}
                      {!isEditing && (
                        <button
                          onClick={() => editExercise(exercise.id)}
                          style={{
                            padding: '8px',
                            background: 'rgba(0, 122, 255, 0.2)',
                            color: '#007AFF',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(0, 122, 255, 0.3)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(0, 122, 255, 0.2)';
                          }}
                        >
                          <Edit3 style={{ width: '16px', height: '16px' }} />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {isEditing ? (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      padding: '16px',
                      borderRadius: '12px'
                    }}>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '12px'
                      }}>
                        <div>
                          <label style={{
                            display: 'block',
                            fontSize: '12px',
                            color: 'rgba(255, 255, 255, 0.7)',
                            marginBottom: '6px'
                          }}>Sets</label>
                          <input
                            type="number"
                            value={tempValues.sets}
                            onChange={(e) => setTempValues(prev => ({ ...prev, sets: parseInt(e.target.value) || 0 }))}
                            style={{
                              width: '100%',
                              padding: '12px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              fontSize: '14px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              color: '#ffffff',
                              outline: 'none'
                            }}
                          />
                        </div>
                        <div>
                          <label style={{
                            display: 'block',
                            fontSize: '12px',
                            color: 'rgba(255, 255, 255, 0.7)',
                            marginBottom: '6px'
                          }}>Reps</label>
                          <input
                            type="number"
                            value={tempValues.reps}
                            onChange={(e) => setTempValues(prev => ({ ...prev, reps: parseInt(e.target.value) || 0 }))}
                            style={{
                              width: '100%',
                              padding: '12px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              fontSize: '14px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              color: '#ffffff',
                              outline: 'none'
                            }}
                          />
                        </div>
                        <div>
                          <label style={{
                            display: 'block',
                            fontSize: '12px',
                            color: 'rgba(255, 255, 255, 0.7)',
                            marginBottom: '6px'
                          }}>Weight</label>
                          <input
                            type="number"
                            value={tempValues.weight}
                            onChange={(e) => setTempValues(prev => ({ ...prev, weight: parseFloat(e.target.value) || 0 }))}
                            style={{
                              width: '100%',
                              padding: '12px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              fontSize: '14px',
                              background: 'rgba(255, 255, 255, 0.1)',
                              color: '#ffffff',
                              outline: 'none'
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                          onClick={saveExerciseEdit}
                          style={{
                            flex: 1,
                            background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '12px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.02)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                          }}
                        >
                          <Save style={{ width: '12px', height: '12px' }} />
                          Save
                        </button>
                        <button
                          onClick={cancelExerciseEdit}
                          style={{
                            flex: 1,
                            background: 'rgba(255, 255, 255, 0.2)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '12px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                          }}
                        >
                          <X style={{ width: '12px', height: '12px' }} />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '16px',
                      fontSize: '14px'
                    }}>
                      <div>
                        <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Sets: </span>
                        <span style={{ color: '#ffffff', fontWeight: '600' }}>{performed?.sets_done || exercise.sets}</span>
                      </div>
                      <div>
                        <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Reps: </span>
                        <span style={{ color: '#ffffff', fontWeight: '600' }}>{performed?.reps_done || exercise.reps}</span>
                      </div>
                      <div>
                        <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Weight: </span>
                        <span style={{ color: '#ffffff', fontWeight: '600' }}>{performed?.weight_done || exercise.weight}kg</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Complete Workout */}
        {isWorkoutComplete && (
          <div style={{
            background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
            borderRadius: '20px',
            padding: '24px',
            textAlign: 'center',
            color: '#ffffff'
          }}>
            <h3 style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#ffffff',
              margin: '0 0 16px 0'
            }}>
              Workout Complete! 🎉
            </h3>
            <p style={{
              color: 'rgba(255, 255, 255, 0.9)',
              margin: '0 0 24px 0',
              fontSize: '16px'
            }}>
              Great job! You've completed all exercises.
            </p>
            <button
              onClick={completeWorkout}
              style={{
                width: '100%',
                background: '#ffffff',
                color: '#00C851',
                border: 'none',
                borderRadius: '16px',
                padding: '16px',
                fontSize: '16px',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.02)';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(255, 255, 255, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Finish Workout
            </button>
          </div>
        )}
      </div>

      {/* Add Exercise Modal */}
      {showAddExercise && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'rgba(26, 26, 26, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: '24px',
            padding: '32px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px'
            }}>
              <h3 style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: '700',
                color: '#FFD700'
              }}>
                Add Exercise to Workout
              </h3>
              <button
                onClick={() => setShowAddExercise(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#cccccc',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{
              background: 'rgba(255, 215, 0, 0.1)',
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '24px',
              border: '1px solid rgba(255, 215, 0, 0.3)'
            }}>
              <p style={{
                margin: 0,
                color: '#cccccc',
                fontSize: '14px',
                lineHeight: '1.5'
              }}>
                This feature will be enhanced in the next update. For now, you can add exercises through the Exercise Library and create a new workout plan.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowAddExercise(false)}
                style={{
                  flex: 1,
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '16px',
                  padding: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowAddExercise(false);
                  navigate('/exercise-library');
                }}
                style={{
                  flex: 1,
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '16px',
                  padding: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                Browse Exercises
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExecuteWorkout;
