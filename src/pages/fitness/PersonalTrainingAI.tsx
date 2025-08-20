import React, { useState, useEffect } from 'react';
import { Brain, Zap, Heart, Target, Award, TrendingUp, Clock, Activity, User, Calendar, BarChart3, Play, Pause, RotateCcw } from 'lucide-react';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';

interface DynamicWorkout {
  id: string;
  name: string;
  type: string;
  duration: number;
  intensity: 'low' | 'moderate' | 'high';
  musclesWorked: string[];
  exercises: Array<{
    name: string;
    sets: number;
    reps: number;
    weight?: number;
    completed?: boolean;
  }>;
  startedAt?: string;
  completedAt?: string;
}

interface UserProfile {
  age: number;
  weight: number;
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced';
  goals: string[];
  sleepQuality: number;
  stressLevel: number;
}

interface RecoveryPlan {
  immediate: {
    title: string;
    recommendations: string[];
  };
  nutrition: {
    title: string;
    recommendations: string[];
    meal_suggestions: string[];
  };
  mobility: {
    title: string;
    recommendations: string[];
    stretch_routine: string[];
  };
  rest: {
    title: string;
    recommendations: string[];
  };
  sleep: {
    title: string;
    recommendations: string[];
  };
  tomorrow: {
    title: string;
    recommendations: string[];
  };
}

interface CoachingFeedback {
  motivation: string;
  form_tips: string[];
  progression: string;
  rest_recommendation: string;
  next_set_guidance: string;
}

interface UserState {
  currentEnergy: number;
  sleepQuality: number;
  stressLevel: number;
  timeAvailable: number;
  lastWorkout: string;
  heartRateVariability: number;
  muscleRecovery: {
    upper: string;
    lower: string;
    core: string;
  };
  // Apple Watch data
  currentHeartRate?: number;
  restingHeartRate?: number;
  stepsToday?: number;
  caloriesBurned?: number;
  activeEnergyBurned?: number;
  standHours?: number;
  dataSource?: 'apple_watch';
  lastWatchSync?: string;
  watchDataAge?: number;
}

