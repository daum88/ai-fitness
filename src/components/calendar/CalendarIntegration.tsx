import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Zap, Sun, Moon, Coffee, TrendingUp, Info, ExternalLink, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

interface CalendarIntegrationProps {
  onTimingOptimized?: (data: OptimalTiming) => void;
}

interface CalendarConnection {
  provider: string;
  connected: boolean;
  status: 'connected' | 'connecting' | 'error';
  email?: string;
  lastSync?: string;
  events?: CalendarEvent[];
}

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  type: 'work' | 'personal' | 'workout' | 'meeting' | 'other';
}

interface OptimalTiming {
  optimal_workout_time: string;
  energy_peak: string;
  recovery_window: string;
  meal_timing: Array<{
    meal: string;
    time: string;
    purpose: string;
  }>;
  sleep_schedule: {
    bedtime: string;
    wake_time: string;
    duration: string;
  };
  weekly_schedule: Array<{
    day: string;
    workout_time: string;
    intensity: string;
    type: string;
    rationale: string;
  }>;
  chronotype_insights: string[];
  optimization_tips: string[];
}

const CalendarIntegration: React.FC<CalendarIntegrationProps> = ({ onTimingOptimized }) => {
  const [formData, setFormData] = useState({
    chronotype: 'mixed',
    wakeUpTime: '07:00',
    bedTime: '23:00',
    workSchedule: {
      start: '09:00',
      end: '17:00',
      daysPerWeek: 5
    },
    workoutPreference: 'flexible',
    currentWorkoutTime: '18:00',
    sleepQuality: 'good',
    stressLevel: 'moderate',
    caffeineIntake: 'moderate'
  });
  const [timing, setTiming] = useState<OptimalTiming | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Calendar integration state
  const [calendarConnections, setCalendarConnections] = useState<CalendarConnection[]>([
    { provider: 'google', connected: false, status: 'connecting' },
    { provider: 'outlook', connected: false, status: 'connecting' },
    { provider: 'apple', connected: false, status: 'connecting' }
  ]);
  const [syncLoading, setSyncLoading] = useState(false);
  const [autoSync, setAutoSync] = useState(true);

  // Auto-sync calendar data every 5 minutes if connected
  useEffect(() => {
    if (autoSync && calendarConnections.some(conn => conn.connected)) {
      const interval = setInterval(() => {
        syncCalendarData();
      }, 5 * 60 * 1000); // 5 minutes

      return () => clearInterval(interval);
    }
  }, [autoSync, calendarConnections]);

  // Load saved calendar connections on mount
  useEffect(() => {
    loadCalendarConnections();
  }, []);

  const loadCalendarConnections = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/calendar/connections', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCalendarConnections(data.connections || []);
      }
    } catch (error) {
      console.error('Error loading calendar connections:', error);
    }
  };

    const connectCalendar = async (provider: string) => {
    try {
      setSyncLoading(true);
      const token = localStorage.getItem('token');

      // Get OAuth URL from backend
      const response = await fetch(`/api/calendar/auth-url/${provider}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get auth URL');
      }

      const { authUrl } = await response.json();

      // Create popup for OAuth
      const popup = window.open(authUrl, 'calendar-auth', 'width=600,height=700,scrollbars=yes');

      // Listen for popup message
      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;

        if (event.data.type === 'CALENDAR_AUTH_SUCCESS') {
          const { code, state } = event.data;
          
          try {
            // Exchange code for tokens
            const connectResponse = await fetch('/api/calendar/connect', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ provider, code, state })
            });

            if (connectResponse.ok) {
              const result = await connectResponse.json();
              
              // Update connections state
              setCalendarConnections(prev => 
                prev.map(conn => 
                  conn.provider === provider 
                    ? { ...conn, connected: true, status: 'connected', email: result.email }
                    : conn
                )
              );

              console.log(`${provider} calendar connected successfully`);
            } else {
              throw new Error('Failed to connect calendar');
            }
          } catch (connectError) {
            console.error('Error connecting calendar:', connectError);
          }

          popup?.close();
          window.removeEventListener('message', handleMessage);
        } else if (event.data.type === 'CALENDAR_AUTH_ERROR') {
          console.error('Calendar auth error:', event.data.error);
          popup?.close();
          window.removeEventListener('message', handleMessage);
        }
      };

      window.addEventListener('message', handleMessage);

      // Check if popup was closed without auth
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', handleMessage);
          setSyncLoading(false);
        }
      }, 1000);

    } catch (error) {
      console.error('Error initiating calendar connection:', error);
    } finally {
      setSyncLoading(false);
    }
  };

  const disconnectCalendar = async (provider: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/calendar/disconnect/${provider}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setCalendarConnections(prev => 
        prev.map(conn => 
          conn.provider === provider 
            ? { ...conn, connected: false, email: undefined, events: undefined }
            : conn
        )
      );
    } catch (error) {
      console.error(`Error disconnecting ${provider} calendar:`, error);
    }
  };

  const syncCalendarData = async () => {
    try {
      setSyncLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Update connections with fresh data
        setCalendarConnections(prev => 
          prev.map(conn => {
            const syncedData = data.connections?.find((c: any) => c.provider === conn.provider);
            return syncedData ? { ...conn, ...syncedData, lastSync: new Date().toISOString() } : conn;
          })
        );

        // Auto-populate work schedule based on calendar events
        if (data.workScheduleDetected) {
          setFormData(prev => ({
            ...prev,
            workSchedule: {
              start: data.workScheduleDetected.start,
              end: data.workScheduleDetected.end,
              daysPerWeek: data.workScheduleDetected.daysPerWeek
            }
          }));
        }
      }
    } catch (error) {
      console.error('Error syncing calendar data:', error);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleOptimize = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/calendar/optimal-timing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setTiming(data);
        onTimingOptimized?.(data);
      }
    } catch (error) {
      console.error('Error optimizing timing:', error);
    } finally {
      setLoading(false);
    }
  };

  const getChronotypeIcon = (chronotype: string) => {
    switch (chronotype) {
      case 'morning': return <Sun className="w-4 h-4 text-yellow-500" />;
      case 'evening': return <Moon className="w-4 h-4 text-purple-500" />;
      default: return <Coffee className="w-4 h-4 text-orange-500" />;
    }
  };

  const getIntensityColor = (intensity: string) => {
    switch (intensity.toLowerCase()) {
      case 'high': return 'bg-red-50 text-red-700 border-red-200';
      case 'medium': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'low': return 'bg-green-50 text-green-700 border-green-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div style={{
      background: 'rgba(255, 255, 255, 0.05)',
      backdropFilter: 'blur(10px)',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      color: '#fff'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <Calendar style={{ width: '24px', height: '24px', color: '#FFD700' }} />
        <h3 style={{ 
          fontSize: '20px', 
          fontWeight: '700', 
          margin: 0,
          background: 'linear-gradient(135deg, #FFD700, #FFA500)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Calendar Integration & Timing Optimizer
        </h3>
      </div>

      {/* Calendar Connections */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h4 style={{ 
            fontSize: '16px', 
            fontWeight: '600', 
            color: '#FFD700', 
            margin: 0 
          }}>
            Connected Calendars
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#fff' }}>
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                style={{ marginRight: '4px' }}
              />
              Auto-sync
            </label>
            <button
              onClick={syncCalendarData}
              disabled={syncLoading}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#fff',
                fontSize: '12px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: syncLoading ? 'not-allowed' : 'pointer',
                opacity: syncLoading ? 0.7 : 1
              }}
            >
              <RefreshCw style={{ width: '14px', height: '14px' }} />
              {syncLoading ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>
        </div>

        {/* Calendar Provider Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
          {[
            { provider: 'google', label: 'Google Calendar', color: '#4285F4' },
            { provider: 'outlook', label: 'Outlook', color: '#0078D4' },
            { provider: 'apple', label: 'Apple Calendar', color: '#007AFF' }
          ].map(({ provider, label, color }) => {
            const connection = calendarConnections.find(c => c.provider === provider);
            return (
              <button
                key={provider}
                onClick={() => connection ? disconnectCalendar(provider) : connectCalendar(provider)}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: connection ? `2px solid ${color}` : '1px solid rgba(255, 255, 255, 0.2)',
                  background: connection ? `${color}20` : 'rgba(255, 255, 255, 0.05)',
                  color: connection ? color : '#fff',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Calendar style={{ width: '20px', height: '20px' }} />
                <span>{label}</span>
                {connection && (
                  <span style={{ fontSize: '12px', opacity: 0.8 }}>
                    {connection.status === 'connected' ? '✓ Connected' : 'Connecting...'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Connected Calendar Status */}
        {calendarConnections.length > 0 && (
          <div style={{ 
            background: 'rgba(0, 255, 0, 0.1)', 
            border: '1px solid rgba(0, 255, 0, 0.3)',
            borderRadius: '8px',
            padding: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <CheckCircle style={{ width: '16px', height: '16px', color: '#00ff00' }} />
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#00ff00' }}>
                {calendarConnections.length} Calendar{calendarConnections.length > 1 ? 's' : ''} Connected
              </span>
            </div>
            {calendarConnections.map(connection => (
              <div key={connection.provider} style={{ 
                fontSize: '12px', 
                color: '#fff', 
                opacity: 0.8,
                marginLeft: '24px'
              }}>
                {connection.provider}: Last sync {connection.lastSync ? new Date(connection.lastSync).toLocaleString() : 'Never'}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Input Form */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '24px' }}>
        {/* Chronotype */}
        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: '600', 
            color: '#FFD700', 
            marginBottom: '12px' 
          }}>
            Chronotype (Natural Energy Pattern)
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {[
              { value: 'morning', label: 'Morning Lark', icon: <Sun style={{ width: '16px', height: '16px' }} /> },
              { value: 'mixed', label: 'Mixed Type', icon: <Coffee style={{ width: '16px', height: '16px' }} /> },
              { value: 'evening', label: 'Night Owl', icon: <Moon style={{ width: '16px', height: '16px' }} /> }
            ].map(type => (
              <button
                key={type.value}
                type="button"
                onClick={() => setFormData({...formData, chronotype: type.value})}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: formData.chronotype === type.value ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.2)',
                  background: formData.chronotype === type.value 
                    ? 'rgba(255, 215, 0, 0.2)' 
                    : 'rgba(255, 255, 255, 0.05)',
                  color: formData.chronotype === type.value ? '#FFD700' : '#fff',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  fontWeight: '500'
                }}
              >
                {type.icon}
                <span>{type.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sleep Schedule */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Typical Wake Up Time
            </label>
            <input
              type="time"
              value={formData.wakeUpTime}
              onChange={(e) => setFormData({...formData, wakeUpTime: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            />
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Typical Bed Time
            </label>
            <input
              type="time"
              value={formData.bedTime}
              onChange={(e) => setFormData({...formData, bedTime: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            />
          </div>
        </div>

        {/* Work Schedule */}
        <div>
          <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#FFD700', marginBottom: '12px' }}>
            Work Schedule
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#bbb', marginBottom: '6px' }}>
                Start Time
              </label>
              <input
                type="time"
                value={formData.workSchedule.start}
                onChange={(e) => setFormData({
                  ...formData,
                  workSchedule: {...formData.workSchedule, start: e.target.value}
                })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#fff',
                  fontSize: '13px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#bbb', marginBottom: '6px' }}>
                End Time
              </label>
              <input
                type="time"
                value={formData.workSchedule.end}
                onChange={(e) => setFormData({
                  ...formData,
                  workSchedule: {...formData.workSchedule, end: e.target.value}
                })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#fff',
                  fontSize: '13px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#bbb', marginBottom: '6px' }}>
                Days per Week
              </label>
              <select
                value={formData.workSchedule.daysPerWeek}
                onChange={(e) => setFormData({
                  ...formData,
                  workSchedule: {...formData.workSchedule, daysPerWeek: Number(e.target.value)}
                })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#fff',
                  fontSize: '13px'
                }}
              >
                <option value="3">3 days</option>
                <option value="4">4 days</option>
                <option value="5">5 days</option>
                <option value="6">6 days</option>
                <option value="7">7 days</option>
              </select>
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Workout Time Preference
            </label>
            <select
              value={formData.workoutPreference}
              onChange={(e) => setFormData({...formData, workoutPreference: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            >
              <option value="flexible" style={{ background: '#222', color: '#fff' }}>Flexible</option>
              <option value="morning_only" style={{ background: '#222', color: '#fff' }}>Morning Only</option>
              <option value="afternoon_only" style={{ background: '#222', color: '#fff' }}>Afternoon Only</option>
              <option value="evening_only" style={{ background: '#222', color: '#fff' }}>Evening Only</option>
            </select>
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Current Workout Time
            </label>
            <input
              type="time"
              value={formData.currentWorkoutTime}
              onChange={(e) => setFormData({...formData, currentWorkoutTime: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            />
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Sleep Quality
            </label>
            <select
              value={formData.sleepQuality}
              onChange={(e) => setFormData({...formData, sleepQuality: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            >
              <option value="poor" style={{ background: '#222', color: '#fff' }}>Poor</option>
              <option value="fair" style={{ background: '#222', color: '#fff' }}>Fair</option>
              <option value="good" style={{ background: '#222', color: '#fff' }}>Good</option>
              <option value="excellent" style={{ background: '#222', color: '#fff' }}>Excellent</option>
            </select>
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '500', 
              color: '#ccc', 
              marginBottom: '8px' 
            }}>
              Stress Level
            </label>
            <select
              value={formData.stressLevel}
              onChange={(e) => setFormData({...formData, stressLevel: e.target.value})}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                fontSize: '14px'
              }}
            >
              <option value="low" style={{ background: '#222', color: '#fff' }}>Low</option>
              <option value="moderate" style={{ background: '#222', color: '#fff' }}>Moderate</option>
              <option value="high" style={{ background: '#222', color: '#fff' }}>High</option>
            </select>
          </div>
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '14px', 
            fontWeight: '500', 
            color: '#ccc', 
            marginBottom: '8px' 
          }}>
            Caffeine Intake
          </label>
          <select
            value={formData.caffeineIntake}
            onChange={(e) => setFormData({...formData, caffeineIntake: e.target.value})}
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              color: '#fff',
              fontSize: '14px'
            }}
          >
            <option value="none" style={{ background: '#222', color: '#fff' }}>None</option>
            <option value="low" style={{ background: '#222', color: '#fff' }}>Low (1 cup/day)</option>
            <option value="moderate" style={{ background: '#222', color: '#fff' }}>Moderate (2-3 cups/day)</option>
            <option value="high" style={{ background: '#222', color: '#fff' }}>High (4+ cups/day)</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleOptimize}
        disabled={loading}
        style={{
          width: '100%',
          background: loading ? 'rgba(255, 215, 0, 0.5)' : 'linear-gradient(135deg, #FFD700, #FFA500)',
          color: loading ? '#ccc' : '#222',
          padding: '14px 24px',
          borderRadius: '12px',
          border: 'none',
          fontSize: '16px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s ease',
          marginBottom: '24px'
        }}
      >
        {loading ? 'Optimizing Schedule...' : '🚀 Optimize My Schedule'}
      </button>

      {/* Results */}
      {timing && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Optimal Times */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{
              background: 'rgba(34, 197, 94, 0.2)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center'
            }}>
              <Zap style={{ width: '24px', height: '24px', color: '#22C55E', margin: '0 auto 12px' }} />
              <h5 style={{ fontSize: '14px', fontWeight: '600', color: '#22C55E', margin: '0 0 8px 0' }}>
                Optimal Workout
              </h5>
              <p style={{ fontSize: '24px', fontWeight: '700', color: '#22C55E', margin: 0 }}>
                {timing.optimal_workout_time}
              </p>
            </div>

            <div style={{
              background: 'rgba(251, 191, 36, 0.2)',
              border: '1px solid rgba(251, 191, 36, 0.3)',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center'
            }}>
              <TrendingUp style={{ width: '24px', height: '24px', color: '#FBBF24', margin: '0 auto 12px' }} />
              <h5 style={{ fontSize: '14px', fontWeight: '600', color: '#FBBF24', margin: '0 0 8px 0' }}>
                Energy Peak
              </h5>
              <p style={{ fontSize: '24px', fontWeight: '700', color: '#FBBF24', margin: 0 }}>
                {timing.energy_peak}
              </p>
            </div>

            <div style={{
              background: 'rgba(147, 51, 234, 0.2)',
              border: '1px solid rgba(147, 51, 234, 0.3)',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center'
            }}>
              <Clock style={{ width: '24px', height: '24px', color: '#9333EA', margin: '0 auto 12px' }} />
              <h5 style={{ fontSize: '14px', fontWeight: '600', color: '#9333EA', margin: '0 0 8px 0' }}>
                Recovery Window
              </h5>
              <p style={{ fontSize: '24px', fontWeight: '700', color: '#9333EA', margin: 0 }}>
                {timing.recovery_window}
              </p>
            </div>
          </div>

          {/* Sleep Schedule */}
          <div style={{
            background: 'rgba(99, 102, 241, 0.2)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#6366F1', marginBottom: '16px' }}>
              Optimized Sleep Schedule
            </h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#6366F1' }}>
                  {timing.sleep_schedule.bedtime}
                </div>
                <div style={{ fontSize: '12px', color: '#6366F1', opacity: 0.8 }}>Bedtime</div>
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#6366F1' }}>
                  {timing.sleep_schedule.wake_time}
                </div>
                <div style={{ fontSize: '12px', color: '#6366F1', opacity: 0.8 }}>Wake Time</div>
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#6366F1' }}>
                  {timing.sleep_schedule.duration}
                </div>
                <div style={{ fontSize: '12px', color: '#6366F1', opacity: 0.8 }}>Duration</div>
              </div>
            </div>
          </div>

          {/* Meal Timing */}
          <div>
            <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#FFD700', marginBottom: '16px' }}>
              🍽️ Optimized Meal Timing
            </h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
              {timing.meal_timing.map((meal, index) => (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                  padding: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#fff' }}>{meal.meal}</div>
                    <div style={{ fontSize: '12px', color: '#bbb' }}>{meal.purpose}</div>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#FFD700' }}>{meal.time}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Schedule */}
          <div>
            <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#FFD700', marginBottom: '16px' }}>
              📅 Weekly Training Schedule
            </h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {timing.weekly_schedule.map((day, index) => (
                <div key={index} style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  padding: '20px'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: '12px' 
                  }}>
                    <h6 style={{ fontSize: '16px', fontWeight: '600', color: '#fff', margin: 0 }}>
                      {day.day}
                    </h6>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                        textTransform: 'capitalize',
                        background: day.intensity === 'high' ? 'rgba(239, 68, 68, 0.2)' : 
                                   day.intensity === 'moderate' ? 'rgba(251, 191, 36, 0.2)' : 'rgba(34, 197, 94, 0.2)',
                        color: day.intensity === 'high' ? '#EF4444' : 
                               day.intensity === 'moderate' ? '#FBBF24' : '#22C55E',
                        border: `1px solid ${day.intensity === 'high' ? 'rgba(239, 68, 68, 0.3)' : 
                                day.intensity === 'moderate' ? 'rgba(251, 191, 36, 0.3)' : 'rgba(34, 197, 94, 0.3)'}`
                      }}>
                        {day.intensity} intensity
                      </span>
                      <span style={{ fontSize: '16px', fontWeight: '700', color: '#FFD700' }}>
                        {day.workout_time}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: '14px', color: '#ccc', marginBottom: '8px' }}>
                    <strong style={{ color: '#FFD700' }}>Type:</strong> {day.type}
                  </div>
                  <div style={{ fontSize: '13px', color: '#bbb', lineHeight: '1.4' }}>{day.rationale}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Chronotype Insights */}
          <div style={{
            background: 'rgba(59, 130, 246, 0.2)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              {getChronotypeIcon(formData.chronotype)}
              <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#3B82F6' }}>
                🧬 Chronotype Insights
              </h5>
            </div>
            <ul style={{ 
              listStyleType: 'none', 
              padding: 0, 
              margin: 0, 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '8px' 
            }}>
              {timing.chronotype_insights.map((insight, index) => (
                <li key={index} style={{ 
                  fontSize: '14px', 
                  color: '#3B82F6',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px'
                }}>
                  <span style={{ color: '#FFD700', fontSize: '12px' }}>•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </div>

          {/* Optimization Tips */}
          <div style={{
            background: 'rgba(107, 114, 128, 0.2)',
            border: '1px solid rgba(107, 114, 128, 0.3)',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Info style={{ width: '20px', height: '20px', color: '#6B7280' }} />
              <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#6B7280' }}>
                💡 Optimization Tips
              </h5>
            </div>
            <ul style={{ 
              listStyleType: 'none', 
              padding: 0, 
              margin: 0, 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '8px' 
            }}>
              {timing.optimization_tips.map((tip, index) => (
                <li key={index} style={{ 
                  fontSize: '14px', 
                  color: '#6B7280',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px'
                }}>
                  <span style={{ color: '#FFD700', fontSize: '12px' }}>💡</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarIntegration;
