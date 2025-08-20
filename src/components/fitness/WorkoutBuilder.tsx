import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { theme } from '../../config/theme';
import { apiService } from '../../services/api';
import { Search, Plus, X, Filter, Calendar, Dumbbell, Clock, Target, Zap } from 'lucide-react';
import ExerciseGif from '../ui/ExerciseGif';

type Exercise = {
  id: string | number;
  name: string;
  equipment?: string;
  target?: string;
  bodyPart?: string;
  gifUrl?: string;
  videoUrl?: string;
  instructions?: string[] | string;
};

type WorkoutExercise = {
  exercise: Exercise;
  sets: number;
  reps: number;
  rest: number;
};

type WorkoutDay = {
  name: string;
  exercises: WorkoutExercise[];
};

const getSuggestedExercises = (exercises: Exercise[], usedExercises: WorkoutExercise[]): Exercise[] => {
  const usedIds = new Set(usedExercises.map(w => w.exercise.id));
  const usedBodyParts = new Set(usedExercises.map(w => w.exercise.bodyPart));
  
  return exercises
    .filter(e => !usedIds.has(e.id))
    .sort((a, b) => {
      // Prioritize different body parts
      const aUsed = usedBodyParts.has(a.bodyPart);
      const bUsed = usedBodyParts.has(b.bodyPart);
      if (aUsed !== bUsed) return aUsed ? 1 : -1;
      return 0;
    })
    .slice(0, 8);
};

const bodyPartFilters = [
  'All', 'chest', 'shoulders', 'back', 'arms', 'legs', 'core', 'cardio'
];

