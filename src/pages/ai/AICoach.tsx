import React, { useState } from 'react';
import { theme } from '../../config/theme';
import { ArrowLeft, Sparkles, Save, MessageSquare, Camera, Bot, Brain, Target, Utensils, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../../services/api';
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import type { AICoachFormData, GeneratedWorkoutPlan } from '../../types/database';

const AICoach: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useFirebaseAuth();
  const [currentView, setCurrentView] = useState<'dashboard' | 'workout-generator'>('dashboard');
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedWorkoutPlan | null>(null);
  
  // Competition Schedule state
  const [showCompetitionModal, setShowCompetitionModal] = useState(false);
  const [competitionDates, setCompetitionDates] = useState<Array<{ name: string; date: string }>>([]);
  const [newCompetition, setNewCompetition] = useState<{ name: string; date: string }>({ name: '', date: '' });
  
  const [formData, setFormData] = useState<AICoachFormData>({
    goal: '',
    training_style: '',
    muscle_groups: [],
    equipment: [],
    days_per_week: 3,
    session_duration: 60,
    experience_level: '',
    injuries: '',
    preferences: '',
    preferred_days: []
  });

  // Competition Schedule functions
  const addCompetitionDate = () => {
    if (!newCompetition.name || !newCompetition.date) return;
    setCompetitionDates([...competitionDates, newCompetition]);
    setNewCompetition({ name: '', date: '' });
  };
  
  const deleteCompetitionDate = (index: number) => {
    setCompetitionDates(competitionDates.filter((_, i) => i !== index));
  };

  // Calculate training phase based on competition dates
  const getTrainingPhase = (date: string) => {
    if (competitionDates.length === 0) return null;
    
    const currentDate = new Date(date);
    const nearestCompetition = competitionDates
      .map(comp => ({ ...comp, dateObj: new Date(comp.date) }))
      .filter(comp => comp.dateObj >= currentDate)
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())[0];
    
    if (!nearestCompetition) return null;
    
    const daysUntilCompetition = Math.ceil((nearestCompetition.dateObj.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilCompetition <= 7) return { phase: 'peak', color: '#FFD700', emoji: '🏆' };
    if (daysUntilCompetition <= 14) return { phase: 'taper', color: '#FF9500', emoji: '📉' };
    if (daysUntilCompetition <= 28) return { phase: 'build', color: '#007AFF', emoji: '💪' };
    return { phase: 'base', color: '#34C759', emoji: '🏃' };
  };

  // Competition Modal Component
  const CompetitionModal = () => (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: '#1a1a1a',
        border: '1px solid #333',
        borderRadius: '16px',
        padding: '32px',
        maxWidth: '400px',
        width: '100%',
        margin: '20px'
      }}>
        <h2 style={{
          fontSize: '22px',
          fontWeight: 700,
          color: '#FFD700',
          marginBottom: '16px',
          textAlign: 'center'
        }}>Competition Schedule</h2>
        
        {/* Training Periodization Guide */}
        <div style={{ 
          background: '#222', 
          borderRadius: '8px', 
          padding: '12px', 
          marginBottom: '16px',
          border: '1px solid #333'
        }}>
          <h4 style={{ color: '#FFD700', fontSize: '14px', margin: '0 0 8px 0' }}>Training Phases:</h4>
          <div style={{ fontSize: '12px', color: '#ccc', lineHeight: '1.4' }}>
            <div>🏃 <strong>Base Phase:</strong> 4+ weeks out - Build endurance foundation</div>
            <div>💪 <strong>Build Phase:</strong> 2-4 weeks out - Increase intensity</div>
            <div>📉 <strong>Taper Phase:</strong> 1-2 weeks out - Reduce volume, maintain intensity</div>
            <div>🏆 <strong>Peak Phase:</strong> Competition week - Focus on performance</div>
          </div>
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Competition Name"
            value={newCompetition.name}
            onChange={e => setNewCompetition({ ...newCompetition, name: e.target.value })}
            style={{ 
              width: '100%', 
              marginBottom: '8px', 
              padding: '12px', 
              borderRadius: '8px', 
              border: '1px solid #333', 
              background: '#222', 
              color: '#fff',
              fontSize: '14px'
            }}
          />
          <input
            type="date"
            value={newCompetition.date}
            onChange={e => setNewCompetition({ ...newCompetition, date: e.target.value })}
            style={{ 
              width: '100%', 
              marginBottom: '12px', 
              padding: '12px', 
              borderRadius: '8px', 
              border: '1px solid #333', 
              background: '#222', 
              color: '#fff',
              fontSize: '14px'
            }}
          />
          <button 
            onClick={addCompetitionDate} 
            style={{ 
              width: '100%', 
              padding: '12px', 
              borderRadius: '8px', 
              background: '#FFD700', 
              color: '#222', 
              fontWeight: 600, 
              border: 'none', 
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            Add Competition
          </button>
        </div>
        <div style={{ marginBottom: '16px' }}>
          {competitionDates.length === 0 ? (
            <p style={{ color: '#888', textAlign: 'center', margin: '16px 0' }}>No competitions scheduled.</p>
          ) : (
            competitionDates.map((comp, idx) => {
              const daysUntil = Math.ceil((new Date(comp.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              const phase = getTrainingPhase(new Date().toISOString().split('T')[0]);
              const isUpcoming = daysUntil >= 0;
              
              return (
                <div key={idx} style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  background: isUpcoming ? '#222' : '#1a1a1a', 
                  borderRadius: '8px', 
                  padding: '12px', 
                  marginBottom: '8px',
                  border: isUpcoming ? '1px solid #333' : '1px solid #2a2a2a',
                  opacity: isUpcoming ? 1 : 0.6
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px',
                      marginBottom: '4px'
                    }}>
                      <span style={{ color: '#FFD700', fontWeight: 600, fontSize: '14px' }}>{comp.name}</span>
                      {isUpcoming && phase && (
                        <span style={{ 
                          background: phase.color + '20', 
                          color: phase.color, 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontSize: '10px',
                          fontWeight: 600,
                          textTransform: 'uppercase'
                        }}>
                          {phase.emoji} {phase.phase}
                        </span>
                      )}
                    </div>
                    <div style={{ color: '#fff', fontSize: '12px', opacity: 0.8 }}>
                      {comp.date}
                      {isUpcoming && (
                        <span style={{ 
                          marginLeft: '8px', 
                          color: daysUntil <= 7 ? '#FFD700' : daysUntil <= 14 ? '#FF9500' : '#34C759',
                          fontWeight: 600 
                        }}>
                          • {daysUntil === 0 ? 'Today!' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                        </span>
                      )}
                      {!isUpcoming && (
                        <span style={{ marginLeft: '8px', color: '#666' }}>• Past</span>
                      )}
                    </div>
                  </div>
                  <button 
                    onClick={() => deleteCompetitionDate(idx)} 
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      color: '#ff6b6b', 
                      fontWeight: 700, 
                      fontSize: '18px', 
                      cursor: 'pointer',
                      padding: '4px 8px'
                    }}
                  >
                    ✕
                  </button>
                </div>
              );
            })
          )}
        </div>
        <button 
          onClick={() => setShowCompetitionModal(false)} 
          style={{ 
            width: '100%', 
            padding: '12px', 
            borderRadius: '8px', 
            background: '#333', 
            color: '#FFD700', 
            fontWeight: 600, 
            border: 'none',
            fontSize: '14px',
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  );

  // If viewing the workout generator, show the original form
  if (currentView === 'workout-generator') {
    return <WorkoutGeneratorForm 
      formData={formData}
      setFormData={setFormData}
      currentStep={currentStep}
      setCurrentStep={setCurrentStep}
      loading={loading}
      setLoading={setLoading}
      saved={saved}
      setSaved={setSaved}
      generatedPlan={generatedPlan}
      setGeneratedPlan={setGeneratedPlan}
      onBack={() => setCurrentView('dashboard')}
      user={user}
      navigate={navigate}
      competitionDates={competitionDates}
      getTrainingPhase={getTrainingPhase}
    />;
  }

  // Main AI Dashboard
  return (
    <div style={{ 
      background: theme.bg, 
      minHeight: '100vh', 
      padding: '20px',
      color: '#fff'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '24px',
          padding: '30px',
          marginBottom: '30px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          textAlign: 'center'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            gap: '15px',
            marginBottom: '15px'
          }}>
            <Brain size={32} style={{ color: '#FFD700' }} />
            <h1 style={{ 
              fontSize: '32px', 
              fontWeight: 'bold', 
              margin: 0,
              background: 'linear-gradient(135deg, #FFD700, #FFA500)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              AI Fitness Coach
            </h1>
          </div>
          <p style={{ 
            fontSize: '18px', 
            color: '#B0B0B0', 
            maxWidth: '600px',
            margin: '0 auto'
          }}>
            Your intelligent fitness companion powered by advanced AI technology
          </p>
        </div>

        {/* AI Features Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
          gap: '25px',
          marginBottom: '30px'
        }}>
          
          {/* Workout Generator */}
          <AIFeatureCard
            icon={<Target size={28} />}
            title="Workout Generator"
            description="Create personalized workout plans based on your goals, equipment, and schedule"
            color="#FFD700"
            onClick={() => setCurrentView('workout-generator')}
          />

          {/* AI Chat */}
          <AIFeatureCard
            icon={<MessageSquare size={28} />}
            title="AI Chat Assistant"
            description="Get instant answers to fitness questions and personalized advice"
            color="#00D2FF"
            onClick={() => navigate('/ai-chat')}
          />

          {/* Form Analysis */}
          <AIFeatureCard
            icon={<Camera size={28} />}
            title="Form Analysis"
            description="Real-time exercise form correction using computer vision technology"
            color="#FF6B6B"
            onClick={() => navigate('/ai-form-coach')}
          />

          {/* Body Analysis */}
          <AIFeatureCard
            icon={<Brain size={28} />}
            title="Body Composition Analysis"
            description="AI-powered body analysis from photos with personalized recommendations"
            color="#8A2BE2"
            onClick={() => navigate('/ai-body-analysis')}
          />

          {/* Nutrition AI */}
          <AIFeatureCard
            icon={<Utensils size={28} />}
            title="Nutrition Coach"
            description="AI-powered meal planning, food suggestions, and nutrition tracking"
            color="#4ECDC4"
            onClick={() => navigate('/nutrition')}
          />

          {/* Offline Workouts */}
          <AIFeatureCard
            icon={<Bot size={28} />}
            title="Offline Assistant"
            description="Track workouts and get AI guidance even without internet connection"
            color="#9B59B6"
            onClick={() => navigate('/offline-workout')}
          />

          {/* Competition Schedule */}
          <AIFeatureCard
            icon={<Trophy size={28} />}
            title="Competition Schedule"
            description="Track your competition dates and optimize training phases accordingly"
            color="#FFD700"
            onClick={() => setShowCompetitionModal(true)}
          />
        </div>

        {/* Recent Activity or Tips */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '25px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: 'bold', 
            marginBottom: '15px',
            color: '#FFD700'
          }}>
            AI Tips & Insights
          </h3>
          <div style={{ 
            color: '#B0B0B0', 
            fontSize: '16px',
            lineHeight: '1.6'
          }}>
            💡 <strong>Pro Tip:</strong> Use the AI Chat to ask specific questions about exercise form, nutrition timing, or workout modifications.<br/>
            🎯 <strong>Personalization:</strong> The more you interact with our AI features, the better they understand your preferences.<br/>
            📱 <strong>Offline Ready:</strong> Download workouts for offline use when you don't have internet access.
          </div>
        </div>
      </div>
      
      {/* Competition Modal */}
      {showCompetitionModal && <CompetitionModal />}
    </div>
  );
};

interface AIFeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  onClick: () => void;
}

const AIFeatureCard: React.FC<AIFeatureCardProps> = ({ icon, title, description, color, onClick }) => {
  return (
    <div
      onClick={onClick}
      style={{
        background: 'rgba(255, 255, 255, 0.05)',
        backdropFilter: 'blur(10px)',
        borderRadius: '20px',
        padding: '25px',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-5px)';
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
        e.currentTarget.style.borderColor = color;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '15px',
        marginBottom: '15px'
      }}>
        <div style={{ color, padding: '10px', background: `${color}20`, borderRadius: '12px' }}>
          {icon}
        </div>
        <h3 style={{
          fontSize: '18px',
          fontWeight: 'bold',
          margin: 0,
          color: '#fff'
        }}>
          {title}
        </h3>
      </div>
      <p style={{
        color: '#B0B0B0',
        fontSize: '14px',
        lineHeight: '1.5',
        margin: 0
      }}>
        {description}
      </p>
    </div>
  );
};

// Original workout generator form component
const WorkoutGeneratorForm: React.FC<{
  formData: AICoachFormData;
  setFormData: React.Dispatch<React.SetStateAction<AICoachFormData>>;
  currentStep: number;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  saved: boolean;
  setSaved: React.Dispatch<React.SetStateAction<boolean>>;
  generatedPlan: GeneratedWorkoutPlan | null;
  setGeneratedPlan: React.Dispatch<React.SetStateAction<GeneratedWorkoutPlan | null>>;
  onBack: () => void;
  user: any;
  navigate: any;
  competitionDates: Array<{ name: string; date: string }>;
  getTrainingPhase: (date: string) => { phase: string; color: string; emoji: string } | null;
}> = ({ formData, setFormData, currentStep, setCurrentStep, loading, setLoading, saved, setSaved, generatedPlan, setGeneratedPlan, onBack, user, navigate, competitionDates, getTrainingPhase }) => {

  const steps = [
  'Basic Info',
  'Training Preferences', 
  'Equipment & Schedule',
  'Additional Details'
  ];

  const goals = [
    'Weight Loss',
    'Muscle Gain',
    'Strength Training',
    'Endurance',
    'General Fitness',
    'Sport-Specific Training'
  ];

  const trainingStyles = [
    'Bodyweight',
    'Weight Training',
    'Cardio',
    'HIIT',
    'Powerlifting',
    'Functional Training'
  ];

  const muscleGroups = [
    'Chest',
    'Back',
    'Shoulders',
    'Arms',
    'Legs',
    'Core',
    'Full Body'
  ];

  const equipmentOptions = [
    'Dumbbells',
    'Barbell',
    'Resistance Bands',
    'Kettlebells',
    'Pull-up Bar',
    'Bench',
    'Cardio Equipment',
    'Bodyweight Only'
  ];

  const experienceLevels = [
    'Beginner',
    'Intermediate',
    'Advanced'
  ];

  const handleArrayToggle = (fieldName: keyof AICoachFormData, value: string) => {
    const currentArray = formData[fieldName] as string[];
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value];
    
    setFormData({ ...formData, [fieldName]: newArray });
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    setSaved(false); // Reset saved state for new plan
    try {
      console.log('🤖 Sending workout plan request to backend...');
      console.log('📊 Form data being sent:', formData);
      
      // Use centralized API service for consistency
      const planData = await apiService.generateWorkoutPlan({
        goal: formData.goal,
        training_style: formData.training_style,
        muscle_groups: formData.muscle_groups,
        equipment: formData.equipment,
        days_per_week: formData.days_per_week,
        session_duration: formData.session_duration,
        experience_level: formData.experience_level,
        injuries: formData.injuries,
        preferences: formData.preferences,
        preferred_days: formData.preferred_days
      });

      console.log('✅ Received AI-generated plan:', planData);
        
      // Convert backend format to frontend format
      const plan: GeneratedWorkoutPlan = {
        name: planData.name || `${formData.goal} - ${formData.experience_level} Plan`,
        description: planData.description || `Custom AI workout plan targeting ${formData.muscle_groups.join(', ')} with ${formData.training_style} training style.`,
        days: planData.days || [],
        monthlySchedule: planData.monthlySchedule || []
      };
      
      setGeneratedPlan(plan);
      
      // Save to backend storage for calendar integration
      try {
        const backendPlan = {
          name: plan.name,
          description: plan.description,
          exercises: plan.days.flatMap(day => day.exercises || []),
          difficulty: formData.experience_level,
          estimatedDuration: formData.session_duration,
          isAIGenerated: true,
          generatedAt: new Date().toISOString(),
          formData: formData,
          schedule: plan.monthlySchedule
        };
        
        await apiService.createWorkoutPlan(backendPlan);
        console.log('💾 Plan saved to backend storage for calendar');
      } catch (backendError) {
        console.error('Failed to save to backend storage:', backendError);
      }
      
      // Also save to Firebase if user is logged in
      if (user) {
        const firebasePlan = {
          name: plan.name,
          description: plan.description,
          exercises: plan.days.flatMap(day => day.exercises || []),
          difficulty: formData.experience_level,
          estimatedDuration: formData.session_duration,
          isAIGenerated: true,
          originalFormData: formData
        };
        
        await firebaseApi.createWorkoutPlan(user.uid, firebasePlan);
        console.log('💾 Plan also saved to Firebase');
      }
    } catch (error) {
      console.error('Error generating workout plan:', error);
      alert('Error generating workout plan. Please try again or check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const [showScheduler, setShowScheduler] = useState(false);
  const [weeklySchedule, setWeeklySchedule] = useState<{[key: string]: number}>({});

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const handleSavePlan = async () => {
    if (!generatedPlan || loading || saved) return;

    // Use AI-generated schedule if available, otherwise ask for manual scheduling
    if (Object.keys(weeklySchedule).length === 0 && !generatedPlan.monthlySchedule) {
      setShowScheduler(true);
      return;
    }

    setLoading(true);
    try {
      // Use AI-generated schedule if no manual schedule provided
      const scheduleToUse = Object.keys(weeklySchedule).length > 0 ? weeklySchedule : null;
      
      // Save the AI-generated plan with scheduling information
      const planToSave = {
        name: generatedPlan.name,
        description: generatedPlan.description,
        days: generatedPlan.days,
        weeklySchedule: scheduleToUse,
        monthlySchedule: generatedPlan.monthlySchedule, // Include AI schedule
        isScheduled: !!scheduleToUse || !!generatedPlan.monthlySchedule,
        exercises: generatedPlan.days?.flatMap(day => day.exercises) || [],
        difficulty: formData.experience_level || 'intermediate',
        estimatedDuration: 45,
        isPublic: false
      };

      if (!user) {
        alert('Please log in to save workout plans');
        return;
      }

      await firebaseApi.createWorkoutPlan(user.uid, planToSave);

      // Also save to backend storage for calendar integration
      try {
        const backendPlan = {
          name: planToSave.name,
          description: planToSave.description,
          exercises: planToSave.exercises,
          difficulty: planToSave.difficulty,
          estimatedDuration: planToSave.estimatedDuration,
          isAIGenerated: true,
          generatedAt: new Date().toISOString(),
          weeklySchedule: planToSave.weeklySchedule,
          isScheduled: planToSave.isScheduled
        };
        
        await apiService.createWorkoutPlan(backendPlan);
        console.log('💾 Plan saved to backend storage for calendar');
      } catch (backendError) {
        console.error('Failed to save to backend storage:', backendError);
      }

      alert('Workout plan saved successfully with weekly schedule!');
      setSaved(true);
      // Navigate back to workout plans
      navigate('/workout-plans');
    } catch (error) {
      console.error('Error saving workout plan:', error);
      alert('Error saving workout plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleDay = (dayName: string, dayIndex: number) => {
    setWeeklySchedule(prev => ({
      ...prev,
      [dayName]: dayIndex
    }));
  };

  const removeScheduleDay = (dayName: string) => {
    setWeeklySchedule(prev => {
      const newSchedule = { ...prev };
      delete newSchedule[dayName];
      return newSchedule;
    });
  };

  const completeScheduling = () => {
    if (Object.keys(weeklySchedule).length === 0) {
      alert('Please schedule at least one workout day');
      return;
    }
    setShowScheduler(false);
    handleSavePlan();
  };

  if (generatedPlan) {
    console.log('🔍 Rendering plan:', generatedPlan);
    console.log('🔍 Days exist?', !!generatedPlan.days);
    console.log('🔍 Days length:', generatedPlan.days?.length);
    
    return (
      <div style={{ background: theme.bg, minHeight: '100vh' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '20px',
          borderBottom: '1px solid #333333',
          background: '#000000'
        }}>
          <button 
            onClick={() => setGeneratedPlan(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '600',
            color: '#FFFFFF',
            margin: 0
          }}>
            Generated Workout Plan
          </h1>
        </div>

        <div style={{ padding: '20px 20px 120px 20px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: '20px',
            gap: '16px'
          }}>
            <div style={{ flex: 1 }}>
              <h2 style={{
                fontSize: '20px',
                fontWeight: '600',
                color: '#FFFFFF',
                marginBottom: '8px'
              }}>
                {generatedPlan.name}
              </h2>
              <p style={{
                fontSize: '14px',
                color: '#CCCCCC',
                lineHeight: '1.4',
                margin: 0
              }}>
                {generatedPlan.description}
              </p>
            </div>
            <button
              onClick={handleSavePlan}
              disabled={loading || saved}
              style={{
                padding: '12px 16px',
                background: saved ? '#4CAF50' : loading ? '#333333' : '#00ff88',
                border: 'none',
                borderRadius: '8px',
                color: saved ? '#fff' : loading ? '#666666' : '#000000',
                fontSize: '14px',
                fontWeight: '600',
                cursor: (loading || saved) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Save size={16} />
              {saved ? 'Saved ✓' : loading ? 'Saving...' : 'Save Plan'}
            </button>
          </div>

          <div>
            {generatedPlan.days && generatedPlan.days.length > 0 ? (
              generatedPlan.days.map((day: any, dayIndex: number) => (
                <div 
                  key={dayIndex} 
                  style={{
                    padding: '20px',
                    background: '#1a1a1a',
                    borderRadius: '12px',
                    border: '1px solid #333333',
                    marginBottom: '16px'
                  }}
                >
                  <h3 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    color: '#FFFFFF',
                    marginBottom: '16px'
                  }}>
                    {day.day}
                  </h3>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    {day.exercises && day.exercises.map((exercise: any, exerciseIndex: number) => (
                      <div 
                        key={exerciseIndex} 
                        style={{
                          padding: '12px',
                          background: '#2a2a2a',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <div style={{
                          fontSize: '14px',
                          fontWeight: '500',
                          color: '#FFFFFF'
                        }}>
                          {exercise.name}
                        </div>
                        <div style={{
                          display: 'flex',
                          gap: '12px',
                          fontSize: '12px',
                          color: '#888888'
                        }}>
                          <span>{exercise.sets} sets</span>
                          <span>{exercise.reps} reps</span>
                          {exercise.weight && <span>{exercise.weight} lbs</span>}
                          <span>{exercise.rest_time}s rest</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div style={{
                padding: '20px',
                background: '#1a1a1a',
                borderRadius: '12px',
                border: '1px solid #333333'
              }}>
                <p style={{
                  fontSize: '16px',
                  color: '#888888',
                  margin: 0
                }}>
                  No workout days found in the generated plan.
                </p>
              </div>
            )}
          </div>

          {/* Monthly Schedule Display */}
          {generatedPlan.monthlySchedule && (
            <div className="card" style={{ marginTop: '24px' }}>
              <h3>📅 30-Day Workout Schedule - {generatedPlan.scheduleInfo?.timeframe}</h3>
              <div style={{ marginBottom: '16px' }}>
                <span style={{ marginRight: '16px', color: 'var(--success-color)' }}>
                  🏋️ {generatedPlan.scheduleInfo?.totalWorkoutDays} Workout Days
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  😴 {generatedPlan.scheduleInfo?.totalRestDays} Rest Days
                </span>
              </div>
              
              {/* Next 7 Days Preview */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ marginBottom: '12px', color: '#007bff' }}>🗓️ This Week</h4>
                
                {/* Training Phase Legend */}
                {competitionDates.length > 0 && (
                  <div style={{ 
                    background: 'rgba(255, 215, 0, 0.1)', 
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px', 
                    padding: '12px', 
                    marginBottom: '12px',
                    fontSize: '12px'
                  }}>
                    <div style={{ color: '#FFD700', fontWeight: 600, marginBottom: '6px' }}>📈 Periodization Phases:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', color: '#ccc' }}>
                      <span>🏃 <span style={{ color: '#34C759' }}>Base</span></span>
                      <span>💪 <span style={{ color: '#007AFF' }}>Build</span></span>
                      <span>📉 <span style={{ color: '#FF9500' }}>Taper</span></span>
                      <span>🏆 <span style={{ color: '#FFD700' }}>Peak</span></span>
                    </div>
                  </div>
                )}
                
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', 
                  gap: '8px'
                }}>
                  {generatedPlan.monthlySchedule.slice(0, 7).map((scheduleDay: any, index: number) => {
                    // Use backend isToday flag, with local date fallback for accuracy
                    const todayString = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format
                    const isToday = scheduleDay.isToday || scheduleDay.date === todayString;
                    const isWorkout = scheduleDay.type === 'workout';
                    // Check if this is a competition day
                    const isCompetition = competitionDates.some(comp => comp.date === scheduleDay.date);
                    // Get training phase for this day
                    const trainingPhase = getTrainingPhase(scheduleDay.date);
                    
                    return (
                      <div 
                        key={index}
                        style={{
                          padding: '12px',
                          textAlign: 'center',
                          backgroundColor: isCompetition
                            ? '#FFD700' // Gold for competition
                            : trainingPhase
                              ? trainingPhase.color + '20' // Phase color with transparency
                              : isWorkout 
                                ? '#28a745' // Green for workout days
                                : '#f8f9fa', // Light gray for rest days
                          color: isCompetition
                            ? '#222'
                            : trainingPhase && !isWorkout
                              ? trainingPhase.color
                              : isWorkout ? 'white' : '#495057',
                          borderRadius: '8px',
                          border: isToday 
                            ? '3px solid #007bff' 
                            : isCompetition 
                              ? '2px solid #FFD700' 
                              : trainingPhase
                                ? `2px solid ${trainingPhase.color}40`
                                : '1px solid #dee2e6',
                          position: 'relative',
                          minHeight: '70px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          boxShadow: isToday 
                            ? '0 4px 8px rgba(0,123,255,0.2)' 
                            : isCompetition 
                              ? '0 4px 12px rgba(255,215,0,0.3)' 
                              : trainingPhase
                                ? `0 3px 8px ${trainingPhase.color}20`
                                : '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                      >
                        <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>
                          {scheduleDay.dayOfWeek.substr(0, 3)}
                        </div>
                        <div style={{ 
                          fontWeight: isToday ? 'bold' : 'normal',
                          fontSize: '16px'
                        }}>
                          {scheduleDay.month}/{scheduleDay.dayOfMonth}
                        </div>
                        {isToday && (
                          <div style={{ 
                            fontSize: '10px', 
                            color: isWorkout ? '#fffacd' : '#007bff',
                            fontWeight: 'bold',
                            marginTop: '2px'
                          }}>
                            TODAY
                          </div>
                        )}
                        {isCompetition && (
                          <div style={{ fontSize: '12px', color: '#222', fontWeight: 'bold', marginTop: '4px' }}>
                            🏆 Competition
                          </div>
                        )}
                        {trainingPhase && !isCompetition && (
                          <div style={{ 
                            fontSize: '10px', 
                            color: trainingPhase.color, 
                            fontWeight: 600, 
                            marginTop: '2px',
                            textTransform: 'uppercase'
                          }}>
                            {trainingPhase.emoji} {trainingPhase.phase}
                          </div>
                        )}
                        {isWorkout && scheduleDay.workoutDay && (
                          <div style={{ fontSize: '11px', opacity: 0.9, marginTop: '4px' }}>
                            Day {((scheduleDay.workoutDay - 1) % generatedPlan.days.length) + 1}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full Month Calendar */}
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ marginBottom: '12px', color: '#6c757d' }}>📊 30-Day Overview</h4>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(7, 1fr)', 
                  gap: '2px',
                  fontSize: '11px'
                }}>
                  {/* Calendar Headers */}
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} style={{ 
                      textAlign: 'center', 
                      fontWeight: 'bold',
                      padding: '6px 2px',
                      color: '#495057',
                      backgroundColor: '#e9ecef',
                      borderRadius: '3px'
                    }}>
                      {day}
                    </div>
                  ))}
                  
                  {/* Add empty cells for the start of the month if needed */}
                  {Array.from({ length: new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() }, (_, i) => (
                    <div key={`empty-${i}`} style={{ padding: '4px' }}></div>
                  ))}
                  
                  {/* Calendar Days */}
                  {generatedPlan.monthlySchedule.map((scheduleDay: any, index: number) => {
                    // Use backend isToday flag, with local date fallback for accuracy
                    const todayString = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format
                    const isToday = scheduleDay.isToday || scheduleDay.date === todayString;
                    const isWorkout = scheduleDay.type === 'workout';
                    
                    return (
                      <div 
                        key={index}
                        style={{
                          padding: '4px 2px',
                          textAlign: 'center',
                          backgroundColor: isWorkout 
                            ? '#28a745' // Green for workout days
                            : '#f8f9fa', // Light gray for rest days
                          color: isWorkout ? 'white' : '#495057', // White text on green, dark gray on light
                          borderRadius: '3px',
                          border: isToday ? '2px solid #007bff' : '1px solid #dee2e6', // Blue border for today
                          position: 'relative',
                          minHeight: '24px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          fontSize: '10px',
                          boxShadow: isToday ? '0 2px 4px rgba(0,123,255,0.3)' : 'none'
                        }}
                      >
                        <div style={{ fontWeight: isToday ? 'bold' : 'normal' }}>
                          {scheduleDay.dayOfMonth}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              <div style={{ marginTop: '16px', fontSize: '14px' }}>
                <div style={{ marginBottom: '8px' }}>
                  <strong>Legend:</strong>
                </div>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ 
                      width: '16px', 
                      height: '16px', 
                      backgroundColor: '#28a745', // Green for workout
                      borderRadius: '4px'
                    }}></div>
                    <span style={{ color: '#495057' }}>Workout Day</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ 
                      width: '16px', 
                      height: '16px', 
                      backgroundColor: '#f8f9fa', // Light gray for rest
                      borderRadius: '4px',
                      border: '1px solid #dee2e6'
                    }}></div>
                    <span style={{ color: '#495057' }}>Rest Day</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ 
                      width: '16px', 
                      height: '16px', 
                      backgroundColor: 'transparent',
                      borderRadius: '4px',
                      border: '2px solid #007bff' // Blue border for today
                    }}></div>
                    <span style={{ color: '#495057' }}>Today</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AI Scheduling Modal */}
        {showScheduler && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}>
            <div style={{
              background: 'rgba(0, 0, 0, 0.9)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '24px',
              padding: '32px',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8)'
            }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #FFD700 0%, #00ff88 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '16px',
                textAlign: 'center'
              }}>
                🤖 AI Workout Scheduler
              </h2>
              
              <p style={{
                color: '#bbb',
                textAlign: 'center',
                marginBottom: '24px',
                fontSize: '16px',
                lineHeight: 1.5
              }}>
                Let me help you schedule your {generatedPlan?.days?.length || 0}-day workout plan throughout the week. 
                Which days work best for you?
              </p>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '12px',
                marginBottom: '24px'
              }}>
                {daysOfWeek.map((dayName, index) => {
                  const isSelected = weeklySchedule[dayName] !== undefined;
                  const workoutDayIndex = weeklySchedule[dayName];
                  
                  return (
                    <button
                      key={dayName}
                      onClick={() => {
                        if (isSelected) {
                          removeScheduleDay(dayName);
                        } else {
                          // Find next available workout day
                          const usedDays = Object.values(weeklySchedule);
                          const availableDays = generatedPlan?.days?.map((_, i) => i) || [];
                          const nextDay = availableDays.find(day => !usedDays.includes(day));
                          
                          if (nextDay !== undefined) {
                            handleScheduleDay(dayName, nextDay);
                          }
                        }
                      }}
                      disabled={!isSelected && Object.keys(weeklySchedule).length >= (generatedPlan?.days?.length || 0)}
                      style={{
                        background: isSelected 
                          ? 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)'
                          : 'rgba(0, 0, 0, 0.6)',
                        border: isSelected 
                          ? '1px solid #00ff88'
                          : '1px solid rgba(255, 215, 0, 0.2)',
                        borderRadius: '16px',
                        padding: '16px',
                        color: isSelected ? '#00ff88' : '#fff',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '8px',
                        opacity: (!isSelected && Object.keys(weeklySchedule).length >= (generatedPlan?.days?.length || 0)) ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.4)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ fontSize: '16px' }}>{dayName}</div>
                      {isSelected && (
                        <div style={{
                          fontSize: '12px',
                          background: 'rgba(0, 255, 136, 0.2)',
                          border: '1px solid #00ff8833',
                          borderRadius: '8px',
                          padding: '2px 8px'
                        }}>
                          Day {workoutDayIndex + 1}
                        </div>
                      )}
                      {isSelected && (
                        <div style={{
                          fontSize: '10px',
                          opacity: 0.8
                        }}>
                          {generatedPlan?.days?.[workoutDayIndex]?.day}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Schedule Summary */}
              {Object.keys(weeklySchedule).length > 0 && (
                <div style={{
                  background: 'rgba(0, 255, 136, 0.1)',
                  border: '1px solid rgba(0, 255, 136, 0.3)',
                  borderRadius: '16px',
                  padding: '16px',
                  marginBottom: '24px'
                }}>
                  <h4 style={{
                    color: '#00ff88',
                    marginBottom: '12px',
                    fontSize: '16px',
                    fontWeight: 600
                  }}>
                    📅 Your Weekly Schedule
                  </h4>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    {Object.entries(weeklySchedule).map(([day, dayIndex]) => (
                      <div key={day} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        color: '#00ff88',
                        fontSize: '14px'
                      }}>
                        <span>{day}</span>
                        <span style={{ opacity: 0.8 }}>
                          {generatedPlan?.days?.[dayIndex]?.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setShowScheduler(false)}
                  style={{
                    flex: 1,
                    background: 'rgba(220, 38, 38, 0.6)',
                    border: '1px solid rgba(220, 38, 38, 0.3)',
                    borderRadius: '16px',
                    padding: '16px',
                    color: '#fff',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(220, 38, 38, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(220, 38, 38, 0.6)';
                  }}
                >
                  Skip Scheduling
                </button>
                
                <button
                  onClick={completeScheduling}
                  disabled={Object.keys(weeklySchedule).length === 0}
                  style={{
                    flex: 2,
                    background: Object.keys(weeklySchedule).length > 0 
                      ? 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)'
                      : 'rgba(128, 128, 128, 0.3)',
                    border: Object.keys(weeklySchedule).length > 0 
                      ? '1px solid #00ff88'
                      : '1px solid rgba(128, 128, 128, 0.3)',
                    borderRadius: '16px',
                    padding: '16px',
                    color: Object.keys(weeklySchedule).length > 0 ? '#00ff88' : '#888',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: Object.keys(weeklySchedule).length > 0 ? 'pointer' : 'not-allowed',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    if (Object.keys(weeklySchedule).length > 0) {
                      e.currentTarget.style.background = '#00ff8822';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (Object.keys(weeklySchedule).length > 0) {
                      e.currentTarget.style.background = 'linear-gradient(135deg, #00ff8822 0%, transparent 100%)';
                    }
                  }}
                >
                  <Save size={16} />
                  Save with Schedule ({Object.keys(weeklySchedule).length}/{generatedPlan?.days?.length || 0})
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ background: '#000000', minHeight: '100vh' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '20px',
        borderBottom: '1px solid #333333',
        background: '#000000'
      }}>
        <button
          onClick={() => navigate('/dashboard')}
          style={{
            background: 'none',
            border: 'none',
            color: '#FFFFFF',
            cursor: 'pointer',
            padding: '4px'
          }}
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '8px'
          }}>
            <Sparkles style={{ color: '#00ff88' }} size={24} />
            <h1 style={{
              fontSize: '24px',
              fontWeight: '600',
              color: '#FFFFFF',
              margin: 0
            }}>
              AI Workout Coach
            </h1>
          </div>
          <p style={{
            fontSize: '14px',
            color: '#888888',
            margin: 0
          }}>
            Get a personalized workout plan generated by AI based on your goals and preferences
          </p>
        </div>
      </div>

      {/* Progress Indicator */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        padding: '20px',
        borderBottom: '1px solid #333333'
      }}>
        {steps.map((step, index) => (
          <div
            key={index}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              color: index === currentStep ? '#00ff88' : index < currentStep ? '#FFFFFF' : '#666666'
            }}
          >
            <span style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: index === currentStep ? '#00ff88' : index < currentStep ? '#00ff88' : '#333333',
              color: index <= currentStep ? '#000000' : '#666666',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>{index + 1}</span>
            <span style={{
              fontSize: '11px',
              fontWeight: '500',
              textAlign: 'center'
            }}>{step}</span>
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div style={{ padding: '20px 20px 120px 20px' }}>
        {/* Step 1: Basic Info */}
        {currentStep === 0 && (
          <div>
            <h2 style={{
            fontSize: '20px', 
            fontWeight: '600', 
            color: '#FFFFFF', 
            marginBottom: '20px' 
            }}>What's your primary fitness goal?</h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              marginBottom: '32px'
            }}>
              {goals.map((goal) => (
                <button
                  key={goal}
                  onClick={() => setFormData({ ...formData, goal })}
                  style={{
                    padding: '16px',
                    background: formData.goal === goal ? '#00ff88' : '#1a1a1a',
                    border: `1px solid ${formData.goal === goal ? '#00ff88' : '#333333'}`,
                    borderRadius: '8px',
                    color: formData.goal === goal ? '#000000' : '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {goal}
                </button>
              ))}
            </div>

            <div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#FFFFFF',
                marginBottom: '16px'
              }}>What's your experience level?</h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '12px'
              }}>
                {experienceLevels.map((level) => (
                  <button
                    key={level}
                    onClick={() => setFormData({ ...formData, experience_level: level })}
                    style={{
                      padding: '16px',
                      background: formData.experience_level === level ? '#00ff88' : '#1a1a1a',
                      border: `1px solid ${formData.experience_level === level ? '#00ff88' : '#333333'}`,
                      borderRadius: '8px',
                      color: formData.experience_level === level ? '#000000' : '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Training Preferences */}
        {currentStep === 1 && (
          <div>
            <div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#FFFFFF',
                marginBottom: '16px'
              }}>Preferred training style</h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px',
                marginBottom: '32px'
              }}>
                {trainingStyles.map((style) => (
                  <button
                    key={style}
                    onClick={() => setFormData({ ...formData, training_style: style })}
                    style={{
                      padding: '16px',
                      background: formData.training_style === style ? '#00ff88' : '#1a1a1a',
                      border: `1px solid ${formData.training_style === style ? '#00ff88' : '#333333'}`,
                      borderRadius: '8px',
                      color: formData.training_style === style ? '#000000' : '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#FFFFFF',
                marginBottom: '16px'
              }}>Target muscle groups</h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '12px'
              }}>
                {muscleGroups.map((group) => (
                  <button
                    key={group}
                    onClick={() => handleArrayToggle('muscle_groups', group)}
                    style={{
                      padding: '16px',
                      background: formData.muscle_groups.includes(group) ? '#00ff88' : '#1a1a1a',
                      border: `1px solid ${formData.muscle_groups.includes(group) ? '#00ff88' : '#333333'}`,
                      borderRadius: '8px',
                      color: formData.muscle_groups.includes(group) ? '#000000' : '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Equipment & Schedule */}
        {currentStep === 2 && (
          <div>
            <div>
              <h3>Available equipment</h3>
              <div className="selection-grid">
                {equipmentOptions.map((equipment) => (
                  <button
                    key={equipment}
                    onClick={() => handleArrayToggle('equipment', equipment)}
                    className={`selection-item ${
                      formData.equipment.includes(equipment) ? 'selected' : ''
                    }`}
                  >
                    {equipment}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2" style={{ gap: '16px' }}>
              <div className="form-group">
                <label>Workout days per week</label>
                <select
                  value={formData.days_per_week}
                  onChange={(e) => setFormData({ ...formData, days_per_week: parseInt(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map(days => (
                    <option key={days} value={days}>{days} days</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Session duration (minutes)</label>
                <select
                  value={formData.session_duration}
                  onChange={(e) => setFormData({ ...formData, session_duration: parseInt(e.target.value) })}
                >
                  {[30, 45, 60, 90, 120].map(duration => (
                    <option key={duration} value={duration}>{duration} minutes</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <h3>Preferred workout days</h3>
              <p style={{ color: '#888', fontSize: '14px', marginBottom: '12px' }}>
                Select the days you prefer to workout on (I'll schedule your workouts on these days)
              </p>
              <div className="selection-grid">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                  <button
                    key={day}
                    onClick={() => handleArrayToggle('preferred_days', day)}
                    className={`selection-item ${
                      formData.preferred_days.includes(day) ? 'selected' : ''
                    }`}
                    style={{
                      backgroundColor: formData.preferred_days.includes(day) 
                        ? '#4CAF50' 
                        : 'rgba(255, 255, 255, 0.05)',
                      borderColor: formData.preferred_days.includes(day) 
                        ? '#4CAF50' 
                        : 'rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Additional Details */}
        {currentStep === 3 && (
          <div>
            <div className="form-group">
              <label>Any injuries or limitations?</label>
              <textarea
                value={formData.injuries}
                onChange={(e) => setFormData({ ...formData, injuries: e.target.value })}
                rows={3}
                placeholder="Describe any injuries, physical limitations, or areas to avoid..."
              />
            </div>

            <div className="form-group">
              <label>Additional preferences</label>
              <textarea
                value={formData.preferences}
                onChange={(e) => setFormData({ ...formData, preferences: e.target.value })}
                rows={3}
                placeholder="Any specific preferences, favorite exercises, or other details..."
              />
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="step-navigation" style={{
        position: 'sticky',
        bottom: '20px',
        background: 'rgba(26, 26, 26, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '16px',
        padding: '16px 24px',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        marginTop: '32px'
      }}>
        <div className="step-counter" style={{
          fontSize: '14px',
          color: '#FFD700',
          fontWeight: '600',
          marginBottom: '12px',
          textAlign: 'center'
        }}>
          Step {currentStep + 1} of {steps.length}
        </div>
        <div className="nav-buttons" style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'center'
        }}>
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="btn btn-outline"
            style={{
              padding: '12px 24px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              background: 'rgba(255, 255, 255, 0.05)',
              color: currentStep === 0 ? '#666' : '#fff',
              cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.3s ease'
            }}
          >
            Previous
          </button>

          {currentStep < steps.length - 1 ? (
            <button
              onClick={handleNext}
              className="btn btn-primary"
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#000',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.02)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleGeneratePlan}
              disabled={loading || !formData.goal || !formData.experience_level}
              className="btn btn-secondary"
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                border: 'none',
                background: loading || !formData.goal || !formData.experience_level 
                  ? 'rgba(255, 255, 255, 0.1)' 
                  : 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                color: loading || !formData.goal || !formData.experience_level ? '#666' : '#fff',
                cursor: loading || !formData.goal || !formData.experience_level ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s ease'
              }}
            >
              <Sparkles size={16} />
              {loading ? 'Generating...' : 'Generate Plan'}
            </button>
          )}
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-content">
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
            <p>Generating your personalized workout plan...</p>
          </div>
        </div>
      )}

      {/* Generated Plan Display */}
      {generatedPlan && !loading && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.3)',
          borderRadius: '24px',
          padding: '32px',
          margin: '32px 20px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            marginBottom: '24px' 
          }}>
            <div>
              <h2 style={{ 
                fontSize: '28px', 
                fontWeight: '800',
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: 0,
                marginBottom: '8px'
              }}>
                🎯 Your AI-Generated Plan
              </h2>
              <h3 style={{ 
                color: '#fff', 
                fontSize: '20px', 
                fontWeight: '600',
                margin: 0 
              }}>
                {(generatedPlan as GeneratedWorkoutPlan).name}
              </h3>
            </div>
            <button
              onClick={handleSavePlan}
              disabled={loading || saved}
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                border: 'none',
                background: saved ? 'linear-gradient(135deg, #4CAF50 0%, #2E7D32 100%)' : loading ? '#333333' : 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
                color: '#fff',
                cursor: (loading || saved) ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s ease'
              }}
            >
              <Save size={16} />
              {saved ? 'Saved ✓' : loading ? 'Saving...' : 'Save Plan'}
            </button>
          </div>
          
          <p style={{ color: '#ccc', marginBottom: '32px', lineHeight: '1.6' }}>
            {(generatedPlan as GeneratedWorkoutPlan).description}
          </p>

          <div style={{ display: 'grid', gap: '24px' }}>
            {(generatedPlan as GeneratedWorkoutPlan).days?.map((day: any, dayIndex: number) => (
              <div key={dayIndex} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '16px',
                padding: '24px'
              }}>
                <h4 style={{
                  color: '#FFD700',
                  fontSize: '18px',
                  fontWeight: '700',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  💪 {day.name || `Day ${dayIndex + 1}`}
                  {day.focus && (
                    <span style={{ 
                      color: '#ccc', 
                      fontSize: '14px', 
                      fontWeight: '400' 
                    }}>
                      - {day.focus}
                    </span>
                  )}
                </h4>
                
                <div style={{ display: 'grid', gap: '16px' }}>
                  {day.exercises?.map((exercise: any, exIndex: number) => (
                    <div key={exIndex} style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      borderRadius: '12px',
                      padding: '16px',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '12px'
                      }}>
                        <div>
                          <h5 style={{
                            color: '#fff',
                            fontSize: '16px',
                            fontWeight: '600',
                            margin: '0 0 4px 0'
                          }}>
                            {exercise.name}
                          </h5>
                          {exercise.muscle_target && (
                            <p style={{
                              color: '#888',
                              fontSize: '12px',
                              margin: 0,
                              textTransform: 'capitalize'
                            }}>
                              Targets: {exercise.muscle_target}
                            </p>
                          )}
                        </div>
                        {exercise.equipment && (
                          <span style={{
                            background: 'rgba(255, 215, 0, 0.1)',
                            color: '#FFD700',
                            fontSize: '11px',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontWeight: '500'
                          }}>
                            {exercise.equipment}
                          </span>
                        )}
                      </div>
                      
                      <div style={{
                        display: 'flex',
                        gap: '16px',
                        alignItems: 'center',
                        flexWrap: 'wrap'
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: '#fff'
                        }}>
                          <strong>{exercise.sets}</strong>
                          <span style={{ fontSize: '14px' }}>sets ×</span>
                          <strong>{exercise.reps}</strong>
                          <span style={{ fontSize: '14px' }}>reps</span>
                        </div>
                        
                        <div style={{
                          color: '#ccc',
                          fontSize: '14px'
                        }}>
                          • Rest: <strong>{exercise.rest_time}s</strong>
                        </div>
                        
                        {exercise.weight_guidance && (
                          <div style={{
                            color: '#888',
                            fontSize: '12px'
                          }}>
                            Weight: {exercise.weight_guidance}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {(generatedPlan as GeneratedWorkoutPlan).monthlySchedule && (generatedPlan as GeneratedWorkoutPlan).monthlySchedule!.length > 0 && (
            <div style={{ marginTop: '32px' }}>
              <h4 style={{
                color: '#FFD700',
                fontSize: '18px',
                fontWeight: '700',
                marginBottom: '16px'
              }}>
                📅 30-Day Schedule
              </h4>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                gap: '8px',
                maxHeight: '200px',
                overflowY: 'auto',
                padding: '16px',
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '12px'
              }}>
                {(generatedPlan as GeneratedWorkoutPlan).monthlySchedule!.slice(0, 14).map((scheduleDay: any, index: number) => (
                  <div key={index} style={{
                    padding: '8px',
                    borderRadius: '8px',
                    background: scheduleDay.type === 'workout' 
                      ? 'rgba(0, 200, 81, 0.2)' 
                      : 'rgba(255, 255, 255, 0.1)',
                    border: `1px solid ${scheduleDay.type === 'workout' ? '#00C851' : 'rgba(255, 255, 255, 0.1)'}`,
                    textAlign: 'center'
                  }}>
                    <div style={{
                      color: '#fff',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      {scheduleDay.dayOfMonth}
                    </div>
                    <div style={{
                      color: scheduleDay.type === 'workout' ? '#00C851' : '#888',
                      fontSize: '10px',
                      textTransform: 'capitalize'
                    }}>
                      {scheduleDay.type === 'workout' ? `Day ${scheduleDay.workoutDay}` : 'Rest'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AICoach;
