import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Square, RotateCcw, Eye, AlertTriangle, CheckCircle, Target, Activity } from 'lucide-react';
import { theme } from '../../config/theme';

interface RepCount {
  count: number;
  phase: 'up' | 'down' | 'hold';
  isValid: boolean;
}

interface FormFeedback {
  overall: 'excellent' | 'good' | 'needs_improvement' | 'poor';
  score: number;
  issues: string[];
  suggestions: string[];
}

interface ExerciseConfig {
  name: string;
  type: 'upper_body' | 'lower_body' | 'full_body' | 'core';
  description: string;
  instructions: string[];
  commonMistakes: string[];
}

const EXERCISE_CONFIGS: Record<string, ExerciseConfig> = {
  'push-ups': {
    name: 'Push-ups',
    type: 'upper_body',
    description: 'A classic upper body exercise targeting chest, shoulders, and triceps',
    instructions: [
      'Start in plank position with hands slightly wider than shoulders',
      'Keep your body in a straight line from head to heels',
      'Lower your chest to just above the ground',
      'Push back up to starting position',
      'Keep core engaged throughout the movement'
    ],
    commonMistakes: [
      'Sagging hips or raised hips',
      'Not going low enough',
      'Flaring elbows too wide',
      'Moving too fast without control'
    ]
  },
  'squats': {
    name: 'Squats',
    type: 'lower_body',
    description: 'A fundamental lower body exercise targeting quads, glutes, and hamstrings',
    instructions: [
      'Stand with feet shoulder-width apart',
      'Keep chest up and core engaged',
      'Lower down as if sitting back into a chair',
      'Go down until thighs are parallel to ground',
      'Drive through heels to return to starting position'
    ],
    commonMistakes: [
      'Knees caving inward',
      'Not going deep enough',
      'Weight on toes instead of heels',
      'Rounding the back'
    ]
  },
  'lunges': {
    name: 'Lunges',
    type: 'lower_body',
    description: 'Single-leg exercise for balanced lower body development',
    instructions: [
      'Start standing with feet hip-width apart',
      'Step forward with one leg',
      'Lower until both knees are at 90-degree angles',
      'Keep front knee over ankle',
      'Push back to starting position'
    ],
    commonMistakes: [
      'Front knee going past toes',
      'Leaning too far forward',
      'Not lowering enough',
      'Poor balance and stability'
    ]
  },
  'planks': {
    name: 'Planks',
    type: 'core',
    description: 'Isometric core exercise for stability and strength',
    instructions: [
      'Start in push-up position on forearms',
      'Keep body in straight line',
      'Engage core muscles',
      'Hold position while breathing normally',
      'Avoid sagging or piking hips'
    ],
    commonMistakes: [
      'Sagging hips',
      'Raising hips too high',
      'Holding breath',
      'Not engaging core properly'
    ]
  }
};

const AIFormCoachDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string>('push-ups');
  const [repCount, setRepCount] = useState<RepCount>({
    count: 0,
    phase: 'up',
    isValid: true
  });
  const [currentFeedback, setCurrentFeedback] = useState<FormFeedback | null>(null);
  const [sessionStats, setSessionStats] = useState({
    totalReps: 0,
    goodReps: 0,
    averageScore: 0,
    duration: 0
  });
  const [startTime, setStartTime] = useState<number | null>(null);
  const [demoMode, setDemoMode] = useState(false); // No demo mode

  // Real analysis only - no simulation
  useEffect(() => {
    // Demo simulation removed - requires real camera and AI analysis
    if (isRecording && !demoMode) {
      // Real form analysis would go here
      console.log('Real form analysis required - no simulation available');
    }
  }, [isRecording, demoMode, selectedExercise]);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      console.log('📹 Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
      
      setIsRecording(true);
      setStartTime(Date.now());
      setDemoMode(false); // Real camera mode
      console.log('✅ Camera started');
    } catch (error) {
      console.error('❌ Error starting camera:', error);
      // Fallback to demo mode
      setIsRecording(true);
      setStartTime(Date.now());
      setDemoMode(false); // No demo mode - real analysis required
    }
  }, []);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsRecording(false);
    setStartTime(null);
    setDemoMode(false); // No demo mode - real analysis required
    console.log('📹 Camera stopped');
  }, []);

  // Update session duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRecording && startTime) {
      interval = setInterval(() => {
        setSessionStats(prev => ({
          ...prev,
          duration: (Date.now() - startTime) / 1000
        }));
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, startTime]);

  // Reset session
  const resetSession = () => {
    setRepCount({ count: 0, phase: 'up', isValid: true });
    setSessionStats({ totalReps: 0, goodReps: 0, averageScore: 0, duration: 0 });
    setCurrentFeedback(null);
  };

  const exerciseConfig = EXERCISE_CONFIGS[selectedExercise];

  return (
    <div style={{
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      minHeight: '100vh',
      color: '#ffffff',
      padding: '20px',
      paddingBottom: '100px'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
        }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '800',
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 16px 0'
          }}>
            🤖 AI Form Coach
          </h1>
          <p style={{ color: '#bbb', margin: 0 }}>
            Real-time form analysis and rep counting with AI-powered feedback
          </p>
          {demoMode && isRecording && (
            <div style={{
              marginTop: '12px',
              padding: '8px 16px',
              background: 'rgba(255, 165, 0, 0.2)',
              border: '1px solid rgba(255, 165, 0, 0.3)',
              borderRadius: '12px',
              fontSize: '14px',
              color: '#ffaa00'
            }}>
              ❌ Real Analysis Required: Camera available but AI analysis not implemented
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px' }}>
          {/* Main Content Area */}
          <div>
            {/* Exercise Selection */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <label style={{
                display: 'block',
                marginBottom: '12px',
                fontSize: '16px',
                fontWeight: '600',
                color: theme.accent
              }}>
                Select Exercise
              </label>
              <select
                value={selectedExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  color: '#ffffff',
                  fontSize: '14px'
                }}
              >
                {Object.entries(EXERCISE_CONFIGS).map(([key, config]) => (
                  <option key={key} value={key} style={{ background: '#1a1a1a' }}>
                    {config.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Video/Demo Container */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{
                position: 'relative',
                borderRadius: '16px',
                overflow: 'hidden',
                marginBottom: '24px',
                background: demoMode ? 'linear-gradient(45deg, #1a1a1a, #2a2a2a)' : '#000',
                aspectRatio: '4/3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {!demoMode && (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                )}
                
                {demoMode && (
                  <div style={{
                    textAlign: 'center',
                    color: '#bbb'
                  }}>
                    <Activity size={48} style={{ marginBottom: '16px', color: theme.accent }} />
                    <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>
                      AI Form Analysis Demo
                    </div>
                    <div style={{ fontSize: '14px' }}>
                      {isRecording ? 'Analyzing your form...' : 'Click Start Analysis to begin'}
                    </div>
                  </div>
                )}
                
                {/* Overlay with rep count */}
                {isRecording && (
                  <div style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    background: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    border: '1px solid rgba(255, 215, 0, 0.3)'
                  }}>
                    <div style={{
                      fontSize: '24px',
                      fontWeight: '800',
                      color: theme.accent,
                      marginBottom: '4px'
                    }}>
                      {selectedExercise === 'planks' ? 
                        `${Math.floor(sessionStats.duration)}s` : 
                        `${repCount.count} reps`
                      }
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: '#bbb',
                      textTransform: 'uppercase'
                    }}>
                      {selectedExercise === 'planks' ? 'holding' : repCount.phase}
                    </div>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div style={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'center'
              }}>
                {!isRecording ? (
                  <button
                    onClick={startCamera}
                    style={{
                      background: 'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)',
                      color: '#000',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '25px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Camera size={20} />
                    Start Analysis
                  </button>
                ) : (
                  <>
                    <button
                      onClick={stopCamera}
                      style={{
                        background: 'linear-gradient(135deg, #ff4444 0%, #cc0000 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: '25px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <Square size={20} />
                      Stop
                    </button>
                    <button
                      onClick={resetSession}
                      style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        color: '#ffffff',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        padding: '12px 24px',
                        borderRadius: '25px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <RotateCcw size={20} />
                      Reset
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Side Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Exercise Info */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                color: theme.accent,
                fontSize: '18px',
                fontWeight: '700',
                marginBottom: '12px',
                margin: 0
              }}>
                📋 {exerciseConfig.name}
              </h3>
              
              <p style={{
                color: '#bbb',
                fontSize: '14px',
                marginBottom: '16px',
                lineHeight: '1.4'
              }}>
                {exerciseConfig.description}
              </p>

              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ color: '#00ff88', fontSize: '14px', margin: '0 0 8px 0' }}>
                  Instructions:
                </h4>
                {exerciseConfig.instructions.map((instruction, index) => (
                  <div key={index} style={{
                    fontSize: '12px',
                    color: '#ccc',
                    marginBottom: '4px',
                    paddingLeft: '16px',
                    position: 'relative'
                  }}>
                    <span style={{
                      position: 'absolute',
                      left: 0,
                      color: '#00ff88'
                    }}>{index + 1}.</span>
                    {instruction}
                  </div>
                ))}
              </div>

              <div>
                <h4 style={{ color: '#ff9500', fontSize: '14px', margin: '0 0 8px 0' }}>
                  Common Mistakes:
                </h4>
                {exerciseConfig.commonMistakes.map((mistake, index) => (
                  <div key={index} style={{
                    fontSize: '12px',
                    color: '#ffaa88',
                    marginBottom: '4px',
                    paddingLeft: '16px',
                    position: 'relative'
                  }}>
                    <span style={{
                      position: 'absolute',
                      left: 0,
                      color: '#ff9500'
                    }}>•</span>
                    {mistake}
                  </div>
                ))}
              </div>
            </div>

            {/* Real-time Feedback */}
            {currentFeedback && isRecording && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${
                  currentFeedback.overall === 'excellent' ? '#00ff88' :
                  currentFeedback.overall === 'good' ? '#FFD700' :
                  currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                }`,
                borderRadius: '16px',
                padding: '20px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px'
                }}>
                  {currentFeedback.overall === 'excellent' ? (
                    <CheckCircle size={20} color="#00ff88" />
                  ) : currentFeedback.overall === 'good' ? (
                    <Target size={20} color="#FFD700" />
                  ) : (
                    <AlertTriangle size={20} color="#ff9500" />
                  )}
                  <h3 style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: '700',
                    color: currentFeedback.overall === 'excellent' ? '#00ff88' :
                           currentFeedback.overall === 'good' ? '#FFD700' :
                           currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                  }}>
                    Form Score: {Math.round(currentFeedback.score)}%
                  </h3>
                </div>

                {currentFeedback.issues.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ color: '#ff9500', fontSize: '14px', margin: '0 0 8px 0' }}>
                      Areas to Improve:
                    </h4>
                    {currentFeedback.issues.map((issue, index) => (
                      <div key={index} style={{
                        fontSize: '12px',
                        color: '#ffaa88',
                        marginBottom: '4px',
                        paddingLeft: '16px',
                        position: 'relative'
                      }}>
                        <span style={{
                          position: 'absolute',
                          left: 0,
                          color: '#ff9500'
                        }}>•</span>
                        {issue}
                      </div>
                    ))}
                  </div>
                )}

                {currentFeedback.suggestions.length > 0 && (
                  <div>
                    <h4 style={{ color: '#00ff88', fontSize: '14px', margin: '0 0 8px 0' }}>
                      Keep It Up:
                    </h4>
                    {currentFeedback.suggestions.map((suggestion, index) => (
                      <div key={index} style={{
                        fontSize: '12px',
                        color: '#88ffaa',
                        marginBottom: '4px',
                        paddingLeft: '16px',
                        position: 'relative'
                      }}>
                        <span style={{
                          position: 'absolute',
                          left: 0,
                          color: '#00ff88'
                        }}>•</span>
                        {suggestion}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Session Stats */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                color: theme.accent,
                fontSize: '16px',
                fontWeight: '700',
                marginBottom: '16px',
                margin: 0
              }}>
                📊 Session Stats
              </h3>
              
              <div style={{ display: 'grid', gap: '12px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>
                    {selectedExercise === 'planks' ? 'Duration:' : 'Total Reps:'}
                  </span>
                  <span style={{ color: '#fff', fontWeight: '600' }}>
                    {selectedExercise === 'planks' ? 
                      `${Math.floor(sessionStats.duration)}s` : 
                      sessionStats.totalReps
                    }
                  </span>
                </div>
                
                {selectedExercise !== 'planks' && (
                  <>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ color: '#bbb', fontSize: '14px' }}>Good Form:</span>
                      <span style={{ color: '#00ff88', fontWeight: '600' }}>{sessionStats.goodReps}</span>
                    </div>
                    
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ color: '#bbb', fontSize: '14px' }}>Accuracy:</span>
                      <span style={{ color: theme.accent, fontWeight: '600' }}>
                        {sessionStats.totalReps > 0 ? 
                          Math.round((sessionStats.goodReps / sessionStats.totalReps) * 100) : 0}%
                      </span>
                    </div>
                  </>
                )}
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Time:</span>
                  <span style={{ color: '#fff', fontWeight: '600' }}>
                    {Math.floor(sessionStats.duration / 60)}:{String(Math.floor(sessionStats.duration % 60)).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIFormCoachDemo;
