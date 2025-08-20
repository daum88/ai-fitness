import React, { useState, useEffect, useRef } from 'react';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import { theme } from '../../config/theme';
import { Link } from 'react-router-dom';
import { Send, Bot, User, ArrowLeft } from 'lucide-react';
import { apiService } from '../../services/api';
import { firebaseApi } from '../../services/firebaseApi';

// Intelligent fallback response generator (used when backend API is temporarily unavailable)
const generateIntelligentFallback = (message: string, userProfile: any) => {
  // Common exercise and workout phrases to detect
  const exerciseKeywords = [
    'squat', 'deadlift', 'bench press', 'push-up', 'pull-up', 
    'lunge', 'plank', 'burpee', 'curl', 'press', 'row'
  ];
  
  const workoutKeywords = [
    'workout', 'routine', 'plan', 'training', 'program',
    'schedule', 'regimen', 'exercise plan'
  ];
  
  // Detect any exercise or workout mentions
  const detectedExercises = exerciseKeywords
    .filter(ex => message.toLowerCase().includes(ex))
    .map(ex => ({ name: ex, type: 'strength', difficulty: 'intermediate' }));
  
  const detectedWorkouts = workoutKeywords
    .filter(w => message.toLowerCase().includes(w))
    .map(w => ({ name: `${w} plan`, type: 'custom' }));
  
  // Generate intelligent fallback response (not fake AI, but helpful guidance)
  let responseText = '';
  
  if (message.toLowerCase().includes('hello') || message.toLowerCase().includes('hi')) {
    responseText = `Hello! I'm currently having connectivity issues but I'm here to help. ${userProfile?.name ? `${userProfile.name}, ` : ''}you can still browse the exercise library and log workouts while I reconnect.`;
  } 
  else if (message.toLowerCase().includes('workout') || message.toLowerCase().includes('exercise')) {
    responseText = 'I\'m temporarily offline, but you can access pre-built workout plans in the Fitness section. For personalized recommendations, I\'ll be back online shortly!';
  }
  else if (message.toLowerCase().includes('diet') || message.toLowerCase().includes('nutrition')) {
    responseText = 'While I reconnect, you can log meals in the Nutrition section. For personalized nutrition advice, please try again in a moment.';
  }
  else if (message.toLowerCase().includes('sleep') || message.toLowerCase().includes('recovery')) {
    responseText = 'I\'m having connection issues, but here\'s a quick tip: 7-9 hours of sleep is crucial for recovery. Check the Wellness section for more recovery tools.';
  }
  else {
    responseText = "I'm temporarily offline but reconnecting. You can still use the app's other features while I get back online. Please try your question again in a moment!";
  }
  
  return {
    message: responseText,
    detectedExercises,
    detectedWorkouts
  };
};

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  detectedExercises?: any[];
  detectedWorkouts?: any[];
}

