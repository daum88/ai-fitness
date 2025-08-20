import React, { useState, useEffect } from 'react';
import { Brain, Target, Zap, TrendingUp, Calendar, Users, Dumbbell, Activity, Clock, Trophy } from 'lucide-react';
import SportSpecificTraining from '../components/training/SportSpecificTraining';
import StrengthPrograms from '../components/training/StrengthPrograms';
import EnduranceTraining from '../components/training/EnduranceTraining';
import TeamTraining from '../components/training/TeamTraining';
import RecoveryOptimization from '../components/training/RecoveryOptimization';
import CalendarIntegration from '../components/calendar/CalendarIntegration';

const AICoachPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('sport-training');
  const [user, setUser] = useState<any>(null);
  
  // Competition Schedule state
  const [showCompetitionModal, setShowCompetitionModal] = useState(false);
  const [competitionDates, setCompetitionDates] = useState<Array<{ name: string; date: string }>>([]);
  const [newCompetition, setNewCompetition] = useState<{ name: string; date: string }>({ name: '', date: '' });

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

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
          <h4 style={{ color: '#FFD700', fontSize: '14px', margin: '0 0 8px 0' }}>📈 Periodization Phases:</h4>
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

  const tabs = [
    {
      id: 'sport-training',
      label: 'Sport-Specific Training',
      icon: <Trophy className="w-5 h-5" />,
      description: 'AI-powered sport-specific training programs tailored to your position, goals, and performance metrics.'
    },
    {
      id: 'strength-programs',
      label: 'Strength Programs',
      icon: <Dumbbell className="w-5 h-5" />,
      description: 'Comprehensive strength training programs designed to enhance your athletic performance.'
    },
    {
      id: 'endurance-training',
      label: 'Endurance Training',
      icon: <Activity className="w-5 h-5" />,
      description: 'Cardiovascular and endurance programs to improve your stamina and aerobic capacity.'
    },
    {
      id: 'team-training',
      label: 'Team Training',
      icon: <Users className="w-5 h-5" />,
      description: 'Coordinated team training programs for group sessions and team-building activities.'
    },
    {
      id: 'recovery-optimization',
      label: 'Recovery & Optimization',
      icon: <Brain className="w-5 h-5" />,
      description: 'AI-driven recovery protocols and performance optimization strategies.'
    },
    {
      id: 'timing',
      label: 'Timing & Periodization',
      icon: <Clock className="w-5 h-5" />,
      description: 'Strategic timing and periodization for peak performance during competition seasons.'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #0a0a0a 100%)',
      color: '#fff',
      padding: '20px'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
            <Brain className="w-8 h-8" style={{ color: '#FFD700' }} />
            <h1 style={{
              fontSize: '32px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0
            }}>
              AI Coach
            </h1>
          </div>
          <p style={{ color: '#bbb', fontSize: '18px', margin: 0 }}>
            Your intelligent training companion for peak athletic performance
          </p>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '32px',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id
                  ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                  : 'rgba(255, 255, 255, 0.1)',
                color: activeTab === tab.id ? '#000' : '#fff',
                border: activeTab === tab.id ? 'none' : '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '12px',
                padding: '12px 20px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s ease',
                minWidth: '160px',
                justifyContent: 'center'
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Description */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <p style={{ color: '#bbb', fontSize: '16px', margin: 0, maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto' }}>
            {tabs.find(tab => tab.id === activeTab)?.description}
          </p>
        </div>

        {/* Tab Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {activeTab === 'sport-training' && (
            <SportSpecificTraining
              key={`sport-training-6-steps-${Date.now()}`}
              onProgramGenerated={(data: any) => {
                console.log('Sport program data:', data);
              }}
            />
          )}

                    {activeTab === 'strength-programs' && (
            <StrengthPrograms
              onProgramGenerated={(data: any) => {
                console.log('Strength program data:', data);
              }}
            />
          )}

          {activeTab === 'endurance-training' && (
            <EnduranceTraining
              onProgramGenerated={(data: any) => {
                console.log('Endurance program data:', data);
              }}
            />
          )}

          {activeTab === 'team-training' && (
            <TeamTraining
              onProgramGenerated={(data: any) => {
                console.log('Team program data:', data);
              }}
            />
          )}

          {activeTab === 'recovery-optimization' && (
            <RecoveryOptimization
              onProgramGenerated={(data: any) => {
                console.log('Recovery program data:', data);
              }}
            />
          )}

          {activeTab === 'endurance-training' && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Activity className="w-5 h-5" style={{ color: '#FFD700' }} />
                <h3 style={{ color: '#FFD700', margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  Endurance Training Programs
                </h3>
              </div>
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '16px' }}>
                  Advanced endurance training protocols coming soon...
                </p>
                <button style={{
                  background: 'rgba(255, 215, 0, 0.2)',
                  color: '#FFD700',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'not-allowed'
                }}>
                  Coming Soon
                </button>
              </div>
            </div>
          )}

          {activeTab === 'team-training' && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Users className="w-5 h-5" style={{ color: '#FFD700' }} />
                <h3 style={{ color: '#FFD700', margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  Team Training Programs
                </h3>
              </div>
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '16px' }}>
                  Team coordination and group training features coming soon...
                </p>
                <button style={{
                  background: 'rgba(255, 215, 0, 0.2)',
                  color: '#FFD700',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'not-allowed'
                }}>
                  Coming Soon
                </button>
              </div>
            </div>
          )}

          {activeTab === 'recovery-optimization' && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Brain className="w-5 h-5" style={{ color: '#FFD700' }} />
                <h3 style={{ color: '#FFD700', margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  Recovery & Optimization
                </h3>
              </div>
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '16px' }}>
                  AI-driven recovery and optimization protocols coming soon...
                </p>
                <button style={{
                  background: 'rgba(255, 215, 0, 0.2)',
                  color: '#FFD700',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'not-allowed'
                }}>
                  Coming Soon
                </button>
              </div>
            </div>
          )}

          {activeTab === 'timing' && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Clock className="w-5 h-5" style={{ color: '#FFD700' }} />
                <h3 style={{ color: '#FFD700', margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  Timing & Periodization
                </h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <CalendarIntegration />
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '12px',
                  padding: '20px',
                  border: '1px solid rgba(255, 215, 0, 0.1)'
                }}>
                  <h4 style={{ color: '#FFD700', margin: '0 0 12px 0', fontSize: '16px' }}>
                    🏆 Competition Schedule
                  </h4>
                  <p style={{ color: '#bbb', fontSize: '14px', margin: '0 0 16px 0' }}>
                    Track your competition dates and optimize training phases accordingly.
                  </p>
                  
                  {/* Quick stats */}
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                      Upcoming Competitions: {competitionDates.filter(comp => new Date(comp.date) >= new Date()).length}
                    </div>
                    {competitionDates.length > 0 && (() => {
                      const nextComp = competitionDates
                        .filter(comp => new Date(comp.date) >= new Date())
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
                      if (nextComp) {
                        const daysUntil = Math.ceil((new Date(nextComp.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                        const phase = getTrainingPhase(new Date().toISOString().split('T')[0]);
                        return (
                          <div style={{ fontSize: '12px', color: '#FFD700' }}>
                            Next: {nextComp.name} in {daysUntil} days
                            {phase && <span style={{ color: phase.color, marginLeft: '8px' }}>({phase.emoji} {phase.phase})</span>}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  
                  <button 
                    onClick={() => setShowCompetitionModal(true)}
                    style={{
                      background: 'linear-gradient(135deg, #FFD700, #FFA500)',
                      color: '#222',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      width: '100%',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Manage Competitions
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Competition Modal */}
      {showCompetitionModal && <CompetitionModal />}
    </div>
  );
};

export default AICoachPage;
