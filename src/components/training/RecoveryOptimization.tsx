import React, { useState } from 'react';
import { Brain, Moon, Zap, Heart, Clock, Activity } from 'lucide-react';

interface RecoveryOptimizationProps {
  onProgramGenerated?: (data: any) => void;
}

const RecoveryOptimization: React.FC<RecoveryOptimizationProps> = ({ onProgramGenerated }) => {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [preferences, setPreferences] = useState({
    focus: 'general-recovery',
    intensity: 'moderate',
    timeAvailable: 30,
    experience: 'beginner'
  });
  const [loading, setLoading] = useState(false);

  const programs = [
    {
      id: 'active-recovery',
      title: '🔄 Active Recovery',
      description: 'Low-intensity movements to promote blood flow and healing',
      duration: 'Daily',
      frequency: '15-30 min/day',
      difficulty: 'Beginner',
      focus: ['Blood Flow', 'Mobility', 'Stress Relief']
    },
    {
      id: 'mobility-flexibility',
      title: '🧘 Mobility & Flexibility',
      description: 'Comprehensive stretching and mobility routines',
      duration: 'Daily',
      frequency: '20-45 min/day',
      difficulty: 'All Levels',
      focus: ['Range of Motion', 'Joint Health', 'Flexibility']
    },
    {
      id: 'sleep-optimization',
      title: '😴 Sleep Optimization',
      description: 'Evening routines and practices for better sleep quality',
      duration: 'Nightly',
      frequency: '30-60 min/evening',
      difficulty: 'Beginner',
      focus: ['Sleep Quality', 'Relaxation', 'Recovery']
    },
    {
      id: 'stress-management',
      title: '🧠 Stress Management',
      description: 'Mental wellness and stress reduction techniques',
      duration: 'Daily',
      frequency: '10-30 min/day',
      difficulty: 'All Levels',
      focus: ['Mental Health', 'Stress Relief', 'Mindfulness']
    }
  ];

  const handleGenerateProgram = async () => {
    if (!selectedProgram) return;
    
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Generate the program using the real AI endpoint
      const response = await fetch('http://localhost:3001/api/ai/generate-workout-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          goal: 'Recovery',
          training_style: selectedProgram === 'active-recovery' ? 'Active Recovery' :
                         selectedProgram === 'mobility-flexibility' ? 'Flexibility' :
                         selectedProgram === 'sleep-optimization' ? 'Recovery' : 'Wellness',
          muscle_groups: ['Recovery Systems', 'Flexibility'],
          equipment: ['body weight', 'minimal equipment'],
          days_per_week: 7,
          session_duration: preferences.timeAvailable,
          experience_level: preferences.experience,
          preferences: `${selectedProgram} with ${preferences.focus} emphasis and ${preferences.intensity} intensity`
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🧘 Recovery program generated:', data);
        
                // Create comprehensive workout plan name and description
        const programTypeNames: Record<string, string> = {
          'active-recovery': 'Active Recovery & Regeneration',
          'mobility': 'Mobility & Flexibility Enhancement',
          'sleep-optimization': 'Sleep Optimization Protocol',
          'stress-management': 'Stress Management & Wellness'
        };

        const programName = `${programTypeNames[selectedProgram] || 'Recovery'} Program - Daily Protocol`;
        const programDescription = `AI-generated ${programTypeNames[selectedProgram] || 'recovery'} program focusing on ${preferences.focus}. Designed with ${preferences.timeAvailable}-minute daily sessions to optimize recovery, enhance performance, and promote overall wellness. This comprehensive approach addresses both physical and mental aspects of fitness recovery.`;

        // Save to workout plans automatically
        const saveResponse = await fetch('http://localhost:3001/api/workout-plans', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: programName,
            description: programDescription,
            duration: Number(preferences.timeAvailable),
            difficulty: 'beginner',
            days: data.days,
            is_ai_generated: true,
            program_type: 'recovery',
            scheduledDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
          })
        });

        if (saveResponse.ok) {
          alert('✅ Recovery program generated and saved to My Plans!');
          onProgramGenerated?.(data);
        } else {
          console.error('Failed to save program');
          alert('⚠️ Program generated but failed to save. Please try again.');
        }
      } else {
        const errorText = await response.text();
        console.error('Failed to generate program:', response.status, errorText);
        alert('❌ Failed to generate program. Please try again.');
      }
    } catch (error) {
      console.error('Error generating recovery program:', error);
      alert('❌ Error generating program. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 215, 0, 0.2)',
      borderRadius: '20px',
      padding: '32px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <Brain className="w-6 h-6" style={{ color: '#FFD700' }} />
        <h2 style={{
          fontSize: '24px',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0
        }}>
          Recovery & Optimization
        </h2>
      </div>

      <p style={{ color: '#bbb', marginBottom: '32px', fontSize: '16px' }}>
        Optimize your recovery with evidence-based protocols for better performance and well-being.
      </p>

      {/* Program Selection */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
        gap: '20px',
        marginBottom: '32px'
      }}>
        {programs.map((program) => (
          <div
            key={program.id}
            onClick={() => setSelectedProgram(program.id)}
            style={{
              background: selectedProgram === program.id 
                ? 'linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 165, 0, 0.1) 100%)'
                : 'rgba(255, 255, 255, 0.05)',
              border: selectedProgram === program.id 
                ? '2px solid #FFD700'
                : '1px solid rgba(255, 215, 0, 0.1)',
              borderRadius: '16px',
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <h3 style={{ 
              color: '#FFD700', 
              margin: '0 0 12px 0', 
              fontSize: '18px',
              fontWeight: 600
            }}>
              {program.title}
            </h3>
            <p style={{ color: '#fff', margin: '0 0 16px 0', fontSize: '14px' }}>
              {program.description}
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
              <div>
                <span style={{ color: '#bbb', fontSize: '12px' }}>Duration:</span>
                <p style={{ color: '#fff', margin: 0, fontSize: '13px', fontWeight: 500 }}>{program.duration}</p>
              </div>
              <div>
                <span style={{ color: '#bbb', fontSize: '12px' }}>Frequency:</span>
                <p style={{ color: '#fff', margin: 0, fontSize: '13px', fontWeight: 500 }}>{program.frequency}</p>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <span style={{ color: '#bbb', fontSize: '12px' }}>Difficulty:</span>
              <span style={{
                background: program.difficulty === 'Advanced' ? 'rgba(255, 0, 0, 0.2)' :
                           program.difficulty === 'Intermediate' ? 'rgba(255, 165, 0, 0.2)' :
                           'rgba(0, 255, 0, 0.2)',
                color: program.difficulty === 'Advanced' ? '#ff6b6b' :
                      program.difficulty === 'Intermediate' ? '#ffa500' :
                      '#51cf66',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                marginLeft: '8px'
              }}>
                {program.difficulty}
              </span>
            </div>

            <div>
              <span style={{ color: '#bbb', fontSize: '12px', display: 'block', marginBottom: '8px' }}>Focus Areas:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {program.focus.map((focus, index) => (
                  <span key={index} style={{
                    background: 'rgba(255, 215, 0, 0.1)',
                    color: '#FFD700',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '11px'
                  }}>
                    {focus}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preferences */}
      {selectedProgram && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 215, 0, 0.1)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '24px'
        }}>
          <h3 style={{ color: '#FFD700', margin: '0 0 20px 0', fontSize: '18px' }}>
            Customize Your Recovery Program
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Recovery Focus
              </label>
              <select
                value={preferences.focus}
                onChange={(e) => setPreferences({...preferences, focus: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="general-recovery">General Recovery</option>
                <option value="injury-prevention">Injury Prevention</option>
                <option value="performance-recovery">Performance Recovery</option>
                <option value="stress-relief">Stress Relief</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Intensity Level
              </label>
              <select
                value={preferences.intensity}
                onChange={(e) => setPreferences({...preferences, intensity: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="gentle">Gentle</option>
                <option value="moderate">Moderate</option>
                <option value="intensive">Intensive</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Time Available
              </label>
              <select
                value={preferences.timeAvailable}
                onChange={(e) => setPreferences({...preferences, timeAvailable: parseInt(e.target.value)})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value={10}>10 Minutes</option>
                <option value={20}>20 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Experience Level
              </label>
              <select
                value={preferences.experience}
                onChange={(e) => setPreferences({...preferences, experience: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Recovery Tips */}
      {selectedProgram && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 215, 0, 0.05)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px'
        }}>
          <h4 style={{ color: '#FFD700', margin: '0 0 16px 0', fontSize: '16px' }}>
            💡 Recovery Optimization Tips
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Moon className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>7-9 Hours Quality Sleep</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Heart className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Heart Rate Variability</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Active Recovery Days</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Consistent Schedule</span>
            </div>
          </div>
        </div>
      )}

      {/* Generate Button */}
      {selectedProgram && (
        <div style={{ textAlign: 'center' }}>
          <button
            onClick={handleGenerateProgram}
            disabled={loading}
            style={{
              background: loading 
                ? 'rgba(255, 215, 0, 0.1)' 
                : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: loading ? '#666' : '#000',
              border: 'none',
              borderRadius: '12px',
              padding: '16px 32px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading ? '🤖 Generating...' : '🧘 Generate Recovery Program'}
          </button>
        </div>
      )}
    </div>
  );
};

export default RecoveryOptimization;
