import React, { useState, useEffect } from 'react';
import { Brain, Target, Zap, TrendingUp, Calendar, Users, Dumbbell, Activity, Clock, Trophy } from 'lucide-react';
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
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '16px' }}>
                  Comprehensive strength training programs coming soon...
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
                    Competition Schedule
                  </h4>
                  <p style={{ color: '#bbb', fontSize: '14px', margin: '0 0 16px 0' }}>
                    Track your competition dates and optimize training phases accordingly.
                  </p>
                  <button style={{
                    background: 'rgba(255, 215, 0, 0.2)',
                    color: '#FFD700',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'not-allowed',
                    width: '100%'
                  }}>
                    Coming Soon
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AICoachPage;