const WorkoutBuilder: React.FC = () => {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [bodyPartFilter, setBodyPartFilter] = useState<string>('All');
  const [sets, setSets] = useState<number>(3);
  const [reps, setReps] = useState<number>(10);
  const [rest, setRest] = useState<number>(60);
  const [workoutDays, setWorkoutDays] = useState<WorkoutDay[]>([
    { name: 'Day 1', exercises: [] }
  ]);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const [planName, setPlanName] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);
  const [showInfoId, setShowInfoId] = useState<string | number | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    fetch('/api/exercises')
      .then(res => {
        if (!res.ok) {
          throw new Error('Failed to fetch exercises: ' + res.status);
        }
        return res.json();
      })
      .then(data => {
        setExercises(data.exercises || []);
        setFetchError(null);
      })
      .catch(err => {
        console.error('🛑 Exercise fetch error:', err);
        setExercises([]);
        setFetchError(err.message);
      });
  }, []);

  const currentWorkout = workoutDays[currentDayIndex];

  const filteredExercises = exercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ex.bodyPart && ex.bodyPart.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (ex.target && ex.target.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesFilter = bodyPartFilter === 'All' || 
                         (ex.bodyPart && ex.bodyPart.toLowerCase() === bodyPartFilter.toLowerCase());
    
    return matchesSearch && matchesFilter;
  });

  const addDay = () => {
    setWorkoutDays([...workoutDays, { name: `Day ${workoutDays.length + 1}`, exercises: [] }]);
  };

  const removeDay = (dayIndex: number) => {
    if (workoutDays.length > 1) {
      const newDays = workoutDays.filter((_, i) => i !== dayIndex);
      setWorkoutDays(newDays);
      if (currentDayIndex >= newDays.length) {
        setCurrentDayIndex(newDays.length - 1);
      }
    }
  };

  const updateDayName = (dayIndex: number, name: string) => {
    const newDays = [...workoutDays];
    newDays[dayIndex].name = name;
    setWorkoutDays(newDays);
  };

  const addExerciseToWorkout = (exercise: Exercise, customSets?: number, customReps?: number, customRest?: number) => {
    const workoutExercise: WorkoutExercise = {
      exercise,
      sets: customSets || sets,
      reps: customReps || reps,
      rest: customRest || rest
    };

    const newDays = [...workoutDays];
    newDays[currentDayIndex].exercises.push(workoutExercise);
    setWorkoutDays(newDays);

    // Reset form
    setSets(3);
    setReps(10);
    setRest(60);
    setSelectedExercise(null);
    setShowExerciseModal(false);
  };

  const removeExercise = (exerciseIndex: number) => {
    const newDays = [...workoutDays];
    newDays[currentDayIndex].exercises = newDays[currentDayIndex].exercises.filter((_, i) => i !== exerciseIndex);
    setWorkoutDays(newDays);
  };

  const updateExercise = (exerciseIndex: number, updates: Partial<WorkoutExercise>) => {
    const newDays = [...workoutDays];
    newDays[currentDayIndex].exercises[exerciseIndex] = {
      ...newDays[currentDayIndex].exercises[exerciseIndex],
      ...updates
    };
    setWorkoutDays(newDays);
  };

  const handleSave = async () => {
    if (!planName.trim()) {
      alert('Please enter a plan name');
      return;
    }

    const totalExercises = workoutDays.reduce((total, day) => total + day.exercises.length, 0);
    if (totalExercises === 0) {
      alert('Please add at least one exercise to your plan');
      return;
    }

    setIsSaving(true);

    try {
      // Format the workout plan data
      const planData = {
        name: planName.trim(),
        description: planDescription.trim() || `Custom workout plan with ${workoutDays.length} day${workoutDays.length > 1 ? 's' : ''} and ${totalExercises} exercises`,
        days: workoutDays.map(day => ({
          name: day.name,
          exercises: day.exercises.map(we => ({
            name: we.exercise.name,
            sets: we.sets,
            reps: we.reps,
            rest_time: we.rest,
            instructions: Array.isArray(we.exercise.instructions) 
              ? we.exercise.instructions.join(' ') 
              : we.exercise.instructions || '',
            equipment: we.exercise.equipment || '',
            target: we.exercise.target || we.exercise.bodyPart || '',
            bodyPart: we.exercise.bodyPart || ''
          }))
        })),
        // Also create a flattened exercises array for compatibility
        exercises: workoutDays.flatMap(day => 
          day.exercises.map(we => ({
            name: we.exercise.name,
            sets: we.sets,
            reps: we.reps,
            weight: 0,
            rest_time: we.rest
          }))
        )
      };

      console.log('🚀 Saving workout plan:', planData);

      const result = await apiService.createWorkoutPlan(planData);
      
      console.log('✅ Workout plan saved successfully:', result);
      
      // Reset form
      setPlanName('');
      setPlanDescription('');
      setWorkoutDays([{ name: 'Day 1', exercises: [] }]);
      setCurrentDayIndex(0);
      
      alert('Workout plan saved successfully! You can find it in your workout plans.');
      
      // Navigate to workout plans page
      navigate('/workout-plans');
      
    } catch (error) {
      console.error('❌ Failed to save workout plan:', error);
      alert('Failed to save workout plan. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const suggested = getSuggestedExercises(exercises, currentWorkout.exercises);
  const totalExercises = workoutDays.reduce((total, day) => total + day.exercises.length, 0);

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)', 
      minHeight: '100vh', 
      color: '#fff',
      padding: '20px'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {fetchError && (
          <div style={{ 
            background: 'rgba(255, 59, 48, 0.1)', 
            border: '1px solid rgba(255, 59, 48, 0.3)',
            borderRadius: '12px', 
            padding: '16px', 
            marginBottom: '24px', 
            color: '#ff6b6b' 
          }}>
            Failed to load exercises: {fetchError}
          </div>
        )}

        {/* Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 16px 0',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <Dumbbell size={32} />
            Create Workout Plan
          </h1>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#cccccc' }}>
                Plan Name *
              </label>
              <input
                type="text"
                value={planName}
                onChange={e => setPlanName(e.target.value)}
                placeholder="e.g. Push Pull Legs, Full Body Blast"
                style={{ 
                  width: '100%',
                  padding: '12px', 
                  borderRadius: '12px', 
                  border: '1px solid rgba(255, 255, 255, 0.2)', 
                  background: 'rgba(255, 255, 255, 0.05)', 
                  color: '#fff', 
                  fontSize: '16px'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#cccccc' }}>
                Description (Optional)
              </label>
              <input
                type="text"
                value={planDescription}
                onChange={e => setPlanDescription(e.target.value)}
                placeholder="Brief description of your workout plan"
                style={{ 
                  width: '100%',
                  padding: '12px', 
                  borderRadius: '12px', 
                  border: '1px solid rgba(255, 255, 255, 0.2)', 
                  background: 'rgba(255, 255, 255, 0.05)', 
                  color: '#fff', 
                  fontSize: '16px'
                }}
              />
            </div>
          </div>

          {/* Plan Stats */}
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{
              background: 'rgba(255, 215, 0, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Calendar size={16} style={{ color: '#FFD700' }} />
              <span style={{ color: '#FFD700', fontWeight: '600' }}>{workoutDays.length} Day{workoutDays.length !== 1 ? 's' : ''}</span>
            </div>
            <div style={{
              background: 'rgba(76, 175, 80, 0.1)',
              border: '1px solid rgba(76, 175, 80, 0.3)',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Target size={16} style={{ color: '#4CAF50' }} />
              <span style={{ color: '#4CAF50', fontWeight: '600' }}>{totalExercises} Exercise{totalExercises !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px' }}>
          {/* Sidebar - Exercise Search */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '20px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            height: 'fit-content',
            position: 'sticky',
            top: '20px'
          }}>
            <h3 style={{ 
              margin: '0 0 16px 0', 
              fontSize: '18px', 
              fontWeight: '700',
              color: '#FFD700',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Search size={20} />
              Exercise Library
            </h3>

            {/* Search Input */}
            <div style={{ marginBottom: '16px', position: 'relative' }}>
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search exercises..."
                style={{
                  width: '100%',
                  padding: '12px 40px 12px 12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#fff',
                  fontSize: '14px'
                }}
              />
              <Search size={16} style={{ 
                position: 'absolute', 
                right: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)',
                color: '#888'
              }} />
            </div>

            {/* Body Part Filters */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Filter size={16} style={{ color: '#888' }} />
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#cccccc' }}>Filter by Body Part</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {bodyPartFilters.map(filter => (
                  <button
                    key={filter}
                    onClick={() => setBodyPartFilter(filter)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '20px',
                      border: 'none',
                      background: bodyPartFilter === filter 
                        ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                        : 'rgba(255, 255, 255, 0.1)',
                      color: bodyPartFilter === filter ? '#000' : '#cccccc',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise Results */}
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '8px', fontSize: '12px', color: '#888' }}>
                {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''} found
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredExercises.slice(0, 20).map(exercise => (
                  <div
                    key={exercise.id}
                    style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '12px',
                      cursor: 'pointer',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => {
                      setSelectedExercise(exercise);
                      setShowExerciseModal(true);
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    }}
                  >
                    <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>
                      {exercise.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#888' }}>
                      {exercise.bodyPart} • {exercise.equipment}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content - Workout Days */}
          <div>
            {/* Day Tabs */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '20px',
              padding: '20px',
              marginBottom: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
                  Workout Days
                </h3>
                <button
                  onClick={addDay}
                  style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    color: '#000',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px'
                  }}
                >
                  <Plus size={16} />
                  Add Day
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {workoutDays.map((day, index) => (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => setCurrentDayIndex(index)}
                      style={{
                        padding: '12px 16px',
                        borderRadius: '12px',
                        border: 'none',
                        background: currentDayIndex === index
                          ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                          : 'rgba(255, 255, 255, 0.1)',
                        color: currentDayIndex === index ? '#000' : '#cccccc',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <input
                        type="text"
                        value={day.name}
                        onChange={(e) => {
                          e.stopPropagation();
                          updateDayName(index, e.target.value);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'inherit',
                          fontWeight: 'inherit',
                          fontSize: '14px',
                          width: '80px'
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span style={{ 
                        fontSize: '12px', 
                        background: currentDayIndex === index ? 'rgba(0,0,0,0.2)' : 'rgba(255,215,0,0.2)',
                        padding: '2px 6px',
                        borderRadius: '8px'
                      }}>
                        {day.exercises.length}
                      </span>
                    </button>
                    {workoutDays.length > 1 && (
                      <button
                        onClick={() => removeDay(index)}
                        style={{
                          background: 'rgba(255, 59, 48, 0.2)',
                          border: '1px solid rgba(255, 59, 48, 0.3)',
                          borderRadius: '8px',
                          padding: '4px',
                          color: '#ff6b6b',
                          cursor: 'pointer'
                        }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Current Day Exercises */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '20px',
              padding: '20px',
              marginBottom: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h3 style={{ 
                margin: '0 0 16px 0', 
                fontSize: '18px', 
                fontWeight: '700',
                color: '#FFD700'
              }}>
                {currentWorkout.name} - Exercises ({currentWorkout.exercises.length})
              </h3>

              {currentWorkout.exercises.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '40px',
                  color: '#888',
                  fontSize: '16px'
                }}>
                  <Dumbbell size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                  <p>No exercises added yet.</p>
                  <p style={{ fontSize: '14px' }}>Search and click exercises from the sidebar to add them.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {currentWorkout.exercises.map((we, index) => (
                    <div
                      key={index}
                      style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '12px',
                        padding: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '700', fontSize: '16px', marginBottom: '4px' }}>
                          {we.exercise.name}
                        </div>
                        <div style={{ fontSize: '14px', color: '#888' }}>
                          {we.exercise.bodyPart} • {we.exercise.equipment}
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="number"
                            value={we.sets}
                            onChange={(e) => updateExercise(index, { sets: parseInt(e.target.value) || 1 })}
                            min="1"
                            max="10"
                            style={{
                              width: '50px',
                              padding: '6px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              background: 'rgba(255, 255, 255, 0.05)',
                              color: '#fff',
                              textAlign: 'center'
                            }}
                          />
                          <span style={{ fontSize: '14px', color: '#888' }}>sets</span>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="number"
                            value={we.reps}
                            onChange={(e) => updateExercise(index, { reps: parseInt(e.target.value) || 1 })}
                            min="1"
                            max="100"
                            style={{
                              width: '50px',
                              padding: '6px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              background: 'rgba(255, 255, 255, 0.05)',
                              color: '#fff',
                              textAlign: 'center'
                            }}
                          />
                          <span style={{ fontSize: '14px', color: '#888' }}>reps</span>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="number"
                            value={we.rest}
                            onChange={(e) => updateExercise(index, { rest: parseInt(e.target.value) || 30 })}
                            min="10"
                            max="300"
                            step="10"
                            style={{
                              width: '60px',
                              padding: '6px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              background: 'rgba(255, 255, 255, 0.05)',
                              color: '#fff',
                              textAlign: 'center'
                            }}
                          />
                          <span style={{ fontSize: '14px', color: '#888' }}>sec</span>
                        </div>
                        
                        <button
                          onClick={() => removeExercise(index)}
                          style={{
                            background: 'rgba(255, 59, 48, 0.2)',
                            border: '1px solid rgba(255, 59, 48, 0.3)',
                            borderRadius: '8px',
                            padding: '8px',
                            color: '#ff6b6b',
                            cursor: 'pointer'
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Save Button */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              borderRadius: '20px',
              padding: '30px',
              border: '2px solid rgba(255, 215, 0, 0.3)',
              textAlign: 'center',
              marginTop: '30px'
            }}>
              <div style={{ 
                marginBottom: '16px', 
                fontSize: '14px', 
                color: '#cccccc' 
              }}>
                {!planName.trim() && '⚠️ Plan name required'}
                {planName.trim() && totalExercises === 0 && '⚠️ Add at least one exercise'}
                {planName.trim() && totalExercises > 0 && '✅ Ready to save!'}
              </div>
              
              <button
                onClick={handleSave}
                disabled={isSaving || !planName.trim() || totalExercises === 0}
                style={{
                  background: (isSaving || !planName.trim() || totalExercises === 0)
                    ? 'rgba(128, 128, 128, 0.5)'
                    : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: (isSaving || !planName.trim() || totalExercises === 0) ? '#888' : '#000',
                  border: '2px solid rgba(255, 215, 0, 0.5)',
                  borderRadius: '16px',
                  padding: '20px 40px',
                  fontSize: '20px',
                  fontWeight: '700',
                  cursor: (isSaving || !planName.trim() || totalExercises === 0) ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  width: '100%',
                  maxWidth: '400px',
                  margin: '0 auto',
                  minHeight: '60px'
                }}
              >
                <Zap size={24} />
                {isSaving ? 'Saving Plan...' : 'Save Workout Plan'}
              </button>
            </div>
          </div>
        </div>

        {/* Exercise Modal */}
        {showExerciseModal && selectedExercise && (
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
              position: 'relative'
            }}>
              <button
                onClick={() => setShowExerciseModal(false)}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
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

              <h3 style={{
                margin: '0 0 16px 0',
                fontSize: '24px',
                fontWeight: '700',
                color: '#FFD700'
              }}>
                {selectedExercise.name}
              </h3>

              {/* Exercise Demonstration GIF */}
              <div style={{ marginBottom: '20px' }}>
                <ExerciseGif 
                  exercise={selectedExercise}
                  height="250px"
                  showControls={true}
                  autoPlay={true}
                />
              </div>

              <div style={{ marginBottom: '20px', color: '#cccccc' }}>
                <div style={{ marginBottom: '8px' }}>
                  <strong>Body Part:</strong> {selectedExercise.bodyPart}
                </div>
                <div style={{ marginBottom: '8px' }}>
                  <strong>Equipment:</strong> {selectedExercise.equipment}
                </div>
                {selectedExercise.target && (
                  <div style={{ marginBottom: '8px' }}>
                    <strong>Target:</strong> {selectedExercise.target}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Sets
                  </label>
                  <input
                    type="number"
                    value={sets}
                    onChange={(e) => setSets(parseInt(e.target.value) || 1)}
                    min="1"
                    max="10"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#fff',
                      textAlign: 'center'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Reps
                  </label>
                  <input
                    type="number"
                    value={reps}
                    onChange={(e) => setReps(parseInt(e.target.value) || 1)}
                    min="1"
                    max="100"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#fff',
                      textAlign: 'center'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Rest (sec)
                  </label>
                  <input
                    type="number"
                    value={rest}
                    onChange={(e) => setRest(parseInt(e.target.value) || 30)}
                    min="10"
                    max="300"
                    step="10"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#fff',
                      textAlign: 'center'
                    }}
                  />
                </div>
              </div>

              <button
                onClick={() => addExerciseToWorkout(selectedExercise)}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '16px',
                  padding: '16px',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Plus size={20} />
                Add to {currentWorkout.name}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkoutBuilder;