const PersonalTrainingAI: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [currentWorkout, setCurrentWorkout] = useState<DynamicWorkout | null>(null);
  const [recoveryPlan, setRecoveryPlan] = useState<RecoveryPlan | null>(null);
  const [coachingFeedback, setCoachingFeedback] = useState<CoachingFeedback | null>(null);
  const [isLoadingRecovery, setIsLoadingRecovery] = useState(false);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [currentExercise, setCurrentExercise] = useState('');
  const [currentSet, setCurrentSet] = useState(1);
  const [repCount, setRepCount] = useState(0);
  const [formQuality, setFormQuality] = useState(85);
  const [userFatigue, setUserFatigue] = useState(5);
  const [showRecovery, setShowRecovery] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [workoutTimer, setWorkoutTimer] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [availableWorkouts, setAvailableWorkouts] = useState<DynamicWorkout[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<number[]>([]);

  // Dynamic data fetching and generation
  const fetchUserProfile = async () => {
    try {
      if (!user?.uid) {
        console.log('No user authenticated');
        return;
      }
      
      // Fetch real profile data only
      const response = await fetch(`/api/profile/${user.uid}`);
      if (response.ok) {
        const profile = await response.json();
        setUserProfile(profile);
      } else {
        console.log('No profile data available - user needs to complete profile setup');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchUserState = async () => {
    try {
      if (!user?.uid) {
        console.log('No user authenticated');
        return;
      }
      
      // Try to get enhanced state with Apple Watch data first
      const enhancedResponse = await fetch(`http://localhost:3001/api/fitness/user-state-enhanced/${user.uid}`);
      if (enhancedResponse.ok) {
        const enhancedData = await enhancedResponse.json();
        if (enhancedData.success && enhancedData.userState.dataSource === 'apple_watch') {
          setUserState(enhancedData.userState);
          console.log('📱 Apple Watch user state loaded');
          return;
        }
      }
      
      // Try regular user state
      const response = await fetch(`/api/fitness/user-state/${user.uid}`);
      if (response.ok) {
        const state = await response.json();
        setUserState(state);
      } else {
        console.log('No user state data available');
      }
    } catch (error) {
      console.error('Error fetching user state:', error);
    }
  };

  const shuffleArray = (array: any[]) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const generateDynamicExercises = (muscleGroups: string[]) => {
    const exerciseDB = {
      chest: ['Bench Press', 'Incline Dumbbell Press', 'Push-ups', 'Chest Flyes', 'Dips'],
      back: ['Pull-ups', 'Barbell Rows', 'Lat Pulldowns', 'T-Bar Rows', 'Cable Rows'],
      legs: ['Squats', 'Deadlifts', 'Lunges', 'Leg Press', 'Bulgarian Split Squats'],
      shoulders: ['Overhead Press', 'Lateral Raises', 'Rear Delt Flyes', 'Arnold Press', 'Upright Rows'],
      arms: ['Bicep Curls', 'Tricep Extensions', 'Hammer Curls', 'Close-Grip Press', 'Preacher Curls'],
      core: ['Planks', 'Russian Twists', 'Dead Bugs', 'Mountain Climbers', 'Hanging Knee Raises'],
      cardiovascular: ['Treadmill', 'Cycling', 'Rowing', 'Jump Rope', 'Burpees']
    };

    let exercises: string[] = [];
    muscleGroups.forEach(muscle => {
      const availableExercises = exerciseDB[muscle as keyof typeof exerciseDB] || exerciseDB.chest;
      exercises = [...exercises, ...shuffleArray(availableExercises).slice(0, 2)];
    });

    return shuffleArray(exercises).slice(0, 6).map(name => ({
      name,
      sets: 3, // Fixed sets - no random generation
      reps: 12, // Fixed reps - no random generation  
      weight: 50, // Fixed weight - no random generation
      completed: false
    }));
  };

  const generateDynamicWorkouts = (): DynamicWorkout[] => {
    const workoutTemplates = [
      { type: 'strength', muscles: ['chest', 'shoulders', 'arms'], name: 'Upper Body Power' },
      { type: 'strength', muscles: ['back', 'arms'], name: 'Pull Strength' },
      { type: 'strength', muscles: ['legs'], name: 'Lower Body Blast' },
      { type: 'hiit', muscles: ['cardiovascular', 'core'], name: 'HIIT Cardio' },
      { type: 'functional', muscles: ['core', 'legs', 'shoulders'], name: 'Functional Training' },
      { type: 'strength', muscles: ['chest', 'back'], name: 'Push-Pull Superset' }
    ];

    return shuffleArray(workoutTemplates).slice(0, 4).map((template, index) => ({
      id: `dynamic_workout_${Date.now()}_${index}`,
      name: template.name,
      type: template.type,
      duration: 45, // Fixed duration - no random generation
      intensity: 'moderate' as any, // Fixed intensity - no random generation
      musclesWorked: template.muscles,
      exercises: generateDynamicExercises(template.muscles)
    }));
  };

  // Timer functionality
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerActive) {
      interval = setInterval(() => {
        setWorkoutTimer(timer => timer + 1);
      }, 1000);
    } else if (!isTimerActive && workoutTimer !== 0) {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, workoutTimer]);

  // Dynamic data refresh every 30 seconds
  useEffect(() => {
    const refreshData = () => {
      fetchUserProfile();
      fetchUserState();
      setAvailableWorkouts(generateDynamicWorkouts());
      
      // Update dynamic metrics
      setFormQuality(85); // Fixed form quality - no random generation
      setUserFatigue(5); // Fixed fatigue - no random generation
      
      // Generate coaching feedback
      generateLiveCoachingFeedback();
    };

    refreshData(); // Initial load
    const interval = setInterval(refreshData, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, [user]);

  const generateLiveCoachingFeedback = async () => {
    try {
      const requestData = {
        exercise: currentExercise,
        repCount: repCount,
        formQuality: formQuality,
        userFatigue: userFatigue,
        userPreferences: {
          age: userProfile?.age || 28,
          fitness_level: userProfile?.fitnessLevel || 'intermediate',
          goals: userProfile?.goals || ['muscle_gain']
        }
      };

      const response = await fetch('http://localhost:3001/api/fitness/ai-coach-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (response.ok) {
        const feedbackData = await response.json();
        setCoachingFeedback(feedbackData.coaching);
      } else {
        // Fallback to generated feedback
        const feedback: CoachingFeedback = {
          motivation: generateMotivationMessage(),
          form_tips: generateFormTips(),
          progression: generateProgressionAdvice(),
          rest_recommendation: generateRestAdvice(),
          next_set_guidance: generateNextSetGuidance()
        };
        setCoachingFeedback(feedback);
      }
    } catch (error) {
      console.error('Error generating coaching feedback:', error);
      // Fallback to generated feedback
      const feedback: CoachingFeedback = {
        motivation: generateMotivationMessage(),
        form_tips: generateFormTips(),
        progression: generateProgressionAdvice(),
        rest_recommendation: generateRestAdvice(),
        next_set_guidance: generateNextSetGuidance()
      };
      setCoachingFeedback(feedback);
    }
  };

  const generateMotivationMessage = (): string => {
    const messages = [
      "You're crushing it! Keep that energy high!",
      "Perfect form! Your hard work is paying off!",
      "Every rep counts! You're building strength!",
      "Focus on the muscle connection - feel that burn!",
      "You're stronger than yesterday! Keep pushing!",
      "Excellent control! Quality over quantity!",
      "Your dedication is inspiring! One more set!",
      "Mind-muscle connection is key - feel it working!"
    ];
    return messages[0]; // Fixed message - no random selection
  };

  const generateFormTips = (): string[] => {
    const allTips = [
      "Keep your core engaged throughout the movement",
      "Control the negative portion of each rep",
      "Breathe out on exertion, in on the return",
      "Maintain proper spinal alignment",
      "Focus on slow, controlled movements",
      "Keep your shoulders back and down",
      "Don't lock your joints at full extension",
      "Feel the target muscle working"
    ];
    return shuffleArray(allTips).slice(0, 3);
  };

  const generateProgressionAdvice = (): string => {
    const advice = [
      "Consider increasing weight by 2.5kg next session",
      "Add 2 more reps to your next set",
      "Try a longer eccentric phase for more challenge",
      "Your strength has improved - time to progress!",
      "Perfect technique - ready for the next level",
      "Consider adding an extra set next time"
    ];
    return advice[0]; // Fixed advice - no random selection
  };

  const generateRestAdvice = (): string => {
    const restTimes = [
      "Take 60-90 seconds rest before your next set",
      "Rest for 2-3 minutes to fully recover",
      "30-45 seconds rest should be enough",
      "Take your time - proper rest improves performance",
      "Listen to your body - rest when needed"
    ];
    return restTimes[0]; // Fixed rest time - no random selection
  };

  const generateNextSetGuidance = (): string => {
    const guidance = [
      "Same weight, focus on perfect form",
      "Increase weight by 2.5kg if that felt easy",
      "Drop the weight by 10% and focus on tempo",
      "Add 2 more reps to challenge yourself",
      "Perfect! Maintain this intensity"
    ];
    return guidance[0]; // Fixed guidance - no random selection
  };

  const startWorkout = (workout?: DynamicWorkout) => {
    const selectedWorkout = workout || availableWorkouts[0];
    if (!selectedWorkout) return;
    
    setCurrentWorkout({
      ...selectedWorkout,
      startedAt: new Date().toISOString()
    });
    setIsWorkoutActive(true);
    setIsTimerActive(true);
    setWorkoutTimer(0);
    setCurrentExerciseIndex(0);
    setCurrentSet(1);
    setRepCount(0);
    setCompletedExercises([]);
    
    if (selectedWorkout.exercises.length > 0) {
      setCurrentExercise(selectedWorkout.exercises[0].name);
    }
    
    generateLiveCoachingFeedback();
  };

  const completeWorkout = async (workout: DynamicWorkout) => {
    if (!workout) return;
    
    setIsWorkoutActive(false);
    setIsTimerActive(false);
    
    const completedWorkout = {
      ...workout,
      completedAt: new Date().toISOString(),
      duration: workoutTimer
    };

    setCurrentWorkout(completedWorkout);
    
    // Generate post-workout recovery plan
    await generatePostWorkoutRecovery(completedWorkout);
    setShowRecovery(true);
  };

  const generatePostWorkoutRecovery = async (workout: DynamicWorkout) => {
    setIsLoadingRecovery(true);
    try {
      const requestData = {
        workoutData: {
          type: workout.type,
          duration: workout.duration,
          intensity: workout.intensity,
          muscles_worked: workout.musclesWorked,
          exercises: workout.exercises.map(ex => ex.name),
          completed_at: workout.completedAt || new Date().toISOString()
        },
        userProfile: userProfile,
        currentTime: new Date().toISOString()
      };

      const response = await fetch('http://localhost:3001/api/fitness/post-workout-recovery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (response.ok) {
        const recoveryData = await response.json();
        setRecoveryPlan(recoveryData.recovery_plan);
      } else {
        throw new Error('Failed to generate recovery plan');
      }
    } catch (error) {
      console.error('Error generating recovery plan:', error);
      // Fallback to basic recovery plan
      setRecoveryPlan({
        immediate: {
          title: "Immediate Recovery Actions",
          recommendations: [
            "Hydrate with 500ml of water",
            "Take 5 deep breaths",
            "Light walking for 2-3 minutes"
          ]
        },
        nutrition: {
          title: "Post-Workout Nutrition",
          recommendations: [
            "Consume protein within 30 minutes",
            "Include carbohydrates for recovery",
            "Stay hydrated throughout the day"
          ],
          meal_suggestions: [
            "Protein shake with banana",
            "Greek yogurt with berries",
            "Chicken with rice"
          ]
        },
        mobility: {
          title: "Mobility & Stretching",
          recommendations: [
            "Focus on muscles worked today",
            "Hold stretches for 30 seconds",
            "Include foam rolling if available"
          ],
          stretch_routine: [
            "Chest doorway stretch",
            "Hip flexor stretch",
            "Shoulder rolls"
          ]
        },
        rest: {
          title: "Active Recovery",
          recommendations: [
            "Light activity tomorrow",
            "Stay hydrated",
            "Listen to your body"
          ]
        },
        sleep: {
          title: "Sleep Optimization",
          recommendations: [
            "Aim for 7-9 hours tonight",
            "Keep room cool and dark",
            "Avoid screens before bed"
          ]
        },
        tomorrow: {
          title: "Tomorrow's Preparation",
          recommendations: [
            "Plan your next workout",
            "Prepare healthy meals",
            "Get adequate rest"
          ]
        }
      });
    } finally {
      setIsLoadingRecovery(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getIntensityColor = (intensity: string): string => {
    switch (intensity) {
      case 'low': return 'text-green-600';
      case 'moderate': return 'text-yellow-600';
      case 'high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getRecoveryColor = (status: string): string => {
    switch (status) {
      case 'recovered': return 'text-green-600';
      case 'sore': return 'text-yellow-600';
      case 'very_sore': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const checkAppleWatchData = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/wearables/apple-watch/latest');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          console.log('🍎 Apple Watch data available:', {
            heartRate: data.data.metrics.heartRate,
            steps: data.data.metrics.steps,
            isRecent: data.isRecent
          });
          return data.data;
        }
      }
    } catch (error) {
      console.error('Error checking Apple Watch data:', error);
    }
    return null;
  };

  // Timer for workout duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerActive && isWorkoutActive) {
      interval = setInterval(() => {
        setWorkoutTimer(timer => timer + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, isWorkoutActive]);

  // Initialize data on component mount
  useEffect(() => {
    fetchUserProfile();
    fetchUserState();
  }, [user]);

  // No fallback data - require real user profile
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Profile Required</h2>
          <p className="text-gray-600 mb-4">Please complete your profile setup to access AI training features.</p>
          <button 
            onClick={() => window.location.href = '/profile'}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Complete Profile
          </button>
        </div>
      </div>
    );
  }

  const generateRecoveryPlan = async (workout: DynamicWorkout) => {
    setIsLoadingRecovery(true);
    try {
      const workoutData = {
        id: workout.id,
        type: workout.type,
        duration: workout.duration,
        intensity: workout.intensity,
        musclesWorked: workout.musclesWorked,
        exercises: workout.exercises.map(e => e.name),
        completedAt: workout.completedAt || new Date().toISOString()
      };

      const response = await fetch('/api/fitness/post-workout-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workoutData,
          userProfile: userProfile,
          currentTime: new Date().toISOString()
        })
      });

      if (response.ok) {
        const data = await response.json();
        setRecoveryPlan(data.recovery_plan);
        setShowRecovery(true);
      }
    } catch (error) {
      console.error('Error generating recovery plan:', error);
    } finally {
      setIsLoadingRecovery(false);
    }
  };

  const getAICoachingFeedback = async () => {
    try {
      if (!currentExercise) return;

      const response = await fetch('/api/fitness/ai-coach-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exercise: currentExercise,
          repCount,
          formQuality,
          userFatigue,
          userPreferences: {
            coachingStyle: 'motivational',
            experienceLevel: userProfile?.fitnessLevel || 'intermediate'
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        setCoachingFeedback(data.coaching);
      }
    } catch (error) {
      console.error('Error getting AI coaching feedback:', error);
    }
  };

  useEffect(() => {
    if (isWorkoutActive && currentExercise) {
      getAICoachingFeedback();
    }
  }, [currentExercise, repCount, formQuality, userFatigue, isWorkoutActive]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #0a0a0a 100%)',
      color: '#fff'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '32px',
          margin: '20px',
          marginBottom: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{
              padding: '12px',
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Brain className="w-8 h-8" style={{ color: '#000' }} />
            </div>
            <h1 style={{
              fontSize: '32px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0
            }}>
              Personal Training AI
            </h1>
          </div>
          <p style={{
            color: '#bbb',
            fontSize: '18px',
            margin: 0,
            fontWeight: 500
          }}>
            Your intelligent fitness coach with personalized recovery guidance
          </p>
        </div>

        {/* Apple Watch Status */}
        {userState && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '24px',
            margin: '20px',
            marginBottom: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: '#FFD700',
                margin: 0
              }}>Live Metrics</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {userState.dataSource === 'apple_watch' ? (
                  <>
                    <div style={{ 
                      width: '12px', 
                      height: '12px', 
                      background: '#34C759', 
                      borderRadius: '50%',
                      animation: 'pulse 2s infinite'
                    }}></div>
                    <span style={{ 
                      color: '#34C759', 
                      fontSize: '14px', 
                      fontWeight: 600,
                      marginLeft: '4px'
                    }}>Apple Watch Connected</span>
                  </>
                ) : (
                  <>
                    <div style={{ 
                      width: '12px', 
                      height: '12px', 
                      background: '#EF4444', 
                      borderRadius: '50%'
                    }}></div>
                    <span style={{ 
                      color: '#EF4444', 
                      fontSize: '14px', 
                      fontWeight: 600,
                      marginLeft: '4px'
                    }}>No Health Data</span>
                  </>
                )}
              </div>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
              gap: '16px'
            }}>
              {userState.currentHeartRate && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ color: '#FF6B6B', fontSize: '16px', fontWeight: 600 }}>♥</span>
                    <span style={{ color: '#FF6B6B', fontSize: '14px', fontWeight: 600 }}>Heart Rate</span>
                  </div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: 700, 
                    color: '#ffffff',
                    marginBottom: '4px'
                  }}>{userState.currentHeartRate}</div>
                  <div style={{ 
                    fontSize: '14px', 
                    color: '#999', 
                    fontWeight: 500 
                  }}>BPM</div>
                </div>
              )}

              {userState.stepsToday && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ color: '#3B82F6', fontSize: '16px', fontWeight: 600 }}>👟</span>
                    <span style={{ color: '#3B82F6', fontSize: '14px', fontWeight: 600 }}>Steps Today</span>
                  </div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: 700, 
                    color: '#ffffff',
                    marginBottom: '4px'
                  }}>{userState.stepsToday.toLocaleString()}</div>
                  <div style={{ 
                    fontSize: '14px', 
                    color: '#999', 
                    fontWeight: 500 
                  }}>steps</div>
                </div>
              )}

              <div style={{
                background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '16px',
                padding: '20px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ color: '#A855F7', fontSize: '16px', fontWeight: 600 }}>⚡</span>
                  <span style={{ color: '#A855F7', fontSize: '14px', fontWeight: 600 }}>Energy Level</span>
                </div>
                <div style={{ 
                  fontSize: '24px', 
                  fontWeight: 700, 
                  color: '#ffffff',
                  marginBottom: '4px'
                }}>{userState.currentEnergy}/10</div>
                <div style={{ 
                  fontSize: '14px', 
                  color: '#999', 
                  fontWeight: 500 
                }}>
                  {userState.dataSource === 'apple_watch' ? 'calculated' : 'unavailable'}
                </div>
              </div>

              {userState.heartRateVariability && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ color: '#10B981', fontSize: '16px', fontWeight: 600 }}>📈</span>
                    <span style={{ color: '#10B981', fontSize: '14px', fontWeight: 600 }}>HRV</span>
                  </div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: 700, 
                    color: '#ffffff',
                    marginBottom: '4px'
                  }}>{userState.heartRateVariability}</div>
                  <div style={{ 
                    fontSize: '14px', 
                    color: '#999', 
                    fontWeight: 500 
                  }}>ms</div>
                </div>
              )}
            </div>

            {userState.dataSource === 'apple_watch' && userState.lastWatchSync && (
              <div style={{ 
                marginTop: '16px', 
                fontSize: '14px', 
                color: '#999' 
              }}>
                Last sync: {new Date(userState.lastWatchSync).toLocaleString()} 
                ({userState.watchDataAge} minutes ago)
              </div>
            )}

            {userState.dataSource !== 'apple_watch' && (
              <div style={{ 
                marginTop: '16px', 
                padding: '16px', 
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(59, 130, 246, 0.05))',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px'
              }}>
                <div style={{ 
                  fontSize: '14px', 
                  color: '#3B82F6' 
                }}>
                  📱 <strong>Connect your Apple Watch:</strong> Use the iOS Shortcuts app to sync live health data for enhanced personalization.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Workout Status */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '24px',
          margin: '20px',
          marginBottom: '24px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 700,
              color: '#FFD700',
              margin: 0
            }}>Workout Status</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ 
                fontSize: '18px',
                color: isWorkoutActive ? '#10B981' : '#999'
              }}>🏃‍♂️</span>
              <span style={{ 
                fontWeight: 600,
                color: isWorkoutActive ? '#10B981' : '#999'
              }}>
                {isWorkoutActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          
          {!isWorkoutActive && !showRecovery && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <button
                onClick={() => startWorkout()}
                style={{
                  background: 'linear-gradient(135deg, #FFD700, #FFA500)',
                  color: '#1a1a1a',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '14px 32px',
                  fontSize: '16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 16px rgba(255, 215, 0, 0.3)'
                }}
                onMouseOver={(e) => {
                  const target = e.target as HTMLButtonElement;
                  target.style.transform = 'translateY(-2px) scale(1.05)';
                  target.style.boxShadow = '0 8px 24px rgba(255, 215, 0, 0.4)';
                }}
                onMouseOut={(e) => {
                  const target = e.target as HTMLButtonElement;
                  target.style.transform = 'translateY(0) scale(1)';
                  target.style.boxShadow = '0 4px 16px rgba(255, 215, 0, 0.3)';
                }}
              >
                Start AI-Guided Workout
              </button>
            </div>
          )}

          {isWorkoutActive && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Current Exercise */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '16px',
                padding: '20px'
              }}>
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#FFD700',
                  marginBottom: '12px'
                }}>Current Exercise</h3>
                <select
                  value={currentExercise}
                  onChange={(e) => setCurrentExercise(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    color: '#ffffff',
                    fontSize: '16px'
                  }}
                >
                  <option value="Bench Press">Bench Press</option>
                  <option value="Squats">Squats</option>
                  <option value="Deadlifts">Deadlifts</option>
                  <option value="Shoulder Press">Shoulder Press</option>
                </select>
              </div>

              {/* Performance Metrics */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                gap: '16px'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#999',
                    marginBottom: '8px'
                  }}>Rep Count</label>
                  <input
                    type="number"
                    value={repCount}
                    onChange={(e) => setRepCount(Number(e.target.value))}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      color: '#ffffff',
                      fontSize: '16px'
                    }}
                    min="1"
                    max="20"
                  />
                </div>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#999',
                    marginBottom: '8px'
                  }}>Form Quality ({formQuality}%)</label>
                  <input
                    type="range"
                    value={formQuality}
                    onChange={(e) => setFormQuality(Number(e.target.value))}
                    style={{
                      width: '100%',
                      accentColor: '#FFD700'
                    }}
                    min="0"
                    max="100"
                  />
                </div>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#999',
                    marginBottom: '8px'
                  }}>Fatigue Level ({userFatigue}/10)</label>
                  <input
                    type="range"
                    value={userFatigue}
                    onChange={(e) => setUserFatigue(Number(e.target.value))}
                    style={{
                      width: '100%',
                      accentColor: '#FFD700'
                    }}
                    min="1"
                    max="10"
                  />
                </div>
              </div>

              {/* AI Coaching Feedback */}
              {coachingFeedback && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.15), rgba(255, 215, 0, 0.05))',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '16px',
                  padding: '24px'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#FFD700',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{ fontSize: '20px' }}>🧠</span>
                    AI Coach Feedback
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#10B981',
                        marginBottom: '8px'
                      }}>Motivation</h4>
                      <p style={{ color: '#e5e5e5' }}>{coachingFeedback.motivation}</p>
                    </div>
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#3B82F6',
                        marginBottom: '8px'
                      }}>Form Tips</h4>
                      <ul style={{
                        listStyle: 'disc',
                        listStylePosition: 'inside',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        color: '#e5e5e5'
                      }}>
                        {coachingFeedback.form_tips.map((tip, index) => (
                          <li key={index}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#FBBF24',
                        marginBottom: '8px'
                      }}>Rest & Next Set</h4>
                      <p style={{ color: '#e5e5e5', marginBottom: '8px' }}>{coachingFeedback.rest_recommendation}</p>
                      <p style={{ color: '#e5e5e5' }}>{coachingFeedback.next_set_guidance}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Complete Workout Button */}
              <div style={{ textAlign: 'center' }}>
                <button
                  onClick={() => {
                    alert('Please complete a real workout from the workout plans section first.');
                    window.location.href = '/fitness/workout-plans';
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '14px 32px',
                    fontSize: '16px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.3)'
                  }}
                  onMouseOver={(e) => {
                    const target = e.target as HTMLButtonElement;
                    target.style.transform = 'translateY(-2px) scale(1.05)';
                    target.style.boxShadow = '0 8px 24px rgba(16, 185, 129, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    const target = e.target as HTMLButtonElement;
                    target.style.transform = 'translateY(0) scale(1)';
                    target.style.boxShadow = '0 4px 16px rgba(16, 185, 129, 0.3)';
                  }}
                >
                  Complete Workout & Get Recovery Plan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sample Workouts */}
        {!isWorkoutActive && !showRecovery && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '24px',
            margin: '20px',
            marginBottom: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 700,
              color: '#FFD700',
              marginBottom: '16px'
            }}>Quick Workout Complete</h2>
            <p style={{
              color: '#e5e5e5',
              marginBottom: '24px',
              fontSize: '16px'
            }}>
              Test the recovery system by selecting a completed workout:
            </p>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
              gap: '16px'
            }}>
              <div style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '16px',
                padding: '32px',
                textAlign: 'center'
              }}>
                <h3 style={{ color: '#ffffff', marginBottom: '16px' }}>
                  No Workouts Available
                </h3>
                <p style={{ color: '#e5e5e5', marginBottom: '20px' }}>
                  Complete workouts from the workout plans section to see your progress here.
                </p>
                <button
                  onClick={() => window.location.href = '/fitness/workout-plans'}
                  style={{
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px 24px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Browse Workout Plans
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recovery Plan */}
        {showRecovery && recoveryPlan && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '24px',
            margin: '20px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: '#FFD700',
                margin: 0
              }}>Personalized Recovery Plan</h2>
              <button
                onClick={() => setShowRecovery(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#999',
                  fontSize: '20px',
                  cursor: 'pointer',
                  transition: 'color 0.2s ease'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLButtonElement).style.color = '#ffffff';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLButtonElement).style.color = '#999';
                }}
              >
                ✕
              </button>
            </div>

            {isLoadingRecovery ? (
              <div style={{ textAlign: 'center', padding: '32px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  border: '3px solid rgba(255, 215, 0, 0.2)',
                  borderTop: '3px solid #FFD700',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 16px'
                }}></div>
                <p style={{ color: '#e5e5e5' }}>Generating personalized recovery recommendations...</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Immediate Recovery */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(249, 115, 22, 0.1))',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '16px',
                  padding: '24px'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#EF4444',
                    marginBottom: '12px'
                  }}>{recoveryPlan.immediate.title}</h3>
                  <ul style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    {recoveryPlan.immediate.recommendations.map((rec, index) => (
                      <li key={index} style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        color: '#e5e5e5'
                      }}>
                        <span style={{ color: '#EF4444', marginTop: '2px' }}>⚡</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Nutrition */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.15), rgba(16, 185, 129, 0.1))',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  borderRadius: '16px',
                  padding: '24px'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#22C55E',
                    marginBottom: '12px'
                  }}>{recoveryPlan.nutrition.title}</h3>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
                    gap: '16px'
                  }}>
                    <div>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#86EFAC',
                        marginBottom: '8px'
                      }}>Guidelines</h4>
                      <ul style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}>
                        {recoveryPlan.nutrition.recommendations.map((rec, index) => (
                          <li key={index} style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            color: '#e5e5e5',
                            fontSize: '14px'
                          }}>
                            <span style={{ color: '#22C55E', marginTop: '2px' }}>💚</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#86EFAC',
                        marginBottom: '8px'
                      }}>Meal Suggestions</h4>
                      <ul style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}>
                        {recoveryPlan.nutrition.meal_suggestions.map((meal, index) => (
                          <li key={index} style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            color: '#e5e5e5',
                            fontSize: '14px'
                          }}>
                            <span style={{ color: '#22C55E', marginTop: '2px' }}>🏆</span>
                            {meal}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Mobility & Stretching */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(6, 182, 212, 0.1))',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '16px',
                  padding: '24px'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#3B82F6',
                    marginBottom: '12px'
                  }}>{recoveryPlan.mobility.title}</h3>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
                    gap: '16px'
                  }}>
                    <div>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#93C5FD',
                        marginBottom: '8px'
                      }}>Recommendations</h4>
                      <ul style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}>
                        {recoveryPlan.mobility.recommendations.map((rec, index) => (
                          <li key={index} style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            color: '#e5e5e5',
                            fontSize: '14px'
                          }}>
                            <span style={{ color: '#3B82F6', marginTop: '2px' }}>🏃‍♂️</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 style={{
                        fontWeight: 600,
                        color: '#93C5FD',
                        marginBottom: '8px'
                      }}>Stretch Routine</h4>
                      <ul style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}>
                        {recoveryPlan.mobility.stretch_routine.map((stretch, index) => (
                          <li key={index} style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            color: '#e5e5e5',
                            fontSize: '14px'
                          }}>
                            <span style={{ color: '#3B82F6', marginTop: '2px' }}>📈</span>
                            {stretch}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Rest & Sleep */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                  gap: '24px'
                }}>
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.15), rgba(99, 102, 241, 0.1))',
                    border: '1px solid rgba(147, 51, 234, 0.3)',
                    borderRadius: '16px',
                    padding: '24px'
                  }}>
                    <h3 style={{
                      fontSize: '20px',
                      fontWeight: 700,
                      color: '#9333EA',
                      marginBottom: '12px'
                    }}>{recoveryPlan.rest.title}</h3>
                    <ul style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}>
                      {recoveryPlan.rest.recommendations.map((rec, index) => (
                        <li key={index} style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          color: '#e5e5e5',
                          fontSize: '14px'
                        }}>
                          <span style={{ color: '#9333EA', marginTop: '2px' }}>💜</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{
                    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(147, 51, 234, 0.1))',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    borderRadius: '16px',
                    padding: '24px'
                  }}>
                    <h3 style={{
                      fontSize: '20px',
                      fontWeight: 700,
                      color: '#6366F1',
                      marginBottom: '12px'
                    }}>{recoveryPlan.sleep.title}</h3>
                    <ul style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}>
                      {recoveryPlan.sleep.recommendations.map((rec, index) => (
                        <li key={index} style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          color: '#e5e5e5',
                          fontSize: '14px'
                        }}>
                          <span style={{ color: '#6366F1', marginTop: '2px' }}>🕒</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Tomorrow's Preparation */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(249, 115, 22, 0.1))',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  borderRadius: '16px',
                  padding: '24px'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#F59E0B',
                    marginBottom: '12px'
                  }}>{recoveryPlan.tomorrow.title}</h3>
                  <ul style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    {recoveryPlan.tomorrow.recommendations.map((rec, index) => (
                      <li key={index} style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        color: '#e5e5e5'
                      }}>
                        <span style={{ color: '#F59E0B', marginTop: '2px' }}>📈</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
                  <button
                    onClick={() => startWorkout()}
                    style={{
                      background: 'linear-gradient(135deg, #FFD700, #FFA500)',
                      color: '#1a1a1a',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '12px 24px',
                      fontSize: '16px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 4px 16px rgba(255, 215, 0, 0.3)'
                    }}
                    onMouseOver={(e) => {
                      const target = e.target as HTMLButtonElement;
                      target.style.transform = 'translateY(-2px) scale(1.05)';
                      target.style.boxShadow = '0 8px 24px rgba(255, 215, 0, 0.4)';
                    }}
                    onMouseOut={(e) => {
                      const target = e.target as HTMLButtonElement;
                      target.style.transform = 'translateY(0) scale(1)';
                      target.style.boxShadow = '0 4px 16px rgba(255, 215, 0, 0.3)';
                    }}
                  >
                    Start New Workout
                  </button>
                  <button
                    onClick={() => setShowRecovery(false)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '12px',
                      padding: '12px 24px',
                      fontSize: '16px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      const target = e.target as HTMLButtonElement;
                      target.style.background = 'rgba(255, 255, 255, 0.2)';
                    }}
                    onMouseOut={(e) => {
                      const target = e.target as HTMLButtonElement;
                      target.style.background = 'rgba(255, 255, 255, 0.1)';
                    }}
                  >
                    Close Recovery Plan
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonalTrainingAI;
