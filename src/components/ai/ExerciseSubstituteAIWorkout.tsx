import React, { useState } from 'react';
import { RefreshCw, Zap, AlertTriangle } from 'lucide-react';
import { apiService } from '../../services/api';

interface ExerciseSubstituteAIProps {
  currentExercise: {
    name: string;
    sets: number;
    reps: number;
    weight: number;
  };
  onSubstituteSelected: (substitute: any) => void;
}

const ExerciseSubstituteAI: React.FC<ExerciseSubstituteAIProps> = ({ 
  currentExercise, 
  onSubstituteSelected 
}) => {
  const [substitutes, setSubstitutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('Equipment busy');
  const [showSubstitutes, setShowSubstitutes] = useState(false);

  const reasons = [
    'Equipment busy',
    'Equipment unavailable', 
    'Injury/limitation',
    'Different difficulty',
    'Home workout',
    'No gym access'
  ];

  const generateSubstitutes = async () => {
    setLoading(true);
    try {
      // Use AI to generate exercise substitutes
      const prompt = `Suggest 3 alternative exercises for "${currentExercise.name}" because: ${reason}
      
Current exercise: ${currentExercise.name}
Sets: ${currentExercise.sets}
Reps: ${currentExercise.reps}
Weight: ${currentExercise.weight}kg

Provide alternatives that work the same muscle groups with similar intensity. Consider equipment availability and the specified reason.

Respond in JSON format:
{
  "substitutes": [
    {
      "name": "Alternative Exercise Name",
      "reason": "Why this is a good substitute",
      "adjustments": {
        "sets": 3,
        "reps": 12,
        "weight_note": "Bodyweight or adjust as needed"
      },
      "equipment": "Equipment needed",
      "difficulty": "Same/Easier/Harder"
    }
  ]
}`;

      const response = await apiService.generateWorkoutPlan({
        prompt: prompt,
        exerciseName: currentExercise.name,
        reason: reason
      });

      // Parse the AI response
      let parsedResponse;
      try {
        parsedResponse = JSON.parse(response.plan || response);
      } catch (e) {
        // Fallback if JSON parsing fails
        parsedResponse = {
          substitutes: [
            {
              name: "Push-ups",
              reason: "Bodyweight alternative targeting chest, shoulders, triceps",
              adjustments: {
                sets: currentExercise.sets,
                reps: Math.max(currentExercise.reps, 10),
                weight_note: "Bodyweight"
              },
              equipment: "None",
              difficulty: "Adjustable"
            },
            {
              name: "Resistance Band Exercise",
              reason: "Portable alternative with variable resistance",
              adjustments: {
                sets: currentExercise.sets,
                reps: currentExercise.reps + 2,
                weight_note: "Use band resistance"
              },
              equipment: "Resistance band",
              difficulty: "Similar"
            },
            {
              name: "Dumbbell Alternative",
              reason: "Similar movement pattern with different equipment",
              adjustments: {
                sets: currentExercise.sets,
                reps: currentExercise.reps,
                weight_note: "Adjust weight accordingly"
              },
              equipment: "Dumbbells",
              difficulty: "Same"
            }
          ]
        };
      }

      setSubstitutes(parsedResponse.substitutes || []);
      setShowSubstitutes(true);
    } catch (error) {
      console.error('Failed to generate substitutes:', error);
      // Provide fallback substitutes
      setSubstitutes([
        {
          name: "Bodyweight Alternative",
          reason: "Equipment-free option targeting same muscle groups",
          adjustments: {
            sets: currentExercise.sets,
            reps: Math.max(currentExercise.reps, 10),
            weight_note: "Bodyweight"
          },
          equipment: "None",
          difficulty: "Moderate"
        }
      ]);
      setShowSubstitutes(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.6)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 215, 0, 0.2)',
      borderRadius: '16px',
      padding: '20px',
      marginBottom: '20px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px'
      }}>
        <h3 style={{
          margin: 0,
          fontSize: '18px',
          fontWeight: '700',
          color: '#FFD700',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Zap size={20} />
          Exercise Substitute AI
        </h3>
        <AlertTriangle size={16} color="#ff6b6b" />
      </div>

      <p style={{
        color: '#cccccc',
        fontSize: '14px',
        margin: '0 0 16px 0'
      }}>
        Need an alternative to <strong>{currentExercise.name}</strong>?
      </p>

      <div style={{ marginBottom: '16px' }}>
        <label style={{
          display: 'block',
          color: '#cccccc',
          fontSize: '14px',
          marginBottom: '8px'
        }}>
          Why do you need a substitute?
        </label>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          style={{
            width: '100%',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            padding: '8px 12px',
            color: '#ffffff',
            fontSize: '14px'
          }}
        >
          {reasons.map(r => (
            <option key={r} value={r} style={{ background: '#1a1a1a' }}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={generateSubstitutes}
        disabled={loading}
        style={{
          width: '100%',
          background: loading 
            ? 'rgba(255, 215, 0, 0.3)' 
            : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          color: loading ? '#cccccc' : '#000',
          border: 'none',
          borderRadius: '12px',
          padding: '12px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          marginBottom: '16px'
        }}
      >
        <RefreshCw size={16} style={{
          animation: loading ? 'spin 1s linear infinite' : 'none'
        }} />
        {loading ? 'Generating Alternatives...' : 'Get AI Substitutes'}
      </button>

      {/* Substitutes List */}
      {showSubstitutes && substitutes.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <h4 style={{
            color: '#FFD700',
            fontSize: '16px',
            fontWeight: '600',
            margin: '0 0 12px 0'
          }}>
            Suggested Alternatives:
          </h4>
          {substitutes.map((substitute, index) => (
            <div
              key={index}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onClick={() => onSubstituteSelected(substitute)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#FFD700';
                e.currentTarget.style.background = 'rgba(255, 215, 0, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px'
              }}>
                <h5 style={{
                  margin: 0,
                  color: '#ffffff',
                  fontSize: '16px',
                  fontWeight: '600'
                }}>
                  {substitute.name}
                </h5>
                <span style={{
                  background: substitute.difficulty === 'Same' ? '#4ecdc4' : 
                           substitute.difficulty === 'Easier' ? '#00cfff' : '#ff6b6b',
                  color: '#000',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {substitute.difficulty}
                </span>
              </div>
              <p style={{
                color: '#cccccc',
                fontSize: '14px',
                margin: '0 0 8px 0'
              }}>
                {substitute.reason}
              </p>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                fontSize: '12px'
              }}>
                <span style={{ color: '#FFD700' }}>
                  Sets: {substitute.adjustments.sets}
                </span>
                <span style={{ color: '#FFD700' }}>
                  Reps: {substitute.adjustments.reps}
                </span>
                <span style={{ color: '#FFD700' }}>
                  {substitute.adjustments.weight_note}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ExerciseSubstituteAI;
