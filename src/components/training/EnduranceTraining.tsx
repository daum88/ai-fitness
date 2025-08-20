import React, { useState } from 'react';
import { Activity, Heart, Target, Clock, Zap, TrendingUp } from 'lucide-react';

interface EnduranceTrainingProps {
  onProgramGenerated?: (data: any) => void;
}

const EnduranceTraining: React.FC<EnduranceTrainingProps> = ({ onProgramGenerated }) => {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [preferences, setPreferences] = useState({
    goal: 'cardiovascular',
    experience: 'intermediate',
    daysPerWeek: 4,
    sessionLength: 45,
    intensity: 'moderate'
  });
  const [loading, setLoading] = useState(false);

  const programs = [
    {
      id: 'cardio-base',
      title: '❤️ Cardiovascular Base',
      description: 'Build aerobic capacity and cardiovascular health',
      duration: '8-12 weeks',
      frequency: '4-5 days/week',
      difficulty: 'Beginner-Intermediate',
      focus: ['Aerobic Capacity', 'Heart Health', 'Fat Burning']
    },
    {
      id: 'hiit-training',
      title: '⚡ HIIT Programs',
      description: 'High-intensity interval training for maximum efficiency',
      duration: '6-8 weeks',
      frequency: '3-4 days/week',
      difficulty: 'Intermediate-Advanced',
      focus: ['Time Efficiency', 'Metabolic Boost', 'Anaerobic Power']
    },
    {
      id: 'marathon-prep',
      title: '🏃 Marathon Preparation',
      description: 'Long-distance running preparation and endurance',
      duration: '16-20 weeks',
      frequency: '5-6 days/week',
      difficulty: 'Advanced',
      focus: ['Long Distance', 'Pacing Strategy', 'Mental Toughness']
    },
    {
      id: 'circuit-endurance',
      title: '🔄 Circuit Endurance',
      description: 'Combine strength and cardio in challenging circuits',
      duration: '6-10 weeks',
      frequency: '4-5 days/week',
      difficulty: 'Intermediate',
      focus: ['Functional Fitness', 'Work Capacity', 'Total Body']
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
          goal: preferences.goal === 'cardiovascular' ? 'Endurance' : 
                preferences.goal === 'fat-loss' ? 'Weight Loss' :
                preferences.goal === 'stamina' ? 'Endurance' : 'General Fitness',
          training_style: selectedProgram === 'cardio-base' ? 'Cardio' :
                         selectedProgram === 'hiit-training' ? 'HIIT' :
                         selectedProgram === 'marathon-prep' ? 'Endurance' : 'Functional Training',
          muscle_groups: ['Cardiovascular System', 'Full Body'],
          equipment: ['cardio equipment', 'body weight'],
          days_per_week: preferences.daysPerWeek,
          session_duration: preferences.sessionLength,
          experience_level: preferences.experience,
          preferences: `${selectedProgram} with ${preferences.intensity} intensity focus`
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('💨 Endurance program generated:', data);
        
        // Create comprehensive workout plan name and description
        const programTypeNames: Record<string, string> = {
          'cardio-base': 'Cardio Base Building',
          'hiit': 'High-Intensity Interval Training (HIIT)',
          'marathon-prep': 'Marathon Preparation',
          'circuit-endurance': 'Circuit Endurance Training'
        };

        const programName = `${programTypeNames[selectedProgram] || 'Endurance'} Program - ${preferences.daysPerWeek} Days/Week`;
        const programDescription = `AI-generated ${programTypeNames[selectedProgram] || 'endurance'} training program focusing on ${preferences.goal}. Designed for ${preferences.experience} level with ${preferences.sessionLength}-minute sessions. This ${preferences.daysPerWeek}-day program will improve your cardiovascular fitness, endurance capacity, and athletic performance.`;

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
            duration: Number(preferences.sessionLength),
            difficulty: preferences.experience,
            days: data.days,
            is_ai_generated: true,
            program_type: 'endurance',
            scheduledDays: data.monthlySchedule?.slice(0, preferences.daysPerWeek).map((_: any, i: number) => 
              ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]
            ) || ['Monday', 'Wednesday', 'Friday']
          })
        });

        if (saveResponse.ok) {
          alert('✅ Endurance program generated and saved to My Plans!');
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
      console.error('Error generating endurance program:', error);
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
        <Activity className="w-6 h-6" style={{ color: '#FFD700' }} />
        <h2 style={{
          fontSize: '24px',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0
        }}>
          Endurance Training Programs
        </h2>
      </div>

      <p style={{ color: '#bbb', marginBottom: '32px', fontSize: '16px' }}>
        Boost your cardiovascular fitness, stamina, and endurance with targeted training programs.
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
                background: program.difficulty.includes('Advanced') ? 'rgba(255, 0, 0, 0.2)' :
                           program.difficulty.includes('Intermediate') ? 'rgba(255, 165, 0, 0.2)' :
                           'rgba(0, 255, 0, 0.2)',
                color: program.difficulty.includes('Advanced') ? '#ff6b6b' :
                      program.difficulty.includes('Intermediate') ? '#ffa500' :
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
            Customize Your Endurance Program
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Primary Goal
              </label>
              <select
                value={preferences.goal}
                onChange={(e) => setPreferences({...preferences, goal: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="cardiovascular">Cardiovascular Health</option>
                <option value="fat-loss">Fat Loss</option>
                <option value="stamina">Stamina & Endurance</option>
                <option value="performance">Athletic Performance</option>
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

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Training Intensity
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
                <option value="low">Low Intensity</option>
                <option value="moderate">Moderate Intensity</option>
                <option value="high">High Intensity</option>
                <option value="mixed">Mixed Intensity</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Days Per Week
              </label>
              <select
                value={preferences.daysPerWeek}
                onChange={(e) => setPreferences({...preferences, daysPerWeek: parseInt(e.target.value)})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value={3}>3 Days</option>
                <option value={4}>4 Days</option>
                <option value={5}>5 Days</option>
                <option value={6}>6 Days</option>
              </select>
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
            {loading ? '🤖 Generating...' : '💨 Generate Endurance Program'}
          </button>
        </div>
      )}
    </div>
  );
};

export default EnduranceTraining;
