import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Dumbbell, Clock, Zap, Sparkles, Timer, Target, TrendingUp } from 'lucide-react';

interface WorkoutNutritionRecommendation {
  pre_workout: {
    timing: string;
    recommendations: Array<{
      food: string;
      portion: string;
      reason: string;
      calories: number;
      carbs: number;
      protein: number;
    }>;
    hydration: string;
    tips: string[];
  };
  post_workout: {
    timing: string;
    recommendations: Array<{
      food: string;
      portion: string;
      reason: string;
      calories: number;
      carbs: number;
      protein: number;
    }>;
    hydration: string;
    tips: string[];
  };
  workout_context: {
    type: string;
    duration: number;
    intensity: string;
    primary_focus: string;
  };
}

interface WorkoutSession {
  id: string;
  name: string;
  type: string;
  duration: number;
  intensity: 'low' | 'moderate' | 'high';
  scheduled_time: string;
  exercises: string[];
}

const WorkoutNutrition: React.FC = () => {
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutSession | null>(null);
  const [recommendations, setRecommendations] = useState<WorkoutNutritionRecommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [workouts] = useState<WorkoutSession[]>([
    {
      id: '1',
      name: 'Upper Body Strength',
      type: 'strength_training',
      duration: 60,
      intensity: 'high',
      scheduled_time: '2024-01-15T09:00:00Z',
      exercises: ['Push-ups', 'Pull-ups', 'Bench Press', 'Rows']
    },
    {
      id: '2',
      name: 'Morning Cardio',
      type: 'cardio',
      duration: 30,
      intensity: 'moderate',
      scheduled_time: '2024-01-15T07:00:00Z',
      exercises: ['Running', 'Cycling']
    },
    {
      id: '3',
      name: 'HIIT Training',
      type: 'hiit',
      duration: 45,
      intensity: 'high',
      scheduled_time: '2024-01-15T18:00:00Z',
      exercises: ['Burpees', 'Mountain Climbers', 'Jump Squats']
    },
    {
      id: '4',
      name: 'Yoga Flow',
      type: 'flexibility',
      duration: 45,
      intensity: 'low',
      scheduled_time: '2024-01-15T19:00:00Z',
      exercises: ['Sun Salutation', 'Warrior Poses', 'Tree Pose']
    }
  ]);

  const getRecommendations = async (workout: WorkoutSession) => {
    setLoading(true);
    setSelectedWorkout(workout);
    
    try {
      const response = await fetch('http://localhost:3001/api/nutrition/workout-recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workout_type: workout.type,
          duration_minutes: workout.duration,
          intensity: workout.intensity,
          scheduled_time: workout.scheduled_time,
          user_preferences: {
            dietary_restrictions: [],
            goals: ['performance', 'recovery']
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data);
      } else {
        // Fallback recommendations
        setRecommendations(createFallbackRecommendations(workout));
      }
    } catch (error) {
      console.error('Failed to get workout nutrition recommendations:', error);
      setRecommendations(createFallbackRecommendations(workout));
    } finally {
      setLoading(false);
    }
  };

  const createFallbackRecommendations = (workout: WorkoutSession): WorkoutNutritionRecommendation => {
    return {
      pre_workout: {
        timing: workout.intensity === 'high' ? '1-2 hours before' : '30-60 minutes before',
        recommendations: [
          {
            food: 'Banana with almond butter',
            portion: '1 medium banana + 1 tbsp almond butter',
            reason: 'Quick carbs for energy plus healthy fats',
            calories: 200,
            carbs: 27,
            protein: 4
          },
          {
            food: 'Oatmeal',
            portion: '1/2 cup dry oats',
            reason: 'Sustained energy release during workout',
            calories: 150,
            carbs: 27,
            protein: 5
          }
        ],
        hydration: '16-20 oz water 2-3 hours before, 8 oz 15-20 min before',
        tips: [
          'Avoid high fiber or fatty foods',
          'Choose easily digestible carbs',
          'Time your meal based on workout intensity'
        ]
      },
      post_workout: {
        timing: 'Within 30-60 minutes after',
        recommendations: [
          {
            food: 'Greek yogurt with berries',
            portion: '1 cup yogurt + 1/2 cup berries',
            reason: 'High protein for muscle recovery, carbs to refuel',
            calories: 150,
            carbs: 20,
            protein: 20
          },
          {
            food: 'Protein smoothie',
            portion: '1 scoop protein powder + 1 cup milk + 1/2 banana',
            reason: 'Fast protein absorption for muscle repair',
            calories: 300,
            carbs: 30,
            protein: 25
          }
        ],
        hydration: '16-24 oz water for every pound lost during exercise',
        tips: [
          'Prioritize protein within 2 hours',
          'Include carbs to replenish glycogen',
          'Monitor hydration status'
        ]
      },
      workout_context: {
        type: workout.type,
        duration: workout.duration,
        intensity: workout.intensity,
        primary_focus: workout.type === 'strength_training' ? 'muscle_building' : 'endurance'
      }
    };
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getIntensityColor = (intensity: string) => {
    switch (intensity) {
      case 'high': return '#dc3545';
      case 'moderate': return '#FFD700';
      case 'low': return '#00C851';
      default: return '#fff';
    }
  };

  const getWorkoutTypeIcon = (type: string) => {
    switch (type) {
      case 'strength_training': return <Dumbbell size={20} />;
      case 'cardio': return <Zap size={20} />;
      case 'hiit': return <Timer size={20} />;
      case 'flexibility': return <Target size={20} />;
      default: return <Dumbbell size={20} />;
    }
  };

  if (loading) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '80px',
            height: '80px',
            border: '4px solid rgba(255, 215, 0, 0.3)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 24px'
          }} />
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '8px' }}>
            Analyzing Your Workout
          </h3>
          <p style={{ color: '#bbb', fontSize: '16px' }}>
            Creating personalized nutrition recommendations...
          </p>
        </div>
      </div>
    );
  }

  if (recommendations && selectedWorkout) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: '24px'
        }}>
          <button
            onClick={() => {
              setRecommendations(null);
              setSelectedWorkout(null);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFD700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              marginRight: '16px',
              padding: '8px'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 style={{ 
              margin: 0, 
              fontSize: '28px', 
              fontWeight: 800,
              background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Workout Nutrition Plan
            </h1>
            <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
              {selectedWorkout.name} - {selectedWorkout.duration} minutes
            </p>
          </div>
        </div>

        {/* Workout Context */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {getWorkoutTypeIcon(selectedWorkout.type)}
            Workout Overview
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#FFD700', fontSize: '20px', fontWeight: 700, margin: 0, textTransform: 'capitalize' }}>
                {selectedWorkout.type.replace('_', ' ')}
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Type</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#00C851', fontSize: '20px', fontWeight: 700, margin: 0 }}>
                {selectedWorkout.duration} min
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Duration</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: getIntensityColor(selectedWorkout.intensity), fontSize: '20px', fontWeight: 700, margin: 0, textTransform: 'capitalize' }}>
                {selectedWorkout.intensity}
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Intensity</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#007bff', fontSize: '20px', fontWeight: 700, margin: 0 }}>
                {formatTime(selectedWorkout.scheduled_time)}
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Scheduled</p>
            </div>
          </div>
        </div>

        {/* Pre-Workout Nutrition */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid rgba(0, 200, 81, 0.2)'
        }}>
          <h3 style={{ color: '#00C851', fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={20} />
            Pre-Workout Nutrition
          </h3>
          
          <div style={{ marginBottom: '20px', padding: '12px', background: 'rgba(0, 200, 81, 0.1)', borderRadius: '8px', border: '1px solid rgba(0, 200, 81, 0.2)' }}>
            <p style={{ color: '#00C851', fontWeight: 600, margin: '0 0 4px 0' }}>
              Timing: {recommendations?.pre_workout?.timing || 'Loading...'}
            </p>
            <p style={{ color: '#bbb', margin: 0, fontSize: '14px' }}>
              {recommendations?.pre_workout?.hydration || 'Loading recommendations...'}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
            {recommendations?.pre_workout?.recommendations?.map((rec, index) => (
              <div key={index} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                      {rec.food}
                    </h4>
                    <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0' }}>
                      {rec.portion}
                    </p>
                    <p style={{ color: '#00C851', fontSize: '14px', margin: 0 }}>
                      {rec.reason}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', fontSize: '12px', marginTop: '8px' }}>
                  <span style={{ color: '#FFD700', background: 'rgba(255, 215, 0, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.calories} cal
                  </span>
                  <span style={{ color: '#007bff', background: 'rgba(0, 123, 255, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.carbs}g carbs
                  </span>
                  <span style={{ color: '#dc3545', background: 'rgba(220, 53, 69, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.protein}g protein
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div>
            <h5 style={{ color: '#00C851', fontSize: '16px', marginBottom: '8px' }}>Pre-Workout Tips</h5>
            <ul style={{ color: '#bbb', fontSize: '14px', lineHeight: '1.6', paddingLeft: '20px', margin: 0 }}>
              {recommendations?.pre_workout?.tips?.map((tip, index) => (
                <li key={index} style={{ marginBottom: '4px' }}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Post-Workout Nutrition */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} />
            Post-Workout Recovery
          </h3>
          
          <div style={{ marginBottom: '20px', padding: '12px', background: 'rgba(255, 215, 0, 0.1)', borderRadius: '8px', border: '1px solid rgba(255, 215, 0, 0.2)' }}>
            <p style={{ color: '#FFD700', fontWeight: 600, margin: '0 0 4px 0' }}>
              Timing: {recommendations?.post_workout?.timing || 'Loading...'}
            </p>
            <p style={{ color: '#bbb', margin: 0, fontSize: '14px' }}>
              {recommendations?.post_workout?.hydration || 'Loading recommendations...'}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
            {recommendations?.post_workout?.recommendations?.map((rec, index) => (
              <div key={index} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                      {rec.food}
                    </h4>
                    <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0' }}>
                      {rec.portion}
                    </p>
                    <p style={{ color: '#FFD700', fontSize: '14px', margin: 0 }}>
                      {rec.reason}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', fontSize: '12px', marginTop: '8px' }}>
                  <span style={{ color: '#FFD700', background: 'rgba(255, 215, 0, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.calories} cal
                  </span>
                  <span style={{ color: '#007bff', background: 'rgba(0, 123, 255, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.carbs}g carbs
                  </span>
                  <span style={{ color: '#dc3545', background: 'rgba(220, 53, 69, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                    {rec.protein}g protein
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div>
            <h5 style={{ color: '#FFD700', fontSize: '16px', marginBottom: '8px' }}>Recovery Tips</h5>
            <ul style={{ color: '#bbb', fontSize: '14px', lineHeight: '1.6', paddingLeft: '20px', margin: 0 }}>
              {recommendations?.post_workout?.tips?.map((tip, index) => (
                <li key={index} style={{ marginBottom: '4px' }}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/nutrition/tracking" style={{
            background: 'linear-gradient(135deg, #00C851 0%, #00A142 100%)',
            color: '#ffffff',
            textDecoration: 'none',
            borderRadius: '12px',
            padding: '16px 24px',
            fontSize: '16px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Target size={20} />
            Log Food Intake
          </Link>
          <button
            onClick={() => {
              setRecommendations(null);
              setSelectedWorkout(null);
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#FFD700',
              border: '1px solid #FFD700',
              borderRadius: '12px',
              padding: '16px 24px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Choose Another Workout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '32px'
      }}>
        <Link to="/nutrition" style={{
          color: '#FFD700',
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          marginRight: '16px'
        }}>
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Workout Nutrition
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Get personalized nutrition recommendations for your workouts
          </p>
        </div>
      </div>

      {/* Introduction */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '20px',
        padding: '24px',
        marginBottom: '32px',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(255, 215, 0, 0.1)',
          borderRadius: '50%',
          width: '80px',
          height: '80px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px'
        }}>
          <Sparkles size={40} color="#FFD700" />
        </div>
        <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '16px' }}>
          Optimize Your Performance
        </h3>
        <p style={{ color: '#bbb', lineHeight: '1.6', marginBottom: '0' }}>
          Select a workout to receive AI-powered pre and post-workout nutrition recommendations 
          tailored to your exercise type, intensity, and timing.
        </p>
      </div>

      {/* Workout Selection */}
      <div>
        <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '20px' }}>
          Choose Your Workout
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {workouts.map((workout) => (
            <button
              key={workout.id}
              onClick={() => getRecommendations(workout)}
              style={{
                background: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '16px',
                padding: '20px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.border = '1px solid rgba(255, 215, 0, 0.5)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.border = '1px solid rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{ color: '#FFD700' }}>
                  {getWorkoutTypeIcon(workout.type)}
                </div>
                <h4 style={{ color: '#fff', fontSize: '18px', fontWeight: 600, margin: 0 }}>
                  {workout.name}
                </h4>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: '0 0 4px 0' }}>Duration</p>
                  <p style={{ color: '#00C851', fontWeight: 600, margin: 0 }}>{workout.duration} min</p>
                </div>
                <div>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: '0 0 4px 0' }}>Intensity</p>
                  <p style={{ color: getIntensityColor(workout.intensity), fontWeight: 600, margin: 0, textTransform: 'capitalize' }}>
                    {workout.intensity}
                  </p>
                </div>
                <div>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: '0 0 4px 0' }}>Time</p>
                  <p style={{ color: '#007bff', fontWeight: 600, margin: 0 }}>
                    {formatTime(workout.scheduled_time)}
                  </p>
                </div>
              </div>

              <div>
                <p style={{ color: '#bbb', fontSize: '12px', margin: '0 0 4px 0' }}>Exercises</p>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {workout.exercises.slice(0, 3).map((exercise, index) => (
                    <span key={index} style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      color: '#bbb',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '11px'
                    }}>
                      {exercise}
                    </span>
                  ))}
                  {workout.exercises.length > 3 && (
                    <span style={{
                      background: 'rgba(255, 215, 0, 0.2)',
                      color: '#FFD700',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '11px'
                    }}>
                      +{workout.exercises.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default WorkoutNutrition;
