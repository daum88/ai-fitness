import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Link } from 'react-router-dom';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import { Play, Bot, MessageCircle, Dumbbell, Plus, Clock, Settings, Eye, Trophy, Target, Zap, Calendar, TrendingUp, Award, Brain, Users } from 'lucide-react';
import { FirebaseApiService } from '../services/firebaseApi';
import { setDevToken, isAuthenticated } from '../utils/devAuth';

// Create Firebase API service instance
const firebaseApi = new FirebaseApiService();

interface WorkoutStats {
  workouts_completed: number;
  streak_count: number;
  pr_count: number;
  rest_compliance: number;
  sleep_compliance: number;
  avg_sleep_duration: number;
  avg_sleep_quality: number;
}

interface WorkoutLog {
  id: string;
  name?: string;
  date: string;
  duration_minutes: number;
  exercises_count: number;
  created_at: string;
}

const Dashboard: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<WorkoutLog[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);

  // Calendar event content renderer
  const renderEventContent = (eventInfo: any) => {
    return (
      <div>
        <b>{eventInfo.event.title}</b>
        <br />
        <button
          style={{ marginTop: '4px', fontSize: '12px', background: '#FFD700', color: '#000', borderRadius: '8px', padding: '2px 8px', border: 'none', cursor: 'pointer' }}
          onClick={() => window.open(`/api/calendar/ical/${eventInfo.event.id}`)}
        >Export iCal</button>
        <button
          style={{ marginLeft: '8px', fontSize: '12px', background: '#00cfff', color: '#000', borderRadius: '8px', padding: '2px 8px', border: 'none', cursor: 'pointer' }}
          onClick={() => fetch(`/api/calendar/integration-urls/${eventInfo.event.id}`).then(res => res.json()).then(urls => window.open(urls.google))}
        >Google Calendar</button>
      </div>
    );
  };

  // Get motivational quote based on user progress
  const getMotivationalQuote = () => {
    const workoutCount = stats?.workouts_completed || 0;
    const streak = stats?.streak_count || 0;
    
    const quotes = [
      { condition: () => workoutCount === 0, text: "Every journey begins with a single step. Let's start yours today!", author: "AI Coach" },
      { condition: () => workoutCount === 1, text: "Great job on your first workout! Consistency is the key to success.", author: "AI Coach" },
      { condition: () => streak >= 7, text: "A week strong! You're building an unstoppable habit.", author: "AI Coach" },
      { condition: () => streak >= 30, text: "30 days of dedication! You're officially a fitness warrior!", author: "AI Coach" },
      { condition: () => workoutCount >= 50, text: "Success isn't given. It's earned in the gym, on the field, and in every quiet moment when you choose to push forward.", author: "AI Coach" },
      { condition: () => true, text: "The only bad workout is the one that didn't happen. You've got this!", author: "AI Coach" }
    ];
    
    return quotes.find(quote => quote.condition()) || quotes[quotes.length - 1];
  };

  useEffect(() => {
    // Auto-login for development
    if (!isAuthenticated()) {
      setDevToken().then(() => {
        console.log('🔑 Development authentication set up');
      });
    }

    const fetchData = async () => {
      if (!user) return;
      
      try {
        const [statsResponse, workoutsResponse] = await Promise.all([
          firebaseApi.getUserStats(user.uid),
          firebaseApi.getRecentWorkouts(user.uid)
        ]);
        
        setStats(statsResponse as WorkoutStats);
        setRecentWorkouts(workoutsResponse as WorkoutLog[]);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    fetchData();
    // Fetch calendar events for next 7 days only
    const fetchCalendarEvents = async () => {
      try {
        const token = localStorage.getItem('authToken') || localStorage.getItem('fitlog_token') || localStorage.getItem('token');
        if (!token) {
          console.log('⚠️ No authentication token found, skipping calendar events');
          return;
        }
        const res = await fetch('/api/calendar/events', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!res.ok) {
          console.warn(`Calendar API returned ${res.status}: ${res.statusText}`);
          return; // Skip calendar events if API fails
        }
        
        const response = await res.json();
        const eventsArray = response.events || response; // Handle both response formats
        
        // Filter events to show only next 7 days
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        
        const filteredEvents = eventsArray.filter((event: any) => {
          const eventDate = new Date(event.start_time);
          return eventDate >= today && eventDate <= nextWeek;
        });
        
        setCalendarEvents(filteredEvents.map((event: any) => ({
          id: event.id,
          title: event.title,
          start: event.start_time,
          end: event.end_time,
          extendedProps: event
        })));
      } catch (e) { 
        console.error('Error fetching calendar events:', e);
        // Don't crash the dashboard if calendar fails
        setCalendarEvents([]);
      }
    };
    fetchCalendarEvents();
  }, [user]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      color: '#fff',
      paddingBottom: '120px' // Increased padding for menu
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '32px',
        margin: '20px',
        marginBottom: '32px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{
              fontSize: '32px',
              fontWeight: 800,
              background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: '0 0 8px 0'
            }}>
              Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'Athlete'}!
            </h1>
            <p style={{
              fontSize: '18px',
              color: '#bbb',
              margin: 0,
              fontWeight: 500
            }}>
              Ready to crush your fitness goals today?
            </p>
          </div>
          <Link 
            to="/settings" 
            style={{
              padding: '12px',
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              color: '#FFD700',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#FFD700';
              e.currentTarget.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.4)';
            }}
          >
            <Settings size={24} />
          </Link>
        </div>
      </div>

      {/* Calendar View - Next 7 Days */}
      <div style={{ marginBottom: '32px', background: 'rgba(0,0,0,0.7)', borderRadius: '24px', padding: '32px' }}>
        <h3 style={{ fontSize: '22px', fontWeight: 700, color: '#FFD700', marginBottom: '20px' }}>Next 7 Days - Your Fitness Schedule</h3>
        {calendarEvents.length > 0 ? (
          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridWeek"
            events={calendarEvents}
            eventContent={renderEventContent}
            headerToolbar={{
              left: 'prev,next',
              center: 'title',
              right: 'today'
            }}
            height="400px"
            dayMaxEvents={2}
          />
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '40px 0',
            color: '#bbb',
            fontSize: '16px'
          }}>
            <Calendar size={48} style={{ 
              margin: '0 auto 16px auto', 
              display: 'block',
              opacity: 0.5,
              color: '#FFD700'
            }} />
            <p style={{ margin: 0 }}>No scheduled workouts in the next 7 days.</p>
            <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>Create a workout plan to get started!</p>
          </div>
        )}
      </div>

      {/* Upcoming Actions - Next 7 Days */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '32px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
        marginBottom: '32px'
      }}>
        <h3 style={{
          fontSize: '22px',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <Target size={24} color="#FFD700" />
          Upcoming Actions (Next 7 Days)
        </h3>
        
        {calendarEvents.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {calendarEvents
              .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
              .map((event, index) => {
                const eventDate = new Date(event.start);
                const isToday = eventDate.toDateString() === new Date().toDateString();
                const isTomorrow = eventDate.toDateString() === new Date(Date.now() + 24 * 60 * 60 * 1000).toDateString();
                
                let dateLabel = eventDate.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  month: 'short', 
                  day: 'numeric' 
                });
                
                if (isToday) dateLabel = 'Today';
                else if (isTomorrow) dateLabel = 'Tomorrow';
                
                return (
                  <div 
                    key={event.id || index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '20px',
                      background: isToday 
                        ? 'linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(0, 0, 0, 0.5) 100%)'
                        : 'rgba(0, 0, 0, 0.5)',
                      border: isToday 
                        ? '1px solid rgba(255, 215, 0, 0.5)'
                        : '1px solid rgba(255, 215, 0, 0.2)',
                      borderRadius: '16px',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.borderColor = '#FFD700';
                      e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.6)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.borderColor = isToday ? 'rgba(255, 215, 0, 0.5)' : 'rgba(255, 215, 0, 0.2)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div style={{
                        background: isToday ? '#FFD700' : '#00cfff',
                        borderRadius: '12px',
                        padding: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Dumbbell size={20} color={isToday ? '#000' : '#fff'} />
                      </div>
                      <div>
                        <div style={{ 
                          fontSize: '18px', 
                          fontWeight: 700, 
                          color: isToday ? '#FFD700' : '#fff',
                          marginBottom: '4px'
                        }}>
                          {event.title}
                        </div>
                        <div style={{ 
                          fontSize: '14px', 
                          color: '#bbb',
                          fontWeight: 500
                        }}>
                          {dateLabel} • {eventDate.toLocaleTimeString('en-US', { 
                            hour: 'numeric', 
                            minute: '2-digit',
                            hour12: true 
                          })}
                        </div>
                      </div>
                    </div>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: 600,
                      color: isToday ? '#FFD700' : '#00cfff',
                      background: isToday ? 'rgba(255, 215, 0, 0.2)' : 'rgba(0, 207, 255, 0.2)',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      border: isToday ? '1px solid rgba(255, 215, 0, 0.3)' : '1px solid rgba(0, 207, 255, 0.3)'
                    }}>
                      {isToday ? 'TODAY' : 'SCHEDULED'}
                    </div>
                  </div>
                );
              })
            }
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '40px 0',
            color: '#bbb',
            fontSize: '16px'
          }}>
            <Target size={48} style={{ 
              margin: '0 auto 16px auto', 
              display: 'block',
              opacity: 0.5,
              color: '#FFD700'
            }} />
            <p style={{ margin: 0 }}>No scheduled actions in the next 7 days.</p>
            <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>
              <Link to="/ai-coach" style={{ color: '#FFD700', textDecoration: 'none' }}>
                Create a workout plan
              </Link> to see your upcoming activities here!
            </p>
          </div>
        )}
      </div>
