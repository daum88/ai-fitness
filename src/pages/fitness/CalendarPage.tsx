import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Calendar, Clock, BarChart3, Dumbbell, TrendingUp, Target, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCalendar } from '../../hooks/useCalendar';
import { WorkoutPlan } from '../../types/database';
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';

const CalendarPage: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'upcoming' | 'stats'>('overview');
  const [workoutLogs, setWorkoutLogs] = useState<any[]>([]);
  const [sleepEntries, setSleepEntries] = useState<any[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0); // To trigger re-renders
  const [mealPlans, setMealPlans] = useState<any[]>([]); // Add meal plans state
  const [trainingStats, setTrainingStats] = useState({
    totalWorkouts: 0,
    totalMinutes: 0,
    totalExercises: 0,
    totalWeight: 0,
    averageDuration: 0,
    consistency: 0,
    sleepScore: 0,
    mostTrainedMuscle: 'N/A',
    leastTrainedMuscle: 'N/A'
  });
  
  const {
    scheduledEvents,
    getEventsForDate,
    getWeeklyStats
  } = useCalendar();

  useEffect(() => {
    if (user) {
      loadWorkoutPlans();
      loadTrainingData();
      loadMealPlans(); // Add meal plans loading
    }
  }, [user]);

  const loadTrainingData = async () => {
    if (!user) return;
    
    try {
      // Load workout logs for stats calculation
      const logs = await firebaseApi.getRecentWorkouts(user.uid, 30);
      setWorkoutLogs(logs);
      
      // Load sleep entries for sleep score
      const sleep = await firebaseApi.getSleepEntries(user.uid);
      setSleepEntries(sleep);
      
      // Calculate training stats
      calculateTrainingStats(logs, sleep);
    } catch (error) {
      console.error('Failed to load training data:', error);
    }
  };

  const loadMealPlans = async () => {
    try {
      // Load saved meal plans - in a real app this would come from a database
      const savedPlans = [
        {
          id: 'plan_1',
          name: 'Weight Loss Plan',
          createdAt: '2025-01-08',
          duration: 7,
          goal: 'weight_loss'
        },
        {
          id: 'plan_2', 
          name: 'Muscle Gain Plan',
          createdAt: '2025-01-07',
          duration: 14,
          goal: 'muscle_gain'
        }
      ];
      setMealPlans(savedPlans);
    } catch (error) {
      console.error('Failed to load meal plans:', error);
    }
  };

  const calculateTrainingStats = (logs: any[], sleep: any[]) => {
    if (!logs || logs.length === 0) {
      return;
    }

    // Calculate basic stats
    const totalWorkouts = logs.length;
    const totalMinutes = logs.reduce((sum, log) => sum + (log.duration_minutes || 0), 0);
    const totalExercises = logs.reduce((sum, log) => sum + (log.exercises_count || 0), 0);
    
    // Calculate total weight lifted (approximate from exercise logs)
    let totalWeight = 0;
    logs.forEach(log => {
      if (log.exercise_logs) {
        log.exercise_logs.forEach((exercise: any) => {
          totalWeight += (exercise.weight_done || 0) * (exercise.sets_done || 0) * (exercise.reps_done || 0);
        });
      }
    });

    // Calculate consistency (workouts in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentWorkouts = logs.filter(log => new Date(log.date) >= thirtyDaysAgo);
    const consistency = Math.round((recentWorkouts.length / 30) * 100);

    // Calculate sleep score from recent sleep entries
    let sleepScore = 0;
    if (sleep && sleep.length > 0) {
      const recentSleep = sleep.slice(-7); // Last 7 days
      const avgQuality = recentSleep.reduce((sum, entry) => sum + (entry.quality || 0), 0) / recentSleep.length;
      const avgHours = recentSleep.reduce((sum, entry) => sum + (entry.hours || 0), 0) / recentSleep.length;
      
      // Calculate score based on quality (1-10) and hours (ideal 7-9 hours)
      const qualityScore = (avgQuality / 10) * 60; // 60% weight for quality
      const hoursScore = Math.max(0, 40 - Math.abs(8 - avgHours) * 10); // 40% weight for hours (ideal 8)
      sleepScore = Math.round(qualityScore + hoursScore);
    }

    // Calculate muscle group training frequency with improved detection
    const muscleFrequency: { [key: string]: number } = {};
    logs.forEach(log => {
      // Check multiple possible structures for exercise data
      const exercises = log.exercise_logs || log.exercises || [];
      
      if (Array.isArray(exercises)) {
        exercises.forEach((exercise: any) => {
          // Get exercise name from multiple possible fields
          const exerciseName = (exercise.exercise_name || exercise.name || exercise.exercise || '').toLowerCase();
          const muscleTarget = (exercise.muscle_target || exercise.target || exercise.bodyPart || '').toLowerCase();
          
          // Improved muscle group detection
          if (exerciseName.includes('bench') || exerciseName.includes('chest') || muscleTarget.includes('chest') || exerciseName.includes('push-up') || exerciseName.includes('pushup')) {
            muscleFrequency['Chest'] = (muscleFrequency['Chest'] || 0) + 1;
          } else if (exerciseName.includes('squat') || exerciseName.includes('leg') || muscleTarget.includes('quad') || muscleTarget.includes('leg') || exerciseName.includes('lunge')) {
            muscleFrequency['Legs'] = (muscleFrequency['Legs'] || 0) + 1;
          } else if (exerciseName.includes('row') || exerciseName.includes('back') || muscleTarget.includes('back') || exerciseName.includes('pull-up') || exerciseName.includes('pullup') || exerciseName.includes('lat')) {
            muscleFrequency['Back'] = (muscleFrequency['Back'] || 0) + 1;
          } else if (exerciseName.includes('shoulder') || exerciseName.includes('press') || muscleTarget.includes('shoulder') || exerciseName.includes('overhead')) {
            muscleFrequency['Shoulders'] = (muscleFrequency['Shoulders'] || 0) + 1;
          } else if (exerciseName.includes('curl') || exerciseName.includes('arm') || muscleTarget.includes('bicep') || muscleTarget.includes('tricep') || exerciseName.includes('tricep') || exerciseName.includes('bicep')) {
            muscleFrequency['Arms'] = (muscleFrequency['Arms'] || 0) + 1;
          } else if (exerciseName.includes('plank') || exerciseName.includes('ab') || exerciseName.includes('core') || muscleTarget.includes('core') || muscleTarget.includes('abs')) {
            muscleFrequency['Core'] = (muscleFrequency['Core'] || 0) + 1;
          } else if (exerciseName || muscleTarget) {
            // If we have some exercise but couldn't categorize it, put it in General
            muscleFrequency['General'] = (muscleFrequency['General'] || 0) + 1;
          }
        });
      }
    });

    console.log('🏋️ Muscle frequency analysis:', muscleFrequency);
    console.log('📊 Total workout logs analyzed:', logs.length);
    
    const sortedMuscles = Object.entries(muscleFrequency).sort((a, b) => b[1] - a[1]);
    const mostTrainedMuscle = sortedMuscles[0]?.[0] || 'N/A';
    const leastTrainedMuscle = sortedMuscles[sortedMuscles.length - 1]?.[0] || 'N/A';

    setTrainingStats({
      totalWorkouts,
      totalMinutes,
      totalExercises,
      totalWeight: Math.round(totalWeight),
      averageDuration: totalWorkouts > 0 ? Math.round(totalMinutes / totalWorkouts) : 0,
      consistency: Math.min(consistency, 100),
      sleepScore: Math.max(sleepScore, 0),
      mostTrainedMuscle,
      leastTrainedMuscle
    });
  };

  const updateWorkoutTime = (dayIndex: number, time: string) => {
    // Store workout times in localStorage for persistence
    const times = JSON.parse(localStorage.getItem('workoutTimes') || '{}');
    times[`day_${dayIndex}`] = time;
    localStorage.setItem('workoutTimes', JSON.stringify(times));
    
    // Force re-render by updating refresh trigger
    setRefreshTrigger(prev => prev + 1);
  };

  const handleExportToCalendar = () => {
    try {
      // Generate calendar events for next 7 days
      const events = next7Days
        .filter(day => day.hasWorkout)
        .map(day => {
          const times = JSON.parse(localStorage.getItem('workoutTimes') || '{}');
          const time = times[`day_${next7Days.indexOf(day)}`] || '09:00';
          
          const [hours, minutes] = time.split(':');
          const startDate = new Date(day.date);
          startDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          
          const endDate = new Date(startDate);
          endDate.setMinutes(endDate.getMinutes() + 60); // Default 1 hour duration
          
          return {
            title: `${day.workoutType} Workout`,
            start: startDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
            end: endDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
            description: `AI Fitness App: ${day.workoutType} workout session`
          };
        });

      // Generate ICS calendar file content
      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//AI Fitness App//Workout Calendar//EN',
        ...events.flatMap(event => [
          'BEGIN:VEVENT',
          `DTSTART:${event.start}`,
          `DTEND:${event.end}`,
          `SUMMARY:${event.title}`,
          `DESCRIPTION:${event.description}`,
          `UID:${Math.random().toString(36).substr(2, 9)}@aifitness.app`,
          'END:VEVENT'
        ]),
        'END:VCALENDAR'
      ].join('\r\n');

      // Create and download the file
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'ai-fitness-workouts.ics';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('Calendar file downloaded! Import it to your calendar app.');
    } catch (error) {
      console.error('Failed to export calendar:', error);
      alert('Failed to export calendar. Please try again.');
    }
  };

  const loadWorkoutPlans = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      const plans = await firebaseApi.getUserWorkoutPlans(user.uid);
      console.log('🗓️ Calendar loaded workout plans:', plans);
      // Transform plans to match WorkoutPlan interface
      const transformedPlans = plans.map((plan: any) => ({
        ...plan,
        exercises: plan.exercises?.map((exercise: any) => ({
          ...exercise,
          id: exercise.id || `${exercise.name}_${Math.random()}`,
          rest_time: exercise.rest_time || 60
        })) || []
      }));
      setWorkoutPlans(transformedPlans);
    } catch (err) {
      console.error('Failed to load workout plans:', err);
      setError('Failed to load workout plans. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Generate next 7 days with real workout schedule data
  const generateNext7Days = () => {
    const days = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      
      // Check if any workout plans are scheduled for this day
      const scheduledPlans = workoutPlans.filter(plan => {
        // Direct check for scheduledDays
        const hasScheduledDay = plan.scheduledDays && Array.isArray(plan.scheduledDays) && plan.scheduledDays.includes(dayName);
        
        if (hasScheduledDay) {
          console.log(`✅ Found workout "${plan.name}" scheduled for ${dayName}`);
          return true;
        }
        
        // Check days structure for custom plans (fallback)
        if (plan.days && Array.isArray(plan.days) && plan.days.length > 0) {
          // For custom workout plans, use default scheduling based on number of days
          const defaultSchedule: { [key: number]: string[] } = {
            1: ['Monday'],
            2: ['Monday', 'Thursday'],
            3: ['Monday', 'Wednesday', 'Friday'],
            4: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
            5: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            6: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            7: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
          };
          
          const scheduleDays = defaultSchedule[plan.days.length] || [];
          const hasDefaultDay = scheduleDays.includes(dayName);
          
          if (hasDefaultDay) {
            console.log(`✅ Found workout "${plan.name}" on default schedule for ${dayName} (${plan.days.length} day plan)`);
            return true;
          }
        }
        
        return false;
      });
      
      const hasWorkout = scheduledPlans.length > 0;
      let workoutType = 'Rest Day';
      
      if (hasWorkout) {
        const plan = scheduledPlans[0];
        
        // If the plan has multiple days with specific names, find the right day
        if (plan.days && Array.isArray(plan.days) && plan.days.length > 0) {
          // Get the day index based on scheduled days
          if (plan.scheduledDays && Array.isArray(plan.scheduledDays)) {
            const dayIndex = plan.scheduledDays.indexOf(dayName);
            if (dayIndex >= 0 && dayIndex < plan.days.length) {
              // Use the specific day name (e.g., "Push", "Pull", "Legs")
              workoutType = plan.days[dayIndex].day || `Day ${dayIndex + 1}`;
            } else {
              // Fallback: cycle through days based on scheduled days
              const scheduledDayIndex = plan.scheduledDays.indexOf(dayName);
              if (scheduledDayIndex >= 0) {
                const cycleIndex = scheduledDayIndex % plan.days.length;
                workoutType = plan.days[cycleIndex].day || `Day ${cycleIndex + 1}`;
              }
            }
          } else {
            // No scheduledDays, use default assignment
            const defaultSchedule: { [key: number]: string[] } = {
              1: ['Monday'],
              2: ['Monday', 'Thursday'],
              3: ['Monday', 'Wednesday', 'Friday'],
              4: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
              5: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
              6: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
              7: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            };
            
            const scheduleDays = defaultSchedule[plan.days.length] || [];
            const dayIndex = scheduleDays.indexOf(dayName);
            if (dayIndex >= 0 && dayIndex < plan.days.length) {
              workoutType = plan.days[dayIndex].day || `Day ${dayIndex + 1}`;
            }
          }
        } else {
          // Fallback to plan name if no day structure
          workoutType = plan.name;
        }
      }
      
      console.log(`📅 Day ${dayName}: ${hasWorkout ? `WORKOUT (${workoutType})` : 'REST'}`);
      
      // Get workout times from localStorage
      const times = JSON.parse(localStorage.getItem('workoutTimes') || '{}');
      const scheduledTime = times[`day_${i}`] || '09:00';
      
      // Get workout details from the first scheduled plan
      const firstPlan = scheduledPlans[0];
      const workoutPlan = firstPlan?.name || 'Workout Session';
      const duration = firstPlan?.days?.[0]?.exercises?.length ? firstPlan.days[0].exercises.length * 3 : 45; // Estimate 3 min per exercise
      
      // Check if there's a meal plan for this day
      const dayString = date.toISOString().split('T')[0];
      const dayMealPlan = mealPlans.find(plan => plan.date === dayString);
      const hasMealPlan = !!dayMealPlan;
      
      days.push({
        date: date,
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: date.getDate(),
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        isToday: i === 0,
        hasWorkout: hasWorkout,
        workoutType: workoutType,
        scheduledPlans: scheduledPlans,
        scheduledTime,
        workoutPlan,
        duration,
        planId: firstPlan?.id,
        dayData: firstPlan,
        selectedDay: date.toISOString().split('T')[0],
        hasMealPlan: hasMealPlan,
        mealPlan: dayMealPlan
      });
    }
    
    return days;
  };

  const next7Days = useMemo(() => generateNext7Days(), [workoutPlans, refreshTrigger]);
  const weeklyStats = getWeeklyStats();

  if (loading) {
    return (
      <div style={{ 
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)', 
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '64px',
            height: '64px',
            border: '4px solid rgba(255, 215, 0, 0.3)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 24px auto'
          }}></div>
          <div style={{
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '20px',
            padding: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
          }}>
            <p style={{ 
              color: '#FFD700', 
              fontWeight: 600,
              margin: 0,
              fontSize: '16px'
            }}>
              Loading calendar...
            </p>
          </div>
        </div>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)', 
      minHeight: '100vh',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '24px',
        margin: '20px',
        marginBottom: '32px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link 
            to="/dashboard"
            style={{
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '12px',
              color: '#FFD700',
              cursor: 'pointer',
              padding: '8px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#FFD700';
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
              e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.4)';
            }}
          >
            <ArrowLeft size={24} />
          </Link>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
          }}>
            Training Calendar
          </h1>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          gap: '8px',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          padding: '8px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          {[
            { id: 'overview', label: '📊 Overview', icon: Calendar },
            { id: 'upcoming', label: '⏰ Upcoming', icon: Clock },
            { id: 'stats', label: '📈 Stats', icon: BarChart3 }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: '16px',
                fontSize: '14px',
                fontWeight: 600,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                border: 'none',
                background: activeTab === id 
                  ? 'rgba(255, 215, 0, 0.2)' 
                  : 'transparent',
                color: activeTab === id ? '#FFD700' : '#bbb',
                boxShadow: activeTab === id 
                  ? '0 4px 16px rgba(255, 215, 0, 0.3)' 
                  : 'none'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== id) {
                  e.currentTarget.style.color = '#fff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== id) {
                  e.currentTarget.style.color = '#bbb';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '0 20px', maxWidth: 1200, margin: '0 auto' }}>
        
        {/* Debug Info */}
        {workoutPlans.length > 0 && (
          <div style={{
            background: 'rgba(255, 215, 0, 0.1)',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#FFD700' }}>
              📋 Loaded Workout Plans ({workoutPlans.length})
            </h4>
            {workoutPlans.map(plan => (
              <div key={plan.id || plan.name} style={{ 
                marginBottom: '8px', 
                fontSize: '14px', 
                color: '#fff',
                background: 'rgba(0,0,0,0.3)',
                padding: '8px',
                borderRadius: '8px'
              }}>
                <strong>{plan.name}</strong>
                <br />
                Scheduled Days: {plan.scheduledDays ? JSON.stringify(plan.scheduledDays) : 'None'}
                <br />
                Days Structure: {plan.days ? `${plan.days.length} days` : 'None'}
              </div>
            ))}
            <button
              onClick={loadWorkoutPlans}
              style={{
                background: 'rgba(255, 215, 0, 0.2)',
                border: '1px solid rgba(255, 215, 0, 0.5)',
                color: '#FFD700',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              🔄 Refresh Plans
            </button>
          </div>
        )}
        
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Quick Stats Row */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '20px',
              marginBottom: '32px'
            }}>
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 255, 136, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)',
                  borderRadius: '16px',
                  padding: '12px',
                  marginBottom: '12px',
                  border: '1px solid #00ff8833',
                  display: 'inline-block'
                }}>
                  <Dumbbell size={24} color="#00ff88" />
                </div>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#00ff88',
                  margin: '0 0 4px 0'
                }}>
                  {workoutPlans.length}
                </h3>
                <p style={{
                  fontSize: '14px',
                  color: '#bbb',
                  margin: 0
                }}>
                  Active Plans
                </p>
              </div>

              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)',
                  borderRadius: '16px',
                  padding: '12px',
                  marginBottom: '12px',
                  border: '1px solid #FFD70033',
                  display: 'inline-block'
                }}>
                  <Target size={24} color="#FFD700" />
                </div>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#FFD700',
                  margin: '0 0 4px 0'
                }}>
                  3/5
                </h3>
                <p style={{
                  fontSize: '14px',
                  color: '#bbb',
                  margin: 0
                }}>
                  Weekly Goals
                </p>
              </div>

              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(147, 51, 234, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #9333ea22 0%, transparent 100%)',
                  borderRadius: '16px',
                  padding: '12px',
                  marginBottom: '12px',
                  border: '1px solid #9333ea33',
                  display: 'inline-block'
                }}>
                  <TrendingUp size={24} color="#9333ea" />
                </div>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#9333ea',
                  margin: '0 0 4px 0'
                }}>
                  {trainingStats.consistency}%
                </h3>
                <p style={{
                  fontSize: '14px',
                  color: '#bbb',
                  margin: 0
                }}>
                  Consistency
                </p>
              </div>
            </div>

            {/* Next 7 Days */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px',
              marginBottom: '32px',
              boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
            }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '24px'
              }}>
                📅 Next 7 Days
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '16px'
              }}>
                {next7Days.map((day, index) => (
                  <div
                    key={index}
                    style={{
                      background: day.isToday 
                        ? 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)'
                        : day.hasWorkout 
                          ? 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)'
                          : 'rgba(0, 0, 0, 0.6)',
                      backdropFilter: 'blur(20px)',
                      border: day.isToday 
                        ? '1px solid #FFD700'
                        : day.hasWorkout 
                          ? '1px solid #00ff8833'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '16px',
                      padding: '20px',
                      textAlign: 'center',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      cursor: 'pointer',
                      boxShadow: day.isToday 
                        ? '0 8px 24px rgba(255, 215, 0, 0.3)'
                        : '0 4px 16px rgba(0, 0, 0, 0.4)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 12px 32px rgba(0, 0, 0, 0.6)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = day.isToday 
                        ? '0 8px 24px rgba(255, 215, 0, 0.3)'
                        : '0 4px 16px rgba(0, 0, 0, 0.4)';
                    }}
                  >
                    <div style={{
                      fontSize: '12px',
                      color: '#bbb',
                      marginBottom: '8px',
                      fontWeight: 600
                    }}>
                      {day.dayName}
                    </div>
                    <div style={{
                      fontSize: '20px',
                      fontWeight: 800,
                      color: day.isToday ? '#FFD700' : '#fff',
                      marginBottom: '8px'
                    }}>
                      {day.dayNum}
                    </div>
                    <div style={{
                      fontSize: '10px',
                      color: '#bbb',
                      marginBottom: '12px'
                    }}>
                      {day.month}
                    </div>
                    
                    {day.hasWorkout ? (
                      <div style={{
                        background: 'rgba(0, 255, 136, 0.2)',
                        border: '1px solid #00ff8833',
                        borderRadius: '12px',
                        padding: '6px 12px',
                        fontSize: '10px',
                        color: '#00ff88',
                        fontWeight: 600
                      }}>
                        {day.workoutType}
                      </div>
                    ) : (
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '12px',
                        padding: '6px 12px',
                        fontSize: '10px',
                        color: '#888',
                        fontWeight: 600
                      }}>
                        Rest Day
                      </div>
                    )}

                    {day.isToday && (
                      <div style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        width: '8px',
                        height: '8px',
                        background: '#FFD700',
                        borderRadius: '50%',
                        boxShadow: '0 0 8px #FFD700'
                      }}></div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Active Workout Plans */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px',
              boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '24px'
              }}>
                <h2 style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  margin: 0
                }}>
                  🏋️ Active Workout Plans
                </h2>
                
                <Link
                  to="/workout-plans"
                  style={{
                    background: 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)',
                    border: '1px solid #FFD70033',
                    borderRadius: '16px',
                    padding: '12px 20px',
                    color: '#FFD700',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: 600,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#FFD70022';
                    e.currentTarget.style.borderColor = '#FFD700';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)';
                    e.currentTarget.style.borderColor = '#FFD70033';
                  }}
                >
                  Manage Plans
                </Link>
              </div>

              {workoutPlans.length > 0 ? (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '20px'
                }}>
                  {workoutPlans.slice(0, 3).map((plan) => (
                    <div
                      key={plan.id}
                      style={{
                        background: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(20px)',
                        border: '1px solid rgba(255, 215, 0, 0.2)',
                        borderRadius: '16px',
                        padding: '20px',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.borderColor = '#FFD700';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '12px'
                      }}>
                        <h3 style={{
                          fontSize: '16px',
                          fontWeight: 700,
                          color: '#fff',
                          margin: 0
                        }}>
                          {plan.name}
                        </h3>
                        {plan.is_ai_generated && (
                          <div style={{
                            background: 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)',
                            border: '1px solid #00ff8833',
                            borderRadius: '8px',
                            padding: '2px 6px',
                            fontSize: '8px',
                            color: '#00ff88',
                            fontWeight: 600
                          }}>
                            AI
                          </div>
                        )}
                      </div>
                      
                      <p style={{
                        fontSize: '12px',
                        color: '#bbb',
                        marginBottom: '16px',
                        lineHeight: 1.4
                      }}>
                        {plan.description}
                      </p>
                      
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap'
                      }}>
                        <div style={{
                          background: 'rgba(255, 255, 255, 0.1)',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '10px',
                          color: '#FFD700'
                        }}>
                          {plan.duration}min
                        </div>
                        <div style={{
                          background: 'rgba(255, 255, 255, 0.1)',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '10px',
                          color: '#FFD700'
                        }}>
                          {plan.difficulty}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '40px',
                  color: '#bbb'
                }}>
                  <Dumbbell size={48} color="#666" style={{ marginBottom: '16px' }} />
                  <p style={{ fontSize: '16px', margin: 0 }}>
                    No workout plans yet. Create your first plan to get started!
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Upcoming Tab */}
        {activeTab === 'upcoming' && (
          <div>
            {/* Export to Calendar Button */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
              textAlign: 'center'
            }}>
              <h3 style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#FFD700',
                marginBottom: '16px'
              }}>
                Export to Your Calendar
              </h3>
              <p style={{
                color: '#bbb',
                fontSize: '14px',
                marginBottom: '20px'
              }}>
                Export your next 7 days of workouts to your device calendar with custom times
              </p>
              <button
                onClick={() => handleExportToCalendar()}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  margin: '0 auto',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <Calendar size={16} />
                Export 7-Day Schedule
              </button>
            </div>

            {/* Upcoming Workouts List */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px',
              boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
            }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '24px',
                textAlign: 'center'
              }}>
                Next 7 Days
              </h2>

              {next7Days.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {next7Days.map((day, index) => (
                    <div
                      key={index}
                      style={{
                        background: (day.hasWorkout || day.hasMealPlan)
                          ? 'rgba(255, 215, 0, 0.1)' 
                          : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${(day.hasWorkout || day.hasMealPlan) ? 'rgba(255, 215, 0, 0.3)' : 'rgba(255, 255, 255, 0.1)'}`,
                        borderRadius: '16px',
                        padding: '20px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <h4 style={{
                          fontSize: '16px',
                          fontWeight: 700,
                          color: '#fff',
                          margin: '0 0 4px 0'
                        }}>
                          {day.dayName} - {day.date.toLocaleDateString()}
                        </h4>
                        {(day.hasWorkout || day.hasMealPlan) ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {day.hasWorkout && (
                              <div>
                                <p style={{
                                  fontSize: '14px',
                                  color: '#FFD700',
                                  fontWeight: 600,
                                  margin: '0 0 4px 0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}>
                                  💪 {day.workoutType}
                                </p>
                                <p style={{
                                  fontSize: '12px',
                                  color: '#bbb',
                                  margin: 0
                                }}>
                                  {day.workoutPlan} • Est. {day.duration} min
                                </p>
                              </div>
                            )}
                            {day.hasMealPlan && (
                              <div>
                                <p style={{
                                  fontSize: '14px',
                                  color: '#90EE90',
                                  fontWeight: 600,
                                  margin: '0 0 4px 0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}>
                                  🍽️ Meal Plan
                                </p>
                                <p style={{
                                  fontSize: '12px',
                                  color: '#bbb',
                                  margin: 0
                                }}>
                                  {day.mealPlan?.name || 'Custom meal plan'} • {day.mealPlan?.meals?.length || 3} meals
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p style={{
                            fontSize: '14px',
                            color: '#888',
                            margin: 0
                          }}>
                            Rest day
                          </p>
                        )}
                      </div>
                      
                      {(day.hasWorkout || day.hasMealPlan) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          {day.hasWorkout && (
                            <>
                              <input
                                type="time"
                                value={day.scheduledTime || '09:00'}
                                onChange={(e) => updateWorkoutTime(index, e.target.value)}
                                style={{
                                  padding: '8px 12px',
                                  background: 'rgba(255, 255, 255, 0.1)',
                                  border: '1px solid rgba(255, 255, 255, 0.2)',
                                  borderRadius: '8px',
                                  color: '#fff',
                                  fontSize: '12px'
                                }}
                              />
                              <Link
                                to={`/execute-workout/${day.planId}`}
                                state={day.dayData ? { selectedDay: day.selectedDay, dayData: day.dayData } : undefined}
                                style={{
                                  padding: '8px 16px',
                                  background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  textDecoration: 'none',
                                  transition: 'all 0.3s ease'
                                }}
                              >
                                Start Workout
                              </Link>
                            </>
                          )}
                          {day.hasMealPlan && (
                            <Link
                              to="/nutrition"
                              state={{ mealPlan: day.mealPlan }}
                              style={{
                                padding: '8px 16px',
                                background: 'linear-gradient(135deg, #90EE90 0%, #32CD32 100%)',
                                color: '#000',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '600',
                                textDecoration: 'none',
                                transition: 'all 0.3s ease'
                              }}
                            >
                              View Meals
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '40px 20px'
                }}>
                  <Clock size={48} color="#666" style={{ marginBottom: '16px' }} />
                  <p style={{
                    color: '#bbb',
                    fontSize: '16px',
                    margin: 0
                  }}>
                    No workout plans scheduled. Create a workout plan to see your upcoming sessions.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <div>
            {/* Stats Overview Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '24px',
              marginBottom: '32px'
            }}>
              {/* Total Workouts */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <Dumbbell size={32} color="#FFD700" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#FFD700', margin: '0 0 4px 0' }}>
                  {trainingStats.totalWorkouts}
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Total Workouts</p>
              </div>

              {/* Total Time */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 200, 81, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <Clock size={32} color="#00C851" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#00C851', margin: '0 0 4px 0' }}>
                  {Math.floor(trainingStats.totalMinutes / 60)}h {trainingStats.totalMinutes % 60}m
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Total Training Time</p>
              </div>

              {/* Total Exercises */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 122, 255, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <Target size={32} color="#007AFF" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#007AFF', margin: '0 0 4px 0' }}>
                  {trainingStats.totalExercises}
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Exercises Completed</p>
              </div>

              {/* Total Weight */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 159, 10, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <TrendingUp size={32} color="#FF9F0A" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#FF9F0A', margin: '0 0 4px 0' }}>
                  {trainingStats.totalWeight.toLocaleString()} kg
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Total Weight Lifted</p>
              </div>

              {/* Average Duration */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(147, 51, 234, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <BarChart3 size={32} color="#9333ea" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#9333ea', margin: '0 0 4px 0' }}>
                  {trainingStats.averageDuration} min
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Average Duration</p>
              </div>

              {/* Sleep Score */}
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(139, 69, 19, 0.3)',
                borderRadius: '20px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                textAlign: 'center'
              }}>
                <Zap size={32} color="#8B4513" style={{ marginBottom: '12px' }} />
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#8B4513', margin: '0 0 4px 0' }}>
                  {trainingStats.sleepScore}%
                </h3>
                <p style={{ fontSize: '14px', color: '#bbb', margin: 0 }}>Sleep Score (7-day avg)</p>
              </div>
            </div>

            {/* Muscle Group Analysis */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px',
              boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                fontSize: '24px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '24px',
                textAlign: 'center'
              }}>
                Muscle Group Analysis
              </h3>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px'
              }}>
                <div style={{
                  background: 'rgba(0, 200, 81, 0.1)',
                  border: '1px solid rgba(0, 200, 81, 0.3)',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center'
                }}>
                  <h4 style={{ color: '#00C851', fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                    Most Trained
                  </h4>
                  <p style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                    {trainingStats.mostTrainedMuscle}
                  </p>
                </div>
                
                <div style={{
                  background: 'rgba(255, 59, 48, 0.1)',
                  border: '1px solid rgba(255, 59, 48, 0.3)',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center'
                }}>
                  <h4 style={{ color: '#ff3b30', fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                    Needs Attention
                  </h4>
                  <p style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                    {trainingStats.leastTrainedMuscle}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CalendarPage;
