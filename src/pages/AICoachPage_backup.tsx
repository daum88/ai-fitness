import React, { useState, useEffect } from 'react';
import { Brain, Target, Zap, TrendingUp, Calendar, Users, Dumbbell, Activity, Clock } from 'lucide-react';
import AdvancedSportSpecificTraining from '../components/training/AdvancedSportSpecificTraining';
import CalendarIntegration from '../components/calendar/CalendarIntegration';

const AICoachPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('sport-training');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const tabs = [
    {
      id: 'sport-training',
      label: 'Sport-Specific Training',
      icon: <Zap className="w-4 h-4" />,
      description: 'AI-powered programs tailored to your sport and position'
    },
    {
      id: 'strength-programs',
      label: 'Strength Programs',
      icon: <Dumbbell className="w-4 h-4" />,
      description: 'Periodized strength training with progressive overload'
    },
    {
      id: 'conditioning',
      label: 'Conditioning Plans',
      icon: <Activity className="w-4 h-4" />,
      description: 'HIIT, cardio, and metabolic conditioning protocols'
    },
    {
      id: 'team-training',
      label: 'Team Training',
      icon: <Users className="w-4 h-4" />,
      description: 'Group workouts and team-based training sessions'
    },
    {
      id: 'timing',
      label: 'Calendar Integration',
      icon: <Clock className="w-4 h-4" />,
      description: 'Optimal workout timing based on your schedule'
    }
  ];

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            AI Training Coach
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Intelligent training program creation and optimization
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '20px',
        padding: '16px',
        marginBottom: '24px'
      }}>
        <div style={{ 
          display: 'flex', 
          gap: '12px', 
          overflowX: 'auto',
          padding: '4px'
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 16px',
                background: activeTab === tab.id 
                  ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                  : 'rgba(255, 255, 255, 0.1)',
                color: activeTab === tab.id ? '#000' : '#fff',
                border: activeTab === tab.id 
                  ? '1px solid #FFD700'
                  : '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '16px',
                whiteSpace: 'nowrap',
                transition: 'all 0.3s ease',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 500
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Tab Description */}
        <div style={{ marginBottom: '24px' }}>
          <p style={{ color: '#bbb', fontSize: '16px' }}>
            {tabs.find(tab => tab.id === activeTab)?.description}
          </p>
        </div>

        {/* Tab Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {activeTab === 'sport-training' && (
            <AdvancedSportSpecificTraining
              onProgramGenerated={(data: any) => {
                console.log('Advanced sport program data:', data);
              }}
            />
          )}

          {activeTab === 'strength-programs' && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Dumbbell className="w-5 h-5" style={{ color: '#FFD700' }} />
                <h3 style={{ color: '#FFD700', margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  Strength Training Programs
                </h3>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>5/3/1 Program</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Progressive overload with submaximal training and assistance work
                  </p>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Starting Strength</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Linear progression for beginners focusing on compound movements
                  </p>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Custom Program</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    AI-generated program based on your specific goals and experience
                  </p>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'conditioning' && (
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
                  Conditioning Programs
                </h3>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>HIIT Protocols</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    High-intensity interval training for maximum fat burn and conditioning
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>Tabata (4 min)</li>
                    <li>EMOM (Every Minute on Minute)</li>
                    <li>Circuit Training</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Cardio Programs</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Structured cardiovascular training for endurance and health
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>Zone 2 Base Building</li>
                    <li>Threshold Training</li>
                    <li>VO2 Max Intervals</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Metabolic Training</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    High-energy workouts combining strength and cardio elements
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>CrossFit-style WODs</li>
                    <li>Kettlebell Circuits</li>
                    <li>Bodyweight Flows</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>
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
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Group Workouts</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Synchronized training sessions for teams and workout partners
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>Partner Workouts</li>
                    <li>Team Challenges</li>
                    <li>Group Competitions</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Coach Dashboard</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Manage multiple athletes and create team training programs
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>Athlete Progress Tracking</li>
                    <li>Team Performance Analytics</li>
                    <li>Program Distribution</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '16px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Virtual Training</h4>
                  <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px' }}>
                    Remote team training sessions with real-time coordination
                  </p>
                  <ul style={{ color: '#bbb', fontSize: '14px', marginBottom: '12px', paddingLeft: '16px' }}>
                    <li>Live Workout Sessions</li>
                    <li>Real-time Form Analysis</li>
                    <li>Team Leaderboards</li>
                  </ul>
                  <button style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Coming Soon
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'timing' && (
            <CalendarIntegration
              onTimingOptimized={(data: any) => {
                console.log('Timing optimization data:', data);
              }}
            />
          )}
        </div>

        {/* AI Features Overview */}
        <div style={{ 
          marginTop: '48px', 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
          gap: '24px' 
        }}>
          <div style={{
            background: 'rgba(147, 51, 234, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(147, 51, 234, 0.2)',
            borderRadius: '20px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Brain className="w-5 h-5" style={{ color: '#9333ea' }} />
              <h3 style={{ fontWeight: 600, color: '#9333ea', margin: 0 }}>AI-Powered Analysis</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              Advanced machine learning algorithms analyze your training data to create personalized 
              programs based on your sport, goals, and performance metrics.
            </p>
          </div>

          <div style={{
            background: 'rgba(0, 255, 136, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(0, 255, 136, 0.2)',
            borderRadius: '20px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <TrendingUp className="w-5 h-5" style={{ color: '#00ff88' }} />
              <h3 style={{ fontWeight: 600, color: '#00ff88', margin: 0 }}>Adaptive Learning</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              The system learns from your training progress and performance data, continuously 
              refining program recommendations for optimal results.
            </p>
          </div>

          <div style={{
            background: 'rgba(0, 207, 255, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(0, 207, 255, 0.2)',
            borderRadius: '20px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Target className="w-5 h-5" style={{ color: '#00cfff' }} />
              <h3 style={{ fontWeight: 600, color: '#00cfff', margin: 0 }}>Goal-Oriented</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              Every training program is tailored to your specific goals,
              whether it's strength, power, endurance, or sport-specific performance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AICoachPage;
