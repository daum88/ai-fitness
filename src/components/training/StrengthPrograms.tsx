import React, { useState } from 'react';
import { Dumbbell, Target, TrendingUp, Users, Calendar, Zap } from 'lucide-react';

interface StrengthProgramsProps {
  onProgramGenerated?: (data: any) => void;
}

const StrengthPrograms: React.FC<StrengthProgramsProps> = ({ onProgramGenerated }) => {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [preferences, setPreferences] = useState({
    goal: 'muscle-gain',
    experience: 'intermediate',
    daysPerWeek: 4,
    sessionLength: 60,
    equipment: 'full-gym'
  });
  const [loading, setLoading] = useState(false);

  const programs = [
    {
      id: 'powerlifting',
      title: '💪 Powerlifting Focus',
      description: 'Build maximum strength in squat, bench press, and deadlift',
      duration: '12 weeks',
      frequency: '4-5 days/week',
      difficulty: 'Advanced',
      focus: ['Raw Strength', 'Competition Prep', 'Technical Mastery']
    },
    {
      id: 'hypertrophy',
      title: '🏗️ Muscle Building',
      description: 'Optimize muscle growth with high-volume training',
      duration: '8-16 weeks',
      frequency: '4-6 days/week',
      difficulty: 'Intermediate',
      focus: ['Muscle Size', 'Volume Training', 'Progressive Overload']
    },
    {
      id: 'strength-endurance',
      title: '⚡ Strength Endurance',
      description: 'Build strength that lasts with functional movements',
      duration: '6-12 weeks',
      frequency: '3-4 days/week',
      difficulty: 'Beginner-Intermediate',
      focus: ['Muscular Endurance', 'Functional Strength', 'Work Capacity']
    },
    {
      id: 'olympic-lifting',
      title: '🏋️ Olympic Lifting',
      description: 'Master the snatch and clean & jerk',
      duration: '16+ weeks',
      frequency: '4-6 days/week',
      difficulty: 'Advanced',
      focus: ['Explosive Power', 'Technical Skill', 'Athletic Performance']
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
          goal: preferences.goal === 'muscle-gain' ? 'Muscle Gain' : 
                preferences.goal === 'strength' ? 'Strength Training' :
                preferences.goal === 'power' ? 'Power Development' : 'Strength Endurance',
          training_style: selectedProgram,
          muscle_groups: ['Full Body'],
          equipment: [preferences.equipment === 'full-gym' ? 'dumbbell' : 
                     preferences.equipment === 'home-gym' ? 'kettlebell' :
                     preferences.equipment === 'minimal' ? 'resistance band' : 'body weight'],
          days_per_week: preferences.daysPerWeek,
          session_duration: preferences.sessionLength,
          experience_level: preferences.experience,
          preferences: `${selectedProgram} focus with ${preferences.goal} emphasis`
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('💪 Strength program generated:', data);
        
        // Create comprehensive workout plan name and description
        const programTypeNames: Record<string, string> = {
          'powerlifting': 'Powerlifting',
          'hypertrophy': 'Hypertrophy & Muscle Building',
          'strength-endurance': 'Strength Endurance',
          'olympic-lifting': 'Olympic Weightlifting'
        };

        const programName = `${programTypeNames[selectedProgram] || 'Strength'} Program - ${preferences.daysPerWeek} Days/Week`;
        const programDescription = `AI-generated ${programTypeNames[selectedProgram] || 'strength'} training program focusing on ${preferences.goal}. Designed for ${preferences.experience} level with ${preferences.sessionLength}-minute sessions using ${preferences.equipment} equipment. This ${preferences.daysPerWeek}-day program will help you build strength, improve performance, and achieve your fitness goals.`;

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
            program_type: 'strength',
            scheduledDays: data.monthlySchedule?.slice(0, preferences.daysPerWeek).map((_: any, i: number) => 
              ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]
            ) || ['Monday', 'Wednesday', 'Friday']
          })
        });

        if (saveResponse.ok) {
          alert('✅ Strength program generated and saved to My Plans!');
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
      console.error('Error generating strength program:', error);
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
        <Dumbbell className="w-6 h-6" style={{ color: '#FFD700' }} />
        <h2 style={{
          fontSize: '24px',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0
        }}>
          Strength Training Programs
        </h2>
      </div>

      <p style={{ color: '#bbb', marginBottom: '32px', fontSize: '16px' }}>
        Choose from scientifically-designed strength programs tailored to your goals and experience level.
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
            Customize Your Program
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
                <option value="muscle-gain">Muscle Gain</option>
                <option value="strength">Maximum Strength</option>
                <option value="power">Power Development</option>
                <option value="endurance">Strength Endurance</option>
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

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Equipment Access
              </label>
              <select
                value={preferences.equipment}
                onChange={(e) => setPreferences({...preferences, equipment: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="full-gym">Full Gym</option>
                <option value="home-gym">Home Gym</option>
                <option value="minimal">Minimal Equipment</option>
                <option value="bodyweight">Bodyweight Only</option>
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
            {loading ? '🤖 Generating...' : '🚀 Generate Strength Program'}
          </button>
        </div>
      )}
    </div>
  );
};

export default StrengthPrograms;
