import React, { useState } from 'react';
import { Calendar, Clock, Target, Zap, TrendingUp, Info, User, Activity, Brain, Heart, Trophy } from 'lucide-react';

interface AdvancedSportSpecificTrainingProps {
  onProgramGenerated?: (data: SportProgram) => void;
}

interface SportProgram {
  sport: string;
  phase: string;
  movement_patterns: string[];
  weekly_schedule: Array<{
    day: string;
    focus: string;
    exercises: Array<{
      name: string;
      sets: number;
      reps: string;
      rest: string;
      notes?: string;
    }>;
    duration: string;
  }>;
  periodization: {
    current_phase: string;
    phase_duration: string;
    next_phase: string;
    progression_markers: string[];
  };
  performance_metrics: string[];
}

const AdvancedSportSpecificTraining: React.FC<AdvancedSportSpecificTrainingProps> = ({ onProgramGenerated }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Basic Sport Info
    sport: 'football',
    position: 'quarterback',
    experience: 'intermediate',
    season: 'off-season',
    competitionLevel: 'recreational',
    
    // Training Details
    trainingDays: 4,
    timePerSession: 60,
    availableEquipment: 'full-gym',
    preferredTime: 'morning',
    
    // Physical Profile
    age: 25,
    height: '5\'10"',
    weight: 180,
    dominantSide: 'right',
    bodyFatPercentage: '',
    
    // Performance Goals
    primaryGoals: '',
    specificMetrics: '',
    competitionDate: '',
    priorityAreas: [],
    
    // Current Status
    currentWeaknesses: '',
    strengthAreas: '',
    injuryHistory: '',
    previousTraining: '',
    
    // Advanced Preferences
    trainingStyle: 'balanced',
    recoveryPreference: 'moderate',
    intensityPreference: 'moderate',
    supplementation: '',
    nutritionPlan: '',
    
    // Monitoring
    trackingDevices: [],
    biometricData: '',
    sleepQuality: 7,
    stressLevel: 5,
    energyLevel: 7
  });
  
  const [program, setProgram] = useState<SportProgram | null>(null);
  const [loading, setLoading] = useState(false);

  const sports = [
    'football', 'basketball', 'soccer', 'tennis', 'baseball', 'hockey',
    'volleyball', 'swimming', 'track', 'wrestling', 'golf', 'rugby',
    'boxing', 'mma', 'cycling', 'running', 'weightlifting', 'crossfit'
  ];

  const positions = {
    football: ['quarterback', 'running back', 'wide receiver', 'tight end', 'offensive line', 'defensive line', 'linebacker', 'cornerback', 'safety'],
    basketball: ['point guard', 'shooting guard', 'small forward', 'power forward', 'center'],
    soccer: ['goalkeeper', 'defender', 'midfielder', 'forward', 'winger'],
    tennis: ['singles', 'doubles'],
    baseball: ['pitcher', 'catcher', 'infielder', 'outfielder'],
    hockey: ['forward', 'defenseman', 'goaltender'],
    volleyball: ['setter', 'outside hitter', 'middle blocker', 'libero', 'opposite'],
    swimming: ['sprinter', 'distance', 'stroke specialist', 'IM specialist'],
    track: ['sprinter', 'middle distance', 'distance', 'jumper', 'thrower', 'hurdler'],
    wrestling: ['lightweight', 'middleweight', 'heavyweight'],
    golf: ['amateur', 'competitive'],
    rugby: ['forward', 'back', 'scrum-half', 'fly-half'],
    boxing: ['lightweight', 'middleweight', 'heavyweight', 'amateur', 'professional'],
    mma: ['striker', 'grappler', 'all-around'],
    cycling: ['road', 'mountain bike', 'track', 'BMX'],
    running: ['sprinter', 'middle distance', 'marathon', 'trail'],
    weightlifting: ['powerlifter', 'olympic lifter', 'bodybuilder'],
    crossfit: ['competitor', 'recreational', 'games athlete']
  };

  const steps = [
    { id: 1, title: 'Sport & Position', icon: <Trophy className="w-5 h-5" /> },
    { id: 2, title: 'Physical Profile', icon: <User className="w-5 h-5" /> },
    { id: 3, title: 'Training Preferences', icon: <Activity className="w-5 h-5" /> },
    { id: 4, title: 'Performance Goals', icon: <Target className="w-5 h-5" /> },
    { id: 5, title: 'Current Status', icon: <Brain className="w-5 h-5" /> },
    { id: 6, title: 'Advanced Options', icon: <Heart className="w-5 h-5" /> }
  ];

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/training/sport-specific', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setProgram(data);
        onProgramGenerated?.(data);
      }
    } catch (error) {
      console.error('Error generating advanced sport-specific program:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Sport
              </label>
              <select
                value={formData.sport}
                onChange={(e) => setFormData({...formData, sport: e.target.value, position: ''})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                {sports.map(sport => (
                  <option key={sport} value={sport} style={{ background: '#2d2d2d', color: '#fff' }}>
                    {sport.charAt(0).toUpperCase() + sport.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Position/Role
              </label>
              <select
                value={formData.position}
                onChange={(e) => setFormData({...formData, position: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="" style={{ background: '#2d2d2d', color: '#fff' }}>Select position</option>
                {positions[formData.sport as keyof typeof positions]?.map(position => (
                  <option key={position} value={position} style={{ background: '#2d2d2d', color: '#fff' }}>
                    {position.charAt(0).toUpperCase() + position.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Experience Level
              </label>
              <select
                value={formData.experience}
                onChange={(e) => setFormData({...formData, experience: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="beginner" style={{ background: '#2d2d2d', color: '#fff' }}>Beginner (0-1 years)</option>
                <option value="intermediate" style={{ background: '#2d2d2d', color: '#fff' }}>Intermediate (2-4 years)</option>
                <option value="advanced" style={{ background: '#2d2d2d', color: '#fff' }}>Advanced (5-8 years)</option>
                <option value="elite" style={{ background: '#2d2d2d', color: '#fff' }}>Elite (8+ years)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Competition Level
              </label>
              <select
                value={formData.competitionLevel}
                onChange={(e) => setFormData({...formData, competitionLevel: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="recreational" style={{ background: '#2d2d2d', color: '#fff' }}>Recreational</option>
                <option value="high-school" style={{ background: '#2d2d2d', color: '#fff' }}>High School</option>
                <option value="college" style={{ background: '#2d2d2d', color: '#fff' }}>College</option>
                <option value="semi-professional" style={{ background: '#2d2d2d', color: '#fff' }}>Semi-Professional</option>
                <option value="professional" style={{ background: '#2d2d2d', color: '#fff' }}>Professional</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Season Phase
              </label>
              <select
                value={formData.season}
                onChange={(e) => setFormData({...formData, season: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="off-season" style={{ background: '#2d2d2d', color: '#fff' }}>Off-Season</option>
                <option value="pre-season" style={{ background: '#2d2d2d', color: '#fff' }}>Pre-Season</option>
                <option value="in-season" style={{ background: '#2d2d2d', color: '#fff' }}>In-Season</option>
                <option value="post-season" style={{ background: '#2d2d2d', color: '#fff' }}>Post-Season</option>
              </select>
            </div>
          </div>
        );

      case 2:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Age
              </label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({...formData, age: Number(e.target.value)})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Height
              </label>
              <input
                type="text"
                value={formData.height}
                onChange={(e) => setFormData({...formData, height: e.target.value})}
                placeholder="e.g., 5'10&quot; or 178cm"
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Weight (lbs)
              </label>
              <input
                type="number"
                value={formData.weight}
                onChange={(e) => setFormData({...formData, weight: Number(e.target.value)})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Dominant Side
              </label>
              <select
                value={formData.dominantSide}
                onChange={(e) => setFormData({...formData, dominantSide: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="right" style={{ background: '#2d2d2d', color: '#fff' }}>Right</option>
                <option value="left" style={{ background: '#2d2d2d', color: '#fff' }}>Left</option>
                <option value="ambidextrous" style={{ background: '#2d2d2d', color: '#fff' }}>Ambidextrous</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Body Fat % (optional)
              </label>
              <input
                type="text"
                value={formData.bodyFatPercentage}
                onChange={(e) => setFormData({...formData, bodyFatPercentage: e.target.value})}
                placeholder="e.g., 15%"
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Training Days per Week
              </label>
              <select
                value={formData.trainingDays}
                onChange={(e) => setFormData({...formData, trainingDays: Number(e.target.value)})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                {[2, 3, 4, 5, 6, 7].map(days => (
                  <option key={days} value={days} style={{ background: '#2d2d2d', color: '#fff' }}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Time per Session (minutes)
              </label>
              <select
                value={formData.timePerSession}
                onChange={(e) => setFormData({...formData, timePerSession: Number(e.target.value)})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                {[30, 45, 60, 75, 90, 120].map(time => (
                  <option key={time} value={time} style={{ background: '#2d2d2d', color: '#fff' }}>
                    {time} minutes
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Available Equipment
              </label>
              <select
                value={formData.availableEquipment}
                onChange={(e) => setFormData({...formData, availableEquipment: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="bodyweight" style={{ background: '#2d2d2d', color: '#fff' }}>Bodyweight Only</option>
                <option value="home-gym" style={{ background: '#2d2d2d', color: '#fff' }}>Home Gym (Basic)</option>
                <option value="full-gym" style={{ background: '#2d2d2d', color: '#fff' }}>Full Gym Access</option>
                <option value="specialized" style={{ background: '#2d2d2d', color: '#fff' }}>Sport-Specific Facility</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Preferred Training Time
              </label>
              <select
                value={formData.preferredTime}
                onChange={(e) => setFormData({...formData, preferredTime: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="morning" style={{ background: '#2d2d2d', color: '#fff' }}>Morning (6-10 AM)</option>
                <option value="midday" style={{ background: '#2d2d2d', color: '#fff' }}>Midday (10 AM-2 PM)</option>
                <option value="afternoon" style={{ background: '#2d2d2d', color: '#fff' }}>Afternoon (2-6 PM)</option>
                <option value="evening" style={{ background: '#2d2d2d', color: '#fff' }}>Evening (6-10 PM)</option>
              </select>
            </div>
          </div>
        );

      case 4:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Primary Performance Goals
              </label>
              <textarea
                value={formData.primaryGoals}
                onChange={(e) => setFormData({...formData, primaryGoals: e.target.value})}
                placeholder="Describe your main performance objectives (e.g., increase vertical jump, improve 40-yard dash time, enhance endurance...)"
                rows={3}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                  Specific Metrics to Track
                </label>
                <input
                  type="text"
                  value={formData.specificMetrics}
                  onChange={(e) => setFormData({...formData, specificMetrics: e.target.value})}
                  placeholder="e.g., Bench press 1RM, Sprint time, Body fat %"
                  style={{
                    width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                    color: '#fff', fontSize: '16px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                  Next Competition/Event Date
                </label>
                <input
                  type="date"
                  value={formData.competitionDate}
                  onChange={(e) => setFormData({...formData, competitionDate: e.target.value})}
                  style={{
                    width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                    color: '#fff', fontSize: '16px'
                  }}
                />
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Current Weaknesses/Areas for Improvement
              </label>
              <textarea
                value={formData.currentWeaknesses}
                onChange={(e) => setFormData({...formData, currentWeaknesses: e.target.value})}
                placeholder="Describe areas where you feel you need improvement (e.g., poor lateral movement, weak core stability, limited flexibility...)"
                rows={3}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Current Strengths
              </label>
              <textarea
                value={formData.strengthAreas}
                onChange={(e) => setFormData({...formData, strengthAreas: e.target.value})}
                placeholder="Describe your athletic strengths (e.g., explosive power, good endurance, strong mental game...)"
                rows={3}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Injury History & Current Limitations
              </label>
              <textarea
                value={formData.injuryHistory}
                onChange={(e) => setFormData({...formData, injuryHistory: e.target.value})}
                placeholder="List any past or current injuries, surgeries, or physical limitations that should be considered..."
                rows={3}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Previous Training Experience
              </label>
              <textarea
                value={formData.previousTraining}
                onChange={(e) => setFormData({...formData, previousTraining: e.target.value})}
                placeholder="Describe your training background, what has worked well, what hasn't..."
                rows={3}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>
          </div>
        );

      case 6:
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Training Style Preference
              </label>
              <select
                value={formData.trainingStyle}
                onChange={(e) => setFormData({...formData, trainingStyle: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="aggressive" style={{ background: '#2d2d2d', color: '#fff' }}>Aggressive/High Volume</option>
                <option value="balanced" style={{ background: '#2d2d2d', color: '#fff' }}>Balanced Approach</option>
                <option value="conservative" style={{ background: '#2d2d2d', color: '#fff' }}>Conservative/Injury Prevention</option>
                <option value="periodized" style={{ background: '#2d2d2d', color: '#fff' }}>Scientific Periodization</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Recovery Preference
              </label>
              <select
                value={formData.recoveryPreference}
                onChange={(e) => setFormData({...formData, recoveryPreference: e.target.value})}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px'
                }}
              >
                <option value="minimal" style={{ background: '#2d2d2d', color: '#fff' }}>Minimal Recovery Days</option>
                <option value="moderate" style={{ background: '#2d2d2d', color: '#fff' }}>Moderate Recovery Focus</option>
                <option value="high" style={{ background: '#2d2d2d', color: '#fff' }}>High Recovery Priority</option>
                <option value="active" style={{ background: '#2d2d2d', color: '#fff' }}>Active Recovery Emphasis</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Sleep Quality (1-10)
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={formData.sleepQuality}
                onChange={(e) => setFormData({...formData, sleepQuality: Number(e.target.value)})}
                style={{
                  width: '100%',
                  appearance: 'none',
                  height: '8px',
                  borderRadius: '4px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  outline: 'none'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#bbb', fontSize: '12px', marginTop: '4px' }}>
                <span>Poor</span>
                <span style={{ color: '#FFD700', fontWeight: 600 }}>{formData.sleepQuality}</span>
                <span>Excellent</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Current Stress Level (1-10)
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={formData.stressLevel}
                onChange={(e) => setFormData({...formData, stressLevel: Number(e.target.value)})}
                style={{
                  width: '100%',
                  appearance: 'none',
                  height: '8px',
                  borderRadius: '4px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  outline: 'none'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#bbb', fontSize: '12px', marginTop: '4px' }}>
                <span>Low</span>
                <span style={{ color: '#FFD700', fontWeight: 600 }}>{formData.stressLevel}</span>
                <span>High</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Energy Level (1-10)
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={formData.energyLevel}
                onChange={(e) => setFormData({...formData, energyLevel: Number(e.target.value)})}
                style={{
                  width: '100%',
                  appearance: 'none',
                  height: '8px',
                  borderRadius: '4px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  outline: 'none'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#bbb', fontSize: '12px', marginTop: '4px' }}>
                <span>Low</span>
                <span style={{ color: '#FFD700', fontWeight: 600 }}>{formData.energyLevel}</span>
                <span>High</span>
              </div>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#bbb', marginBottom: '8px' }}>
                Supplementation & Nutrition Notes
              </label>
              <textarea
                value={formData.nutritionPlan}
                onChange={(e) => setFormData({...formData, nutritionPlan: e.target.value})}
                placeholder="Current supplements, dietary restrictions, nutrition goals..."
                rows={2}
                style={{
                  width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px',
                  color: '#fff', fontSize: '16px', resize: 'vertical'
                }}
              />
            </div>
          </div>
        );

      default:
        return (
          <div style={{ textAlign: 'center', color: '#bbb' }}>
            <p>Invalid step. Please use the navigation to select a valid step.</p>
          </div>
        );
    }
  };

  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 215, 0, 0.2)',
      borderRadius: '20px',
      padding: '24px'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
        <Brain className="w-5 h-5" style={{ color: '#FFD700' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#FFD700', margin: 0 }}>
          Advanced AI Sport-Specific Training - 6 Steps
        </h3>
      </div>
      
      <p style={{ color: '#bbb', marginBottom: '24px', margin: '0 0 24px 0' }}>
        Comprehensive assessment for elite-level, AI-powered training programs customized to your exact specifications.
      </p>

      {/* Progress Steps */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '8px' }}>
        {steps.map((step) => (
          <div
            key={step.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              flex: '1',
              minWidth: '120px',
              cursor: 'pointer'
            }}
            onClick={() => setCurrentStep(step.id)}
          >
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: currentStep >= step.id ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' : 'rgba(255, 255, 255, 0.1)',
              border: currentStep >= step.id ? 'none' : '1px solid rgba(255, 215, 0, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: currentStep >= step.id ? '#000' : '#FFD700',
              marginBottom: '8px'
            }}>
              {step.icon}
            </div>
            <span style={{
              fontSize: '12px',
              color: currentStep >= step.id ? '#FFD700' : '#bbb',
              textAlign: 'center',
              fontWeight: currentStep === step.id ? 600 : 400
            }}>
              {step.title}
            </span>
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div style={{ marginBottom: '32px' }}>
        <h4 style={{ color: '#fff', marginBottom: '16px', fontSize: '18px' }}>
          {steps.find(s => s.id === currentStep)?.title}
        </h4>
        {renderStep()}
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
          disabled={currentStep === 1}
          style={{
            background: currentStep === 1 ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 215, 0, 0.2)',
            color: currentStep === 1 ? '#666' : '#FFD700',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '12px',
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: currentStep === 1 ? 'not-allowed' : 'pointer'
          }}
        >
          Previous
        </button>

        <span style={{ color: '#bbb', fontSize: '14px' }}>
          Step {currentStep} of {steps.length}
        </span>

        {currentStep < steps.length ? (
          <button
            onClick={() => setCurrentStep(Math.min(steps.length, currentStep + 1))}
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleGenerate}
            disabled={loading || !formData.position}
            style={{
              background: loading || !formData.position 
                ? 'rgba(255, 215, 0, 0.3)' 
                : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: loading || !formData.position ? '#666' : '#000',
              border: 'none',
              borderRadius: '12px',
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: loading || !formData.position ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? '🤖 AI Generating...' : '🚀 Generate Advanced Program'}
          </button>
        )}
      </div>

      {/* Results would go here */}
      {program && (
        <div style={{ marginTop: '32px' }}>
          {/* Program results display */}
        </div>
      )}
    </div>
  );
};

export default AdvancedSportSpecificTraining;
