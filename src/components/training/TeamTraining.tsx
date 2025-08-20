import React, { useState } from 'react';
import { Users, Target, Calendar, Zap, Trophy, Activity } from 'lucide-react';

interface TeamTrainingProps {
  onProgramGenerated?: (data: any) => void;
}

const TeamTraining: React.FC<TeamTrainingProps> = ({ onProgramGenerated }) => {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [teamPreferences, setTeamPreferences] = useState({
    sport: 'general',
    teamSize: 'medium',
    experience: 'mixed',
    duration: 60,
    focus: 'team-building'
  });
  const [loading, setLoading] = useState(false);

  const programs = [
    {
      id: 'team-building',
      title: '🤝 Team Building Workouts',
      description: 'Build camaraderie and teamwork through shared challenges',
      duration: '4-8 weeks',
      teamSize: '8-20 people',
      difficulty: 'All Levels',
      focus: ['Communication', 'Trust Building', 'Group Motivation']
    },
    {
      id: 'competition-prep',
      title: '🏆 Competition Preparation',
      description: 'Prepare your team for peak performance in competition',
      duration: '12-16 weeks',
      teamSize: '5-15 people',
      difficulty: 'Intermediate-Advanced',
      focus: ['Performance Peak', 'Strategy', 'Mental Toughness']
    },
    {
      id: 'circuit-challenges',
      title: '🔄 Team Circuit Challenges',
      description: 'High-energy circuit training designed for groups',
      duration: '6-10 weeks',
      teamSize: '6-25 people',
      difficulty: 'All Levels',
      focus: ['Fitness Variety', 'Friendly Competition', 'Motivation']
    },
    {
      id: 'sport-specific-team',
      title: '⚽ Sport-Specific Team Training',
      description: 'Tailored training for specific sports teams',
      duration: 'Season-long',
      teamSize: '10-30 people',
      difficulty: 'Sport-Dependent',
      focus: ['Sport Skills', 'Team Tactics', 'Conditioning']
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
          goal: 'General Fitness',
          training_style: selectedProgram === 'team-building' ? 'Functional Training' :
                         selectedProgram === 'competition-prep' ? 'Strength Training' :
                         selectedProgram === 'circuit-challenges' ? 'Circuit Training' : 'Sport-Specific Training',
          muscle_groups: ['Full Body'],
          equipment: ['body weight', 'team equipment'],
          days_per_week: 3,
          session_duration: teamPreferences.duration,
          experience_level: teamPreferences.experience === 'mixed' ? 'intermediate' : teamPreferences.experience,
          preferences: `Team training for ${teamPreferences.teamSize} team, ${teamPreferences.sport} focus`
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('👥 Team program generated:', data);
        
                // Create comprehensive workout plan name and description
        const programTypeNames: Record<string, string> = {
          'team-building': 'Team Building & Collaboration',
          'competition-prep': 'Competition Preparation',
          'circuit-challenges': 'Team Circuit Challenges',
          'sport-specific-team': 'Sport-Specific Team Training'
        };

        const teamSizeText = teamPreferences.teamSize === 'small' ? 'Small Team (2-5)' : 
                            teamPreferences.teamSize === 'medium' ? 'Medium Team (6-12)' : 'Large Team (13+)';
        
        const programName = `${programTypeNames[selectedProgram] || 'Team Training'} - ${teamSizeText}`;
        const programDescription = `AI-generated ${programTypeNames[selectedProgram] || 'team training'} program designed for ${teamSizeText.toLowerCase()} focusing on ${teamPreferences.focus}. ${teamPreferences.duration}-minute sessions that promote teamwork, competition, and collective fitness goals. Perfect for building group cohesion while achieving individual fitness milestones.`;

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
            duration: Number(teamPreferences.duration),
            difficulty: 'intermediate',
            days: data.days,
            is_ai_generated: true,
            program_type: 'team',
            scheduledDays: ['Monday', 'Wednesday', 'Friday']
          })
        });

        if (saveResponse.ok) {
          alert('✅ Team training program generated and saved to My Plans!');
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
      console.error('Error generating team program:', error);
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
        <Users className="w-6 h-6" style={{ color: '#FFD700' }} />
        <h2 style={{
          fontSize: '24px',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0
        }}>
          Team Training Programs
        </h2>
      </div>

      <p style={{ color: '#bbb', marginBottom: '32px', fontSize: '16px' }}>
        Unite your team with collaborative training programs designed to build strength, skills, and team spirit.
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
                <span style={{ color: '#bbb', fontSize: '12px' }}>Team Size:</span>
                <p style={{ color: '#fff', margin: 0, fontSize: '13px', fontWeight: 500 }}>{program.teamSize}</p>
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

      {/* Team Preferences */}
      {selectedProgram && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 215, 0, 0.1)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '24px'
        }}>
          <h3 style={{ color: '#FFD700', margin: '0 0 20px 0', fontSize: '18px' }}>
            Team Configuration
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Sport/Activity
              </label>
              <select
                value={teamPreferences.sport}
                onChange={(e) => setTeamPreferences({...teamPreferences, sport: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="general">General Fitness</option>
                <option value="football">Football</option>
                <option value="basketball">Basketball</option>
                <option value="soccer">Soccer</option>
                <option value="volleyball">Volleyball</option>
                <option value="hockey">Hockey</option>
                <option value="corporate">Corporate Team</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Team Size
              </label>
              <select
                value={teamPreferences.teamSize}
                onChange={(e) => setTeamPreferences({...teamPreferences, teamSize: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="small">Small (5-10)</option>
                <option value="medium">Medium (10-20)</option>
                <option value="large">Large (20+)</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Experience Level
              </label>
              <select
                value={teamPreferences.experience}
                onChange={(e) => setTeamPreferences({...teamPreferences, experience: e.target.value})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value="beginner">Beginner Team</option>
                <option value="mixed">Mixed Levels</option>
                <option value="advanced">Advanced Team</option>
              </select>
            </div>

            <div>
              <label style={{ color: '#bbb', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Session Duration
              </label>
              <select
                value={teamPreferences.duration}
                onChange={(e) => setTeamPreferences({...teamPreferences, duration: parseInt(e.target.value)})}
                style={{
                  width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '8px',
                  color: '#fff', fontSize: '14px'
                }}
              >
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
                <option value={90}>90 Minutes</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Benefits Section */}
      {selectedProgram && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 215, 0, 0.05)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px'
        }}>
          <h4 style={{ color: '#FFD700', margin: '0 0 16px 0', fontSize: '16px' }}>
            🎯 Team Training Benefits
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Trophy className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Improved Team Chemistry</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Target className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Shared Goals & Motivation</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Enhanced Communication</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap className="w-4 h-4" style={{ color: '#FFD700' }} />
              <span style={{ color: '#fff', fontSize: '14px' }}>Competitive Spirit</span>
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
            {loading ? '🤖 Generating...' : '👥 Generate Team Program'}
          </button>
        </div>
      )}
    </div>
  );
};

export default TeamTraining;