// ...existing code...
      <div style={{ padding: '0 20px', maxWidth: 1200, margin: '0 auto' }}>
        
        {/* Motivational Quote */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1) 0%, rgba(0, 0, 0, 0.7) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.3)',
          borderRadius: '24px',
          padding: '32px',
          textAlign: 'center',
          marginBottom: '32px',
          boxShadow: '0 16px 64px rgba(255, 215, 0, 0.1)'
        }}>
          <div style={{
            fontSize: '20px',
            fontWeight: 600,
            color: '#fff',
            lineHeight: '1.6',
            marginBottom: '12px',
            fontStyle: 'italic'
          }}>
            "{getMotivationalQuote().text}"
          </div>
          <div style={{
            fontSize: '16px',
            color: '#FFD700',
            fontWeight: 500
          }}>
            — {getMotivationalQuote().author}
          </div>
        </div>
        
        {/* Quick Actions Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
          marginBottom: '32px'
        }}>
          {[
            { to: '/workout-plans', icon: Play, title: 'Start Workout', desc: 'Begin your training', accent: '#00cfff' },
            { to: '/ai-coach', icon: Bot, title: 'AI Coach', desc: 'Get personalized guidance', accent: '#FFD700' },
            { to: '/ai-chat', icon: MessageCircle, title: 'AI Chat', desc: 'Ask fitness questions', accent: '#ff6b6b' },
            { to: '/ai-form-coach', icon: Eye, title: 'AI Form Coach', desc: 'Real-time form analysis', accent: '#00ff88' },
            { to: '/exercise-library', icon: Dumbbell, title: 'Exercise Library', desc: 'Browse exercises', accent: '#4ecdc4' },
            { to: '/create-plan', icon: Plus, title: 'Create Workout', desc: 'Design your plan', accent: '#ff9f43' }
          ].map((action) => (
            <Link
              key={action.to}
              to={action.to}
              style={{
                textDecoration: 'none',
                background: 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '20px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = action.accent;
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0, 0, 0, 0.6), 0 0 20px ${action.accent}33`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.4)';
              }}
            >
              <div style={{
                background: `linear-gradient(135deg, ${action.accent}22 0%, transparent 100%)`,
                borderRadius: '16px',
                padding: '16px',
                marginBottom: '16px',
                border: `1px solid ${action.accent}33`
              }}>
                <action.icon size={32} color={action.accent} />
              </div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 700,
                color: '#fff',
                margin: '0 0 8px 0'
              }}>
                {action.title}
              </h3>
              <p style={{
                fontSize: '14px',
                color: '#bbb',
                margin: 0,
                fontWeight: 500
              }}>
                {action.desc}
              </p>
            </Link>
          ))}
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          marginBottom: '32px'
        }}>
          {[
            { label: 'Workouts', value: stats?.workouts_completed || 0, color: '#00cfff' },
            { label: 'Streak', value: stats?.streak_count || 0, color: '#FFD700' },
            { label: 'PRs', value: stats?.pr_count || 0, color: '#ff6b6b' },
            { label: 'Sleep Score', value: Math.round(stats?.avg_sleep_quality || 0), color: '#4ecdc4' }
          ].map((stat, index) => (
            <div 
              key={index}
              style={{
                background: 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '20px',
                padding: '24px',
                textAlign: 'center',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = stat.color;
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0, 0, 0, 0.6), 0 0 20px ${stat.color}33`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.4)';
              }}
            >
              <div style={{
                fontSize: '32px',
                fontWeight: 800,
                color: stat.color,
                marginBottom: '8px',
                background: `linear-gradient(135deg, ${stat.color} 0%, #ffffff 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                {stat.value}
              </div>
              <div style={{
                fontSize: '14px',
                color: '#bbb',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '1px'
              }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Achievement Badges */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
          marginBottom: '32px'
        }}>
          <h3 style={{
            fontSize: '22px',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <Trophy size={24} color="#FFD700" />
            Achievements
          </h3>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}>
            {[
              {
                icon: Target,
                title: 'First Workout',
                description: 'Completed your first session',
                earned: (stats?.workouts_completed || 0) >= 1,
                color: '#00cfff'
              },
              {
                icon: Zap,
                title: 'Week Warrior',
                description: '7-day workout streak',
                earned: (stats?.streak_count || 0) >= 7,
                color: '#FFD700'
              },
              {
                icon: Calendar,
                title: 'Consistency King',
                description: '30-day streak achieved',
                earned: (stats?.streak_count || 0) >= 30,
                color: '#ff6b6b'
              },
              {
                icon: TrendingUp,
                title: 'PR Machine',
                description: 'Set 5 personal records',
                earned: (stats?.pr_count || 0) >= 5,
                color: '#00ff88'
              },
              {
                icon: Clock,
                title: 'Time Master',
                description: '100+ workout minutes',
                earned: (recentWorkouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0)) >= 100,
                color: '#4ecdc4'
              },
              {
                icon: Award,
                title: 'Sleep Champion',
                description: 'Great sleep compliance',
                earned: (stats?.sleep_compliance || 0) >= 80,
                color: '#ff9f43'
              }
            ].map((achievement, index) => (
              <div
                key={index}
                style={{
                  padding: '20px',
                  background: achievement.earned 
                    ? `linear-gradient(135deg, ${achievement.color}20 0%, rgba(0, 0, 0, 0.5) 100%)`
                    : 'rgba(0, 0, 0, 0.3)',
                  border: achievement.earned 
                    ? `1px solid ${achievement.color}50`
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  transition: 'all 0.3s ease',
                  opacity: achievement.earned ? 1 : 0.6,
                  transform: achievement.earned ? 'scale(1)' : 'scale(0.95)'
                }}
              >
                <achievement.icon 
                  size={32} 
                  color={achievement.earned ? achievement.color : '#666'} 
                  style={{ marginBottom: '12px' }}
                />
                <h4 style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: achievement.earned ? '#fff' : '#888',
                  margin: '0 0 8px 0'
                }}>
                  {achievement.title}
                </h4>
                <p style={{
                  fontSize: '14px',
                  color: achievement.earned ? '#ccc' : '#666',
                  margin: 0,
                  lineHeight: '1.4'
                }}>
                  {achievement.description}
                </p>
                {achievement.earned && (
                  <div style={{
                    marginTop: '8px',
                    padding: '4px 12px',
                    background: achievement.color,
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#000'
                  }}>
                    EARNED
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Workouts */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
          marginBottom: '32px'
        }}>
          <h3 style={{
            fontSize: '22px',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <Clock size={24} color="#FFD700" />
            Recent Workouts
          </h3>
          
          {recentWorkouts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {recentWorkouts.map((workout, index) => (
                <div 
                  key={workout.id || index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '20px',
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '1px solid rgba(255, 215, 0, 0.2)',
                    borderRadius: '16px',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#FFD700';
                    e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div>
                    <div style={{ 
                      fontSize: '18px', 
                      fontWeight: 700, 
                      color: '#FFD700',
                      marginBottom: '6px'
                    }}>
                      {workout.name || `Workout #${workout.id}`}
                    </div>
                    <div style={{ 
                      fontSize: '15px', 
                      color: '#fff',
                      fontWeight: 600
                    }}>
                      {workout.duration_minutes || 0} minutes • {workout.exercises_count || 0} exercises
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ 
                      fontSize: '16px', 
                      fontWeight: 700, 
                      color: '#00cfff',
                      marginBottom: '6px'
                    }}>
                      Completed
                    </div>
                    <div style={{ 
                      fontSize: '15px', 
                      color: '#fff',
                      fontWeight: 600
                    }}>
                      {new Date(workout.date).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '40px 0',
              color: '#00cfff',
              fontWeight: 700,
              fontSize: '18px'
            }}>
              <Dumbbell size={56} style={{ 
                margin: '0 auto 16px auto', 
                display: 'block',
                opacity: 0.5,
                color: '#FFD700'
              }} />
              <p style={{ margin: 0, color: '#bbb' }}>No workouts yet. Start your first workout!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
