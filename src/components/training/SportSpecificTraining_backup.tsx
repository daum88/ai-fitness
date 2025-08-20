import React, { useState } from 'react';
import { Calendar, Clock, Target, Zap, TrendingUp, Info } from 'lucide-react';

interface SportSpecificTrainingProps {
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

const SportSpecificTraining: React.FC<SportSpecificTrainingProps> = ({ onProgramGenerated }) => {
  const [formData, setFormData] = useState({
    sport: 'football',
    position: 'quarterback',
    experience: 'intermediate',
    season: 'off-season',
    trainingDays: 4,
    currentWeaknesses: '',
    goals: '',
    timePerSession: 60,
    injuryHistory: '',
    dominantSide: 'right',
    competitionLevel: 'recreational',
    primarySkills: '',
    strengthAreas: '',
    availableEquipment: 'full-gym'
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
      console.error('Error generating sport-specific program:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFocusColor = (focus: string) => {
    const focusLower = focus.toLowerCase();
    if (focusLower.includes('strength')) return 'bg-red-50 text-red-700 border-red-200';
    if (focusLower.includes('speed') || focusLower.includes('power')) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    if (focusLower.includes('endurance') || focusLower.includes('conditioning')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (focusLower.includes('agility') || focusLower.includes('movement')) return 'bg-green-50 text-green-700 border-green-200';
    if (focusLower.includes('recovery') || focusLower.includes('mobility')) return 'bg-purple-50 text-purple-700 border-purple-200';
    return 'bg-gray-50 text-gray-700 border-gray-200';
  };

  const getFocusColorDark = (focus: string) => {
    const focusLower = focus.toLowerCase();
    if (focusLower.includes('strength')) return {
      bg: 'rgba(239, 68, 68, 0.2)',
      text: '#fca5a5',
      border: 'rgba(239, 68, 68, 0.3)'
    };
    if (focusLower.includes('speed') || focusLower.includes('power')) return {
      bg: 'rgba(245, 158, 11, 0.2)',
      text: '#fbbf24',
      border: 'rgba(245, 158, 11, 0.3)'
    };
    if (focusLower.includes('endurance') || focusLower.includes('conditioning')) return {
      bg: 'rgba(59, 130, 246, 0.2)',
      text: '#93c5fd',
      border: 'rgba(59, 130, 246, 0.3)'
    };
    if (focusLower.includes('agility') || focusLower.includes('movement')) return {
      bg: 'rgba(34, 197, 94, 0.2)',
      text: '#86efac',
      border: 'rgba(34, 197, 94, 0.3)'
    };
    if (focusLower.includes('recovery') || focusLower.includes('mobility')) return {
      bg: 'rgba(147, 51, 234, 0.2)',
      text: '#c4b5fd',
      border: 'rgba(147, 51, 234, 0.3)'
    };
    return {
      bg: 'rgba(255, 255, 255, 0.1)',
      text: '#bbb',
      border: 'rgba(255, 255, 255, 0.2)'
    };
  };

  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 215, 0, 0.2)',
      borderRadius: '20px',
      padding: '24px'
    }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '8px', 
        marginBottom: '24px' 
      }}>
        <Target className="w-5 h-5" style={{ color: '#FFD700' }} />
        <h3 style={{ 
          fontSize: '20px', 
          fontWeight: 600, 
          color: '#FFD700', 
          margin: 0 
        }}>Sport-Specific Training</h3>
      </div>
      <p style={{ color: '#bbb', marginBottom: '24px', margin: '0 0 24px 0' }}>
        AI-powered training programs customized for your sport, position, and performance goals. 
        Get detailed workout plans with sport-specific exercises, movement patterns, and periodization.
      </p>

