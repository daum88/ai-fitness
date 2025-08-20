import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Dumbbell, Bot, Zap, Play, Calendar, Clock, Trash2, Edit3, X } from 'lucide-react';
import { apiService } from '../../services/api';
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import { WorkoutPlan } from '../../types/database';

const WorkoutPlans: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useFirebaseAuth();
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDayModal, setShowDayModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<WorkoutPlan | null>(null);
  const [selectedDays, setSelectedDays] = useState<string[]>([]);

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    loadWorkoutPlans();
  }, []);

  const loadWorkoutPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!user) {
        setWorkoutPlans([]);
        setLoading(false);
        return;
      }
      const plans = await firebaseApi.getUserWorkoutPlans(user.uid);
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
      console.log('📋 Loaded workout plans:', plans);
    } catch (err) {
      console.error('Failed to load workout plans:', err);
      setError('Failed to load workout plans. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deletePlan = async (planId: string | number) => {
    if (!confirm('Are you sure you want to delete this workout plan?')) return;
    
    try {
      if (!user) return;
      await firebaseApi.deleteWorkoutPlan(String(planId));
      console.log('✅ Plan deleted successfully:', planId);
      await loadWorkoutPlans(); // Refresh the list
    } catch (err) {
      console.error('Failed to delete plan:', err);
      alert('Failed to delete workout plan. Please try again.');
    }
  };

  const viewPlanDetails = (planId: string | number) => {
    navigate(`/workout-plans/${planId}`);
  };

  const editWorkoutDays = (plan: WorkoutPlan) => {
    setSelectedPlan(plan);
    setSelectedDays(plan.scheduledDays || []);
    setShowDayModal(true);
  };

  const saveDaySchedule = async () => {
    if (!selectedPlan) return;

    try {
      // TODO: Implement API call to update workout days
      const updatedPlan = { ...selectedPlan, scheduledDays: selectedDays };
      console.log('🗓️ Updating workout days:', updatedPlan);
      
      // Update local state
      setWorkoutPlans(plans => 
        plans.map(p => p.id === selectedPlan.id ? updatedPlan : p)
      );
      
      setShowDayModal(false);
      setSelectedPlan(null);
    } catch (err) {
      console.error('Failed to update workout days:', err);
      alert('Failed to update workout days. Please try again.');
    }
  };

  const toggleDay = (day: string) => {
    setSelectedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const viewPlan = (plan: WorkoutPlan) => {
    navigate(`/workout-plans/${plan.id}`, { state: { plan } });
  };

  if (loading) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px'
      }}>
        <div style={{
          maxWidth: '800px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '50vh'
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '40px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            textAlign: 'center'
          }}>
            <Dumbbell size={48} style={{ color: '#FFD700', marginBottom: '20px' }} />
            <div>Loading your workout plans...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px'
      }}>
        <div style={{
          maxWidth: '800px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '50vh'
        }}>
          <div style={{
            background: 'rgba(255, 0, 0, 0.1)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '40px',
            border: '1px solid rgba(255, 0, 0, 0.3)',
            textAlign: 'center'
          }}>
            <div style={{ marginBottom: '20px', color: '#ff6b6b' }}>{error}</div>
            <button
              onClick={loadWorkoutPlans}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#000',
                border: 'none',
                borderRadius: '25px',
                padding: '12px 24px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Try Again
            </button>
          </div>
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
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: '30px',
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '20px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <Link
            to="/dashboard"
            style={{
              color: '#FFD700',
              textDecoration: 'none',
              marginRight: '20px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <ArrowLeft size={24} />
          </Link>
          <h1 style={{
            margin: 0,
            fontSize: '28px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <Dumbbell size={28} />
            Your Workout Plans
          </h1>
        </div>

        {/* Quick Actions */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '30px'
        }}>
          <Link
            to="/create-workout"
            style={{
              textDecoration: 'none',
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              borderRadius: '20px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              color: '#000',
              fontWeight: '600',
              transition: 'all 0.3s ease',
              border: 'none'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(255, 215, 0, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <Dumbbell size={20} />
            Create New Plan
          </Link>

          <Link
            to="/ai-coach"
            style={{
              textDecoration: 'none',
              background: 'rgba(147, 51, 234, 0.2)',
              backdropFilter: 'blur(10px)',
              borderRadius: '20px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              color: '#ffffff',
              fontWeight: '600',
              border: '1px solid rgba(147, 51, 234, 0.3)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(147, 51, 234, 0.3)';
              e.currentTarget.style.borderColor = '#9333ea';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(147, 51, 234, 0.2)';
              e.currentTarget.style.borderColor = 'rgba(147, 51, 234, 0.3)';
            }}
          >
            <Bot size={20} />
            AI Coach
          </Link>
        </div>

        {/* Workout Plans Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
          gap: '20px',
          marginBottom: '30px'
        }}>
          {workoutPlans.map((plan) => (
            <div
              key={plan.id}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(10px)',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.3)';
                e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '16px'
              }}>
                <div>
                  <h3 style={{
                    margin: '0 0 8px 0',
                    fontSize: '20px',
                    fontWeight: '700',
                    color: '#FFD700'
                  }}>
                    {plan.name}
                  </h3>
                  {plan.description && (
                    <p style={{
                      margin: '0 0 12px 0',
                      color: '#cccccc',
                      fontSize: '14px',
                      lineHeight: '1.4'
                    }}>
                      {plan.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deletePlan(plan.id!)}
                  style={{
                    background: 'rgba(255, 59, 48, 0.2)',
                    border: '1px solid rgba(255, 59, 48, 0.3)',
                    borderRadius: '10px',
                    padding: '8px',
                    color: '#ff6b6b',
                    cursor: 'pointer',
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
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Plan Stats */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '12px',
                marginBottom: '20px'
              }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '12px',
                  padding: '12px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
                    {plan.exercises?.length || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#cccccc' }}>Exercises</div>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '12px',
                  padding: '12px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
                    {plan.estimatedDuration || 45}m
                  </div>
                  <div style={{ fontSize: '12px', color: '#cccccc' }}>Duration</div>
                </div>
              </div>

              {/* Scheduled Days */}
              {plan.scheduledDays && plan.scheduledDays.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', color: '#cccccc', marginBottom: '8px' }}>
                    Scheduled Days:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {plan.scheduledDays.map(day => (
                      <span
                        key={day}
                        style={{
                          background: 'rgba(255, 215, 0, 0.2)',
                          color: '#FFD700',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}
                      >
                        {day.slice(0, 3)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => viewPlanDetails(plan.id!)}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.3s ease'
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
                  <Calendar size={16} />
                  View Plan
                </button>

                <button
                  onClick={() => editWorkoutDays(plan)}
                  style={{
                    flex: 1,
                    background: 'rgba(255, 215, 0, 0.1)',
                    color: '#FFD700',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '12px',
                    padding: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 215, 0, 0.2)';
                    e.currentTarget.style.borderColor = '#FFD700';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 215, 0, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.3)';
                  }}
                >
                  <Calendar size={16} />
                  Days
                </button>

                <button
                  onClick={() => viewPlan(plan)}
                  style={{
                    flex: 1,
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '12px',
                    padding: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  <Edit3 size={16} />
                  View
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {workoutPlans.length === 0 && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '60px 40px',
            textAlign: 'center',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <Dumbbell size={64} style={{ color: '#FFD700', marginBottom: '24px' }} />
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: '24px',
              fontWeight: '700',
              color: '#FFD700'
            }}>
              No Workout Plans Yet
            </h3>
            <p style={{
              margin: '0 0 32px 0',
              color: '#cccccc',
              lineHeight: '1.6',
              maxWidth: '400px',
              marginLeft: 'auto',
              marginRight: 'auto'
            }}>
              Create your first workout plan to start your fitness journey. You can build custom plans or let our AI coach help you.
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <Link
                to="/create-workout"
                style={{
                  textDecoration: 'none',
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  borderRadius: '25px',
                  padding: '16px 32px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 32px rgba(255, 215, 0, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <Dumbbell size={20} />
                Create Plan
              </Link>
              <Link
                to="/ai-coach"
                style={{
                  textDecoration: 'none',
                  background: 'rgba(147, 51, 234, 0.2)',
                  color: '#ffffff',
                  borderRadius: '25px',
                  padding: '16px 32px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid rgba(147, 51, 234, 0.3)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.background = 'rgba(147, 51, 234, 0.3)';
                  e.currentTarget.style.borderColor = '#9333ea';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.background = 'rgba(147, 51, 234, 0.2)';
                  e.currentTarget.style.borderColor = 'rgba(147, 51, 234, 0.3)';
                }}
              >
                <Bot size={20} />
                AI Coach
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Day Selection Modal */}
      {showDayModal && selectedPlan && (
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
            {/* Close Button */}
            <button
              onClick={() => setShowDayModal(false)}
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

            {/* Modal Header */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{
                margin: '0 0 8px 0',
                fontSize: '24px',
                fontWeight: '700',
                color: '#FFD700'
              }}>
                Schedule Workout Days
              </h3>
              <p style={{
                margin: 0,
                color: '#cccccc',
                fontSize: '16px'
              }}>
                {selectedPlan.name}
              </p>
            </div>

            {/* Day Selection Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '12px',
              marginBottom: '32px'
            }}>
              {weekDays.map(day => (
                <button
                  key={day}
                  onClick={() => toggleDay(day)}
                  style={{
                    background: selectedDays.includes(day) 
                      ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                      : 'rgba(255, 255, 255, 0.1)',
                    color: selectedDays.includes(day) ? '#000' : '#ffffff',
                    border: selectedDays.includes(day) 
                      ? 'none' 
                      : '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '16px',
                    padding: '16px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    fontSize: '14px'
                  }}
                  onMouseEnter={(e) => {
                    if (!selectedDays.includes(day)) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                      e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.3)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!selectedDays.includes(day)) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                    }
                  }}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Selected Count */}
            <div style={{
              textAlign: 'center',
              marginBottom: '24px',
              color: '#cccccc',
              fontSize: '14px'
            }}>
              {selectedDays.length === 0 
                ? 'Select workout days' 
                : `${selectedDays.length} day${selectedDays.length === 1 ? '' : 's'} selected`
              }
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowDayModal(false)}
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
                Cancel
              </button>
              <button
                onClick={saveDaySchedule}
                disabled={selectedDays.length === 0}
                style={{
                  flex: 1,
                  background: selectedDays.length > 0 
                    ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                    : 'rgba(255, 255, 255, 0.05)',
                  color: selectedDays.length > 0 ? '#000' : '#666',
                  border: 'none',
                  borderRadius: '16px',
                  padding: '16px',
                  fontWeight: '600',
                  cursor: selectedDays.length > 0 ? 'pointer' : 'not-allowed',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  if (selectedDays.length > 0) {
                    e.currentTarget.style.transform = 'scale(1.02)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedDays.length > 0) {
                    e.currentTarget.style.transform = 'scale(1)';
                  }
                }}
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutPlans;