const AIChat: React.FC = () => {
  const { user, userProfile } = useFirebaseAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFirstMessage, setIsFirstMessage] = useState(true);
  const [workoutPlans, setWorkoutPlans] = useState<any[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<any[]>([]);
  const [sleepEntries, setSleepEntries] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Welcome message
    const welcomeMessage: Message = {
      id: 'welcome',
      text: userProfile?.name 
        ? `Hi ${userProfile.name}! I'm your AI fitness coach. I have access to your profile information and workout plans and can help you with personalized fitness advice, workout recommendations, plan modifications, nutrition guidance, and answer any fitness-related questions. What would you like to know?`
        : `Hi there! I'm your AI fitness coach. While I don't have access to your profile information yet, I can still help you with general fitness advice, workout recommendations, nutrition guidance, and answer any fitness-related questions. For personalized advice, consider logging in with Google and completing your profile. What would you like to know?`,
      isUser: false,
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);

    // Load workout plans if user is logged in
    if (user) {
      loadWorkoutPlans();
      loadRecentData();
    }
  }, [user]);

  const loadWorkoutPlans = async () => {
    try {
      if (!user) return;
      const plans = await firebaseApi.getUserWorkoutPlans(user.uid);
      setWorkoutPlans(plans);
      console.log('💬 AI Chat loaded workout plans:', plans.length);
    } catch (error) {
      console.error('Failed to load workout plans for AI chat:', error);
    }
  };

  const loadRecentData = async () => {
    try {
      if (!user) return;
      
      // Load workout logs from Firebase
      const logs = await firebaseApi.getRecentWorkouts(user.uid);
      setWorkoutLogs(logs);
      
      // Load sleep entries from Firebase  
      const sleep = await firebaseApi.getSleepEntries(user.uid);
      setSleepEntries(sleep);
      
      console.log('💬 AI Chat loaded recent data - Workouts:', logs.length, 'Sleep entries:', sleep.length);
    } catch (error) {
      console.error('Failed to load recent data for AI chat:', error);
    }
  };  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // For the first message, include additional context about the user's profile (if available)
      let messageToSend = inputText;
      if (isFirstMessage) {
        if (user && userProfile?.name) {
          // User is logged in - include profile context and detailed workout plans
          const workoutPlansContext = workoutPlans.length > 0 
            ? `\n\nCurrent Workout Plans:\n${workoutPlans.map(plan => {
                const planDetails = [
                  `- "${plan.name}": ${plan.description}`,
                  `  - ${plan.daysPerWeek || plan.days_per_week || 'Unknown'} days per week`,
                  `  - Scheduled days: ${plan.scheduledDays ? plan.scheduledDays.join(', ') : 'Not set'}`,
                  `  - Difficulty: ${plan.difficulty || 'Not specified'}`,
                  `  - Duration: ${plan.duration || 'Not specified'} minutes`
                ];
                
                if (plan.days && plan.days.length > 0) {
                  planDetails.push(`  - Workout days: ${plan.days.map((day: any) => day.name).join(', ')}`);
                  planDetails.push(`  - Total exercises: ${plan.days.reduce((total: number, day: any) => total + (day.exercises?.length || 0), 0)}`);
                }
                
                return planDetails.join('\n');
              }).join('\n')}`
            : '\nNo current workout plans.';

          // Add recent workout logs context
          const recentWorkoutsContext = workoutLogs.length > 0
            ? `\n\nRecent Workout History (Last ${workoutLogs.length} sessions):\n${workoutLogs.map(log => {
                return `- ${new Date(log.date).toLocaleDateString()}: ${log.plan_name || 'Custom Workout'} (${log.duration_minutes || 0} min, ${log.exercises_count || 0} exercises)`;
              }).join('\n')}`
            : '\nNo recent workout history.';

          // Add recent sleep data context
          const sleepContext = sleepEntries.length > 0
            ? `\n\nRecent Sleep Data (Last ${sleepEntries.length} entries):\n${sleepEntries.map(entry => {
                return `- ${new Date(entry.date).toLocaleDateString()}: ${entry.hours || 0}h sleep, Quality: ${entry.quality || 0}/10${entry.notes ? `, Notes: ${entry.notes}` : ''}`;
              }).join('\n')}`
            : '\nNo recent sleep data.';
            
          messageToSend = `[First interaction - User Profile Context: Name: ${userProfile?.name || 'Not set'}, Age: ${userProfile?.profile?.age || 'Not set'}, Fitness Level: ${userProfile?.profile?.fitnessLevel || 'Not set'}, Goal: ${userProfile?.profile?.primaryGoal || 'Not set'}, Height: ${userProfile?.profile?.height || 'Not set'}cm, Weight: ${userProfile?.profile?.weight || 'Not set'}kg${workoutPlansContext}${recentWorkoutsContext}${sleepContext}

IMPORTANT: When discussing workouts or exercises, focus on the user's specific plans and goals. Use their recent workout and sleep data to provide personalized insights. Do NOT list large numbers of exercises from the database. Keep responses personalized and concise.] User's message: ${inputText}`;
        } else {
          // User is not logged in - indicate this to the AI
          messageToSend = `[First interaction - Anonymous User: No profile data available, provide general fitness advice] User's message: ${inputText}`;
        }
        setIsFirstMessage(false);
      }

      // Make API call to backend AI chat endpoint
      console.log('🤖 Making AI chat API call to backend...');
      console.log('👤 User profile data:', userProfile);
      console.log('📋 Workout plans:', workoutPlans);
      console.log('💤 Sleep entries:', sleepEntries);
      
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          message: messageToSend,
          user: user ? {
            id: user.uid,
            name: userProfile?.name || user.displayName,
            email: user.email,
            age: userProfile?.profile?.age,
            fitness_level: userProfile?.profile?.fitnessLevel,
            primary_goal: userProfile?.profile?.primaryGoal,
            height: userProfile?.profile?.height,
            weight: userProfile?.profile?.weight
          } : null,
          context: {
            workoutPlans: workoutPlans,
            recentWorkouts: workoutLogs,
            sleepEntries: sleepEntries,
            isFirstMessage: isFirstMessage
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ AI chat response received:', data);
        
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.message || data.response || 'I received your message but had trouble generating a response.',
          isUser: false,
          timestamp: new Date(),
          detectedExercises: data.detectedExercises || [],
          detectedWorkouts: data.detectedWorkouts || []
        };

        setMessages(prev => [...prev, aiMessage]);
      } else {
        // Fallback to intelligent offline response if API call fails
        console.log('⚠️ API call failed, using intelligent fallback response');
        const fallbackResponse = generateIntelligentFallback(inputText, userProfile);
        
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: fallbackResponse.message,
          isUser: false,
          timestamp: new Date(),
          detectedExercises: fallbackResponse.detectedExercises || [],
          detectedWorkouts: fallbackResponse.detectedWorkouts || []
        };

        setMessages(prev => [...prev, aiMessage]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatMessageText = (text: string) => {
    // Split by double newlines for paragraphs
    const paragraphs = text.split('\n\n');
    
    return paragraphs.map((paragraph, index) => {
      // Check if it's a list (starts with numbers or bullets)
      if (paragraph.includes('\n') && (paragraph.match(/^\d+\./m) || paragraph.match(/^[-*•]/m))) {
        const lines = paragraph.split('\n');
        const title = lines[0];
        const items = lines.slice(1);
        
        return (
          <div key={index} style={{ marginBottom: index < paragraphs.length - 1 ? '16px' : '0' }}>
            {title && (
              <div style={{ fontWeight: '600', marginBottom: '8px', color: '#FFD700' }}>
                {title}
              </div>
            )}
            <ul style={{ margin: '0', paddingLeft: '16px', listStyleType: 'disc' }}>
              {items.filter(item => item.trim()).map((item, itemIndex) => (
                <li key={itemIndex} style={{ marginBottom: '4px', lineHeight: '1.4' }}>
                  {item.replace(/^[-*•]\s*/, '').replace(/^\d+\.\s*/, '')}
                </li>
              ))}
            </ul>
          </div>
        );
      }
      
      // Check if it's a heading (starts with **)
      if (paragraph.includes('**')) {
        const parts = paragraph.split(/(\*\*[^*]+\*\*)/g);
        return (
          <div key={index} style={{ marginBottom: index < paragraphs.length - 1 ? '12px' : '0' }}>
            {parts.map((part, partIndex) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return (
                  <span key={partIndex} style={{ fontWeight: '600', color: '#FFD700' }}>
                    {part.slice(2, -2)}
                  </span>
                );
              }
              return <span key={partIndex}>{part}</span>;
            })}
          </div>
        );
      }
      
      // Regular paragraph
      return (
        <div key={index} style={{ 
          marginBottom: index < paragraphs.length - 1 ? '12px' : '0',
          lineHeight: '1.6'
        }}>
          {paragraph}
        </div>
      );
    });
  };

  const handleAddToFavorites = async (exercise: any) => {
    try {
      // TODO: Implement favorites in Firebase
      alert(`✅ Added "${exercise.name}" to your favorites! (Feature coming soon)`);
    } catch (error) {
      console.error('Error adding to favorites:', error);
      alert('Failed to add exercise to favorites. Please try again.');
    }
  };

  const handleImportWorkout = async (workout: any) => {
    try {
      if (!user) {
        alert('Please log in to import workouts');
        return;
      }
      
      // Convert workout to Firebase workout plan format
      const workoutPlan = {
        name: workout.name || 'Imported Workout',
        description: workout.description || 'Imported from AI Chat',
        exercises: workout.exercises || [],
        difficulty: 'intermediate',
        estimatedDuration: 45,
        isPublic: false
      };
      
      await firebaseApi.createWorkoutPlan(user.uid, workoutPlan);
      alert(`✅ Imported workout "${workoutPlan.name}" to your workouts!`);
    } catch (error) {
      console.error('Error importing workout:', error);
      alert('Failed to import workout. Please try again.');
    }
  };

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)', 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '24px',
        margin: '20px',
        marginBottom: '20px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
      }}>
        <Link 
          to="/dashboard"
          style={{
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '12px',
            color: '#FFD700',
            cursor: 'pointer',
            padding: '8px',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.borderColor = '#FFD700';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.4)';
          }}
        >
          <ArrowLeft size={24} />
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)',
            borderRadius: '12px',
            padding: '12px',
            border: '1px solid #FFD70033'
          }}>
            <Bot size={24} color="#FFD700" />
          </div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
          }}>
            AI Fitness Coach
          </h1>
        </div>
      </div>      {/* Messages Container */}
      <div style={{
        flex: 1,
        padding: '20px',
        paddingBottom: '180px', // Increased to account for both input area and MenuBar
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 160px)'
      }}>
        {messages.map((message) => (
          <div
            key={message.id}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              marginBottom: '20px',
              flexDirection: message.isUser ? 'row-reverse' : 'row'
            }}
          >
            {/* Avatar */}
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: message.isUser ? theme.accent : '#333',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {message.isUser ? (
                <User size={20} color="#000" />
              ) : (
                <Bot size={20} color={theme.accent} />
              )}
            </div>

            {/* Message Bubble */}
            <div style={{
              maxWidth: message.isUser ? '70%' : '85%',
              background: message.isUser ? theme.accent : '#222',
              color: message.isUser ? '#000' : '#fff',
              padding: '16px 20px',
              borderRadius: '16px',
              borderTopLeftRadius: message.isUser ? '16px' : '4px',
              borderTopRightRadius: message.isUser ? '4px' : '16px',
              lineHeight: '1.5'
            }}>
              <div style={{ marginBottom: '8px' }}>
                {message.isUser ? message.text : formatMessageText(message.text)}
              </div>
              
              {/* Detected Exercises */}
              {!message.isUser && message.detectedExercises && message.detectedExercises.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: theme.accent, marginBottom: '8px' }}>
                    🏋️ Exercises mentioned:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {message.detectedExercises.map((exercise, index) => (
                      <div key={index} style={{
                        background: '#333',
                        padding: '8px 12px',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px'
                      }}>
                        <span style={{ color: '#fff' }}>{exercise.name}</span>
                        <button
                          onClick={() => handleAddToFavorites(exercise)}
                          style={{
                            background: theme.accent,
                            color: '#000',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '4px 8px',
                            fontSize: '11px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                          title="Add to favorites"
                        >
                          ⭐ Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Detected Workouts */}
              {!message.isUser && message.detectedWorkouts && message.detectedWorkouts.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: theme.accent, marginBottom: '8px' }}>
                    📋 Workouts suggested:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {message.detectedWorkouts.map((workout, index) => (
                      <div key={index} style={{
                        background: '#333',
                        padding: '12px',
                        borderRadius: '12px',
                        border: `1px solid ${theme.accent}20`
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <div>
                            <div style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>
                              {workout.name}
                            </div>
                            <div style={{ color: '#aaa', fontSize: '12px' }}>
                              {workout.exercises.length} exercises
                            </div>
                          </div>
                          <button
                            onClick={() => handleImportWorkout(workout)}
                            style={{
                              background: theme.accent,
                              color: '#000',
                              border: 'none',
                              borderRadius: '8px',
                              padding: '8px 12px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            📥 Import
                          </button>
                        </div>
                        <div style={{ fontSize: '11px', color: '#888' }}>
                          {workout.exercises.map((ex: any) => ex.name).join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div style={{
                fontSize: '12px',
                opacity: 0.7,
                textAlign: message.isUser ? 'right' : 'left'
              }}>
                {formatTime(message.timestamp)}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: '#333',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Bot size={20} color={theme.accent} />
            </div>
            <div style={{
              background: '#222',
              padding: '12px 16px',
              borderRadius: '16px',
              borderTopLeftRadius: '4px'
            }}>
              <div style={{
                display: 'flex',
                gap: '4px',
                alignItems: 'center'
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: theme.accent,
                  animation: 'pulse 1.5s infinite'
                }} />
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: theme.accent,
                  animation: 'pulse 1.5s infinite 0.3s'
                }} />
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: theme.accent,
                  animation: 'pulse 1.5s infinite 0.6s'
                }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{
        position: 'fixed',
        bottom: '80px', // Moved up to account for MenuBar height
        left: 0,
        right: 0,
        background: '#111',
        borderTop: `1px solid #333`,
        padding: '20px',
        zIndex: 50 // Lower than MenuBar (100)
      }}>
        <div style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-end',
          maxWidth: '800px',
          margin: '0 auto'
        }}>
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything about fitness, nutrition, or workouts..."
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '24px',
              border: 'none',
              background: '#222',
              color: '#fff',
              fontSize: '16px',
              outline: 'none',
              resize: 'none',
              minHeight: '48px'
            }}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || isLoading}
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              border: 'none',
              background: inputText.trim() && !isLoading ? theme.accent : '#333',
              color: inputText.trim() && !isLoading ? '#000' : '#666',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: inputText.trim() && !isLoading ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s'
            }}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