      {/* Input Form */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '16px', 
        marginBottom: '24px' 
      }}>
        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Sport
          </label>
          <select
            value={formData.sport}
            onChange={(e) => setFormData({...formData, sport: e.target.value, position: ''})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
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
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Position/Role
          </label>
          <select
            value={formData.position}
            onChange={(e) => setFormData({...formData, position: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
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
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Experience Level
          </label>
          <select
            value={formData.experience}
            onChange={(e) => setFormData({...formData, experience: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          >
            <option value="beginner" style={{ background: '#2d2d2d', color: '#fff' }}>Beginner</option>
            <option value="intermediate" style={{ background: '#2d2d2d', color: '#fff' }}>Intermediate</option>
            <option value="advanced" style={{ background: '#2d2d2d', color: '#fff' }}>Advanced</option>
            <option value="elite" style={{ background: '#2d2d2d', color: '#fff' }}>Elite</option>
          </select>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Season Phase
          </label>
          <select
            value={formData.season}
            onChange={(e) => setFormData({...formData, season: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          >
            <option value="off-season" style={{ background: '#2d2d2d', color: '#fff' }}>Off-Season</option>
            <option value="pre-season" style={{ background: '#2d2d2d', color: '#fff' }}>Pre-Season</option>
            <option value="in-season" style={{ background: '#2d2d2d', color: '#fff' }}>In-Season</option>
            <option value="post-season" style={{ background: '#2d2d2d', color: '#fff' }}>Post-Season</option>
          </select>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Training Days per Week
          </label>
          <input
            type="number"
            min="2"
            max="6"
            value={formData.trainingDays}
            onChange={(e) => setFormData({...formData, trainingDays: Number(e.target.value)})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          />
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Session Duration (minutes)
          </label>
          <select
            value={formData.timePerSession}
            onChange={(e) => setFormData({...formData, timePerSession: Number(e.target.value)})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          >
            <option value={30} style={{ background: '#2d2d2d', color: '#fff' }}>30 minutes</option>
            <option value={45} style={{ background: '#2d2d2d', color: '#fff' }}>45 minutes</option>
            <option value={60} style={{ background: '#2d2d2d', color: '#fff' }}>60 minutes</option>
            <option value={75} style={{ background: '#2d2d2d', color: '#fff' }}>75 minutes</option>
            <option value={90} style={{ background: '#2d2d2d', color: '#fff' }}>90 minutes</option>
          </select>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Competition Level
          </label>
          <select
            value={formData.competitionLevel}
            onChange={(e) => setFormData({...formData, competitionLevel: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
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
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Dominant Side
          </label>
          <select
            value={formData.dominantSide}
            onChange={(e) => setFormData({...formData, dominantSide: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          >
            <option value="right" style={{ background: '#2d2d2d', color: '#fff' }}>Right</option>
            <option value="left" style={{ background: '#2d2d2d', color: '#fff' }}>Left</option>
            <option value="ambidextrous" style={{ background: '#2d2d2d', color: '#fff' }}>Ambidextrous</option>
          </select>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Available Equipment
          </label>
          <select
            value={formData.availableEquipment}
            onChange={(e) => setFormData({...formData, availableEquipment: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          >
            <option value="full-gym" style={{ background: '#2d2d2d', color: '#fff' }}>Full Gym Access</option>
            <option value="home-gym" style={{ background: '#2d2d2d', color: '#fff' }}>Home Gym (Basic)</option>
            <option value="bodyweight" style={{ background: '#2d2d2d', color: '#fff' }}>Bodyweight Only</option>
            <option value="minimal" style={{ background: '#2d2d2d', color: '#fff' }}>Minimal Equipment</option>
          </select>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Primary Skills to Develop
          </label>
          <input
            type="text"
            value={formData.primarySkills}
            onChange={(e) => setFormData({...formData, primarySkills: e.target.value})}
            placeholder="e.g., passing accuracy, shooting power, agility"
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          />
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Current Weaknesses
          </label>
          <input
            type="text"
            value={formData.currentWeaknesses}
            onChange={(e) => setFormData({...formData, currentWeaknesses: e.target.value})}
            placeholder="e.g., lateral movement, upper body strength, endurance"
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          />
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Current Strengths
          </label>
          <input
            type="text"
            value={formData.strengthAreas}
            onChange={(e) => setFormData({...formData, strengthAreas: e.target.value})}
            placeholder="e.g., explosive power, core stability, speed"
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          />
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Injury History (if any)
          </label>
          <input
            type="text"
            value={formData.injuryHistory}
            onChange={(e) => setFormData({...formData, injuryHistory: e.target.value})}
            placeholder="e.g., previous knee injury, shoulder issues"
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px'
            }}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: 500, 
            color: '#bbb', 
            marginBottom: '8px' 
          }}>
            Specific Performance Goals
          </label>
          <textarea
            value={formData.goals}
            onChange={(e) => setFormData({...formData, goals: e.target.value})}
            placeholder="e.g., improve 40-yard dash time, increase vertical jump, build rotational power for hitting, improve first step quickness"
            rows={3}
            style={{
              width: '100%',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '16px',
              resize: 'vertical'
            }}
          />
        </div>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading || !formData.position}
        style={{
          width: '100%',
          background: loading || !formData.position 
            ? 'rgba(255, 215, 0, 0.3)' 
            : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          color: loading || !formData.position ? '#666' : '#000',
          border: 'none',
          borderRadius: '16px',
          padding: '16px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: loading || !formData.position ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s ease'
        }}
      >
        {loading ? 'AI Generating Your Custom Program...' : '🤖 Generate AI Sport-Specific Program'}
      </button>

      {/* Results */}
      {program && (
        <div style={{ marginTop: '24px' }}>
          {/* Program Header */}
          <div style={{
            background: 'rgba(255, 215, 0, 0.1)',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <h4 style={{ 
              fontSize: '18px', 
              fontWeight: 600, 
              color: '#FFD700', 
              marginBottom: '8px',
              margin: '0 0 8px 0',
              textTransform: 'capitalize'
            }}>
              {program.sport} - {formData.position} Program
            </h4>
            <p style={{ color: '#bbb', margin: '0 0 4px 0' }}>
              <strong>Current Phase:</strong> {program.periodization.current_phase}
            </p>
            <p style={{ color: '#bbb', margin: '0' }}>
              <strong>Phase Duration:</strong> {program.periodization.phase_duration}
            </p>
          </div>

          {/* Movement Patterns */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              marginBottom: '12px' 
            }}>
              <Zap className="w-4 h-4" style={{ color: '#FFD700' }} />
              <h5 style={{ 
                fontSize: '16px', 
                fontWeight: 600, 
                color: '#fff', 
                margin: '0' 
              }}>Key Movement Patterns</h5>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {program.movement_patterns.map((pattern, index) => (
                <span
                  key={index}
                  style={{
                    padding: '6px 12px',
                    background: 'rgba(255, 215, 0, 0.2)',
                    color: '#FFD700',
                    borderRadius: '20px',
                    fontSize: '14px',
                    border: '1px solid rgba(255, 215, 0, 0.3)'
                  }}
                >
                  {pattern}
                </span>
              ))}
            </div>
          </div>

          {/* Weekly Schedule */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              marginBottom: '16px' 
            }}>
              <Calendar className="w-4 h-4" style={{ color: '#FFD700' }} />
              <h5 style={{ 
                fontSize: '16px', 
                fontWeight: 600, 
                color: '#fff', 
                margin: '0' 
              }}>Weekly Training Schedule</h5>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {program.weekly_schedule.map((day, index) => (
                <div key={index} style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '16px'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between', 
                    marginBottom: '12px' 
                  }}>
                    <h6 style={{ 
                      fontSize: '16px', 
                      fontWeight: 500, 
                      color: '#fff', 
                      margin: '0' 
                    }}>{day.day}</h6>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        padding: '4px 12px',
                        background: getFocusColorDark(day.focus).bg,
                        color: getFocusColorDark(day.focus).text,
                        borderRadius: '20px',
                        fontSize: '12px',
                        border: `1px solid ${getFocusColorDark(day.focus).border}`
                      }}>
                        {day.focus}
                      </span>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '4px', 
                        fontSize: '14px', 
                        color: '#bbb' 
                      }}>
                        <Clock className="w-3 h-3" />
                        {day.duration}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {day.exercises.map((exercise, exerciseIndex) => (
                      <div key={exerciseIndex} style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '12px',
                        padding: '12px'
                      }}>
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'flex-start' 
                        }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ 
                              fontSize: '16px', 
                              fontWeight: 500, 
                              color: '#fff' 
                            }}>{exercise.name}</div>
                            {exercise.notes && (
                              <p style={{ 
                                fontSize: '14px', 
                                color: '#bbb', 
                                marginTop: '4px',
                                margin: '4px 0 0 0' 
                              }}>{exercise.notes}</p>
                            )}
                          </div>
                          <div style={{ 
                            textAlign: 'right', 
                            fontSize: '14px', 
                            color: '#ddd', 
                            marginLeft: '16px' 
                          }}>
                            <div>{exercise.sets} sets × {exercise.reps}</div>
                            <div style={{ 
                              fontSize: '12px', 
                              color: '#999' 
                            }}>{exercise.rest} rest</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Periodization */}
          <div style={{
            background: 'rgba(0, 207, 255, 0.1)',
            border: '1px solid rgba(0, 207, 255, 0.3)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '16px'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              marginBottom: '12px' 
            }}>
              <TrendingUp className="w-4 h-4" style={{ color: '#00cfff' }} />
              <h5 style={{ 
                fontSize: '16px', 
                fontWeight: 600, 
                color: '#00cfff', 
                margin: '0' 
              }}>Periodization Plan</h5>
            </div>
            <div style={{ color: '#bbb' }}>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>Next Phase:</strong> {program.periodization.next_phase}
              </p>
              <div>
                <strong>Progression Markers:</strong>
                <ul style={{ 
                  listStyle: 'disc', 
                  paddingLeft: '20px', 
                  marginTop: '4px', 
                  margin: '4px 0 0 20px' 
                }}>
                  {program.periodization.progression_markers.map((marker, index) => (
                    <li key={index}>{marker}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '16px',
            padding: '20px'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              marginBottom: '12px' 
            }}>
              <Info className="w-4 h-4" style={{ color: '#bbb' }} />
              <h5 style={{ 
                fontSize: '16px', 
                fontWeight: 600, 
                color: '#fff', 
                margin: '0' 
              }}>Track These Metrics</h5>
            </div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '8px' 
            }}>
              {program.performance_metrics.map((metric, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px' 
                }}>
                  <div style={{ 
                    width: '8px', 
                    height: '8px', 
                    background: '#FFD700', 
                    borderRadius: '50%' 
                  }}></div>
                  <span style={{ 
                    color: '#ddd', 
                    fontSize: '14px' 
                  }}>{metric}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SportSpecificTraining;
