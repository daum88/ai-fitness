import React, { useState } from 'react';
import { X, Zap, Clock, Target, Dumbbell, AlertCircle, CheckCircle } from 'lucide-react';
import { apiService } from '../../services/api';

interface ExerciseSubstituteAIProps {
  isVisible: boolean;
  onClose: () => void;
  currentExercise: any;
  onSubstituteSelected: (substitute: any) => void;
}

const ExerciseSubstituteAIWorkout: React.FC<ExerciseSubstituteAIProps> = ({ 
  isVisible, 
  onClose, 
  currentExercise, 
  onSubstituteSelected 
}) => {
  const [substitutes, setSubstitutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [showSubstitutes, setShowSubstitutes] = useState(false);

  const reasons = [
    'Equipment not available',
    'Too difficult',
    'Joint pain/injury',
    'Want different variation',
    'No gym access',
    'Time constraints'
  ];

  // Smart fallback generator based on exercise characteristics
  const generateSmartFallbacks = (exercise: any, reason: string) => {
    const bodyPart = exercise.bodyPart?.toLowerCase() || '';
    const equipment = exercise.equipment?.toLowerCase() || '';
    const target = exercise.target?.toLowerCase() || '';
    const name = exercise.name?.toLowerCase() || '';
    
    let fallbacks = [];

    // Chest exercises
    if (bodyPart.includes('chest') || target.includes('pectoral') || name.includes('bench') || name.includes('press')) {
      if (equipment.includes('dumbbell') || name.includes('dumbbell')) {
        fallbacks = [
          { name: "Dumbbell Incline Press", equipment: "Dumbbell", reason: "Same equipment, targets upper chest" },
          { name: "Dumbbell Flyes", equipment: "Dumbbell", reason: "Chest isolation with dumbbells" },
          { name: "Dumbbell Pullovers", equipment: "Dumbbell", reason: "Chest expansion with dumbbells" }
        ];
      } else if (equipment.includes('barbell') || name.includes('barbell')) {
        fallbacks = [
          { name: "Incline Barbell Press", equipment: "Barbell", reason: "Upper chest with barbell" },
          { name: "Close-Grip Bench Press", equipment: "Barbell", reason: "Tricep emphasis with barbell" },
          { name: "Barbell Pullovers", equipment: "Barbell", reason: "Chest expansion with barbell" }
        ];
      } else {
        fallbacks = [
          { name: "Push-ups", equipment: "Body weight", reason: "Classic bodyweight chest exercise" },
          { name: "Incline Push-ups", equipment: "Body weight", reason: "Upper chest focus, bodyweight" },
          { name: "Decline Push-ups", equipment: "Body weight", reason: "Lower chest focus, bodyweight" }
        ];
      }
    }
    // Back exercises
    else if (bodyPart.includes('back') || target.includes('back') || name.includes('row') || name.includes('pull')) {
      if (equipment.includes('dumbbell') || name.includes('dumbbell')) {
        fallbacks = [
          { name: "Dumbbell Bent-Over Rows", equipment: "Dumbbell", reason: "Classic back exercise with dumbbells" },
          { name: "Single-Arm Dumbbell Row", equipment: "Dumbbell", reason: "Unilateral back development" },
          { name: "Dumbbell Reverse Flyes", equipment: "Dumbbell", reason: "Rear delt and upper back" }
        ];
      } else if (equipment.includes('barbell') || name.includes('barbell')) {
        fallbacks = [
          { name: "Barbell Bent-Over Rows", equipment: "Barbell", reason: "Compound back movement" },
          { name: "T-Bar Rows", equipment: "Barbell", reason: "Thick grip back development" },
          { name: "Deadlifts", equipment: "Barbell", reason: "Full posterior chain" }
        ];
      } else {
        fallbacks = [
          { name: "Pull-ups", equipment: "Body weight", reason: "Ultimate bodyweight back exercise" },
          { name: "Inverted Rows", equipment: "Body weight", reason: "Horizontal pulling movement" },
          { name: "Superman", equipment: "Body weight", reason: "Lower back strengthening" }
        ];
      }
    }
    // Leg exercises
    else if (bodyPart.includes('leg') || bodyPart.includes('upper legs') || target.includes('quad') || target.includes('glute') || name.includes('squat') || name.includes('lunge')) {
      if (equipment.includes('dumbbell') || name.includes('dumbbell')) {
        fallbacks = [
          { name: "Dumbbell Goblet Squats", equipment: "Dumbbell", reason: "Compound leg movement" },
          { name: "Dumbbell Lunges", equipment: "Dumbbell", reason: "Unilateral leg development" },
          { name: "Dumbbell Step-ups", equipment: "Dumbbell", reason: "Functional leg exercise" }
        ];
      } else if (equipment.includes('barbell') || name.includes('barbell')) {
        fallbacks = [
          { name: "Back Squats", equipment: "Barbell", reason: "King of leg exercises" },
          { name: "Romanian Deadlifts", equipment: "Barbell", reason: "Hamstring and glute focus" },
          { name: "Front Squats", equipment: "Barbell", reason: "Quad emphasis" }
        ];
      } else {
        fallbacks = [
          { name: "Bodyweight Squats", equipment: "Body weight", reason: "Fundamental leg movement" },
          { name: "Walking Lunges", equipment: "Body weight", reason: "Dynamic leg strength" },
          { name: "Single-Leg Glute Bridges", equipment: "Body weight", reason: "Glute activation" }
        ];
      }
    }
    // Shoulder exercises
    else if (bodyPart.includes('shoulder') || target.includes('delt') || name.includes('shoulder') || name.includes('press')) {
      if (equipment.includes('dumbbell') || name.includes('dumbbell')) {
        fallbacks = [
          { name: "Dumbbell Shoulder Press", equipment: "Dumbbell", reason: "Overhead pressing with dumbbells" },
          { name: "Dumbbell Lateral Raises", equipment: "Dumbbell", reason: "Side delt isolation" },
          { name: "Dumbbell Rear Delt Flyes", equipment: "Dumbbell", reason: "Posterior delt development" }
        ];
      } else {
        fallbacks = [
          { name: "Pike Push-ups", equipment: "Body weight", reason: "Bodyweight shoulder press" },
          { name: "Handstand Push-ups", equipment: "Body weight", reason: "Advanced shoulder development" },
          { name: "Wall Handstand Hold", equipment: "Body weight", reason: "Shoulder stability" }
        ];
      }
    }
    // Arms exercises
    else if (bodyPart.includes('arm') || target.includes('bicep') || target.includes('tricep') || name.includes('curl') || name.includes('tricep')) {
      if (equipment.includes('dumbbell') || name.includes('dumbbell')) {
        fallbacks = [
          { name: "Dumbbell Bicep Curls", equipment: "Dumbbell", reason: "Classic bicep exercise" },
          { name: "Dumbbell Tricep Extensions", equipment: "Dumbbell", reason: "Tricep isolation" },
          { name: "Dumbbell Hammer Curls", equipment: "Dumbbell", reason: "Forearm and bicep development" }
        ];
      } else {
        fallbacks = [
          { name: "Diamond Push-ups", equipment: "Body weight", reason: "Tricep-focused bodyweight" },
          { name: "Chin-ups", equipment: "Body weight", reason: "Bicep emphasis pulling" },
          { name: "Tricep Dips", equipment: "Body weight", reason: "Bodyweight tricep isolation" }
        ];
      }
    }
    // Core/Abs exercises
    else if (bodyPart.includes('waist') || target.includes('abs') || name.includes('crunch') || name.includes('plank')) {
      fallbacks = [
        { name: "Plank", equipment: "Body weight", reason: "Core stability exercise" },
        { name: "Bicycle Crunches", equipment: "Body weight", reason: "Dynamic core movement" },
        { name: "Russian Twists", equipment: "Body weight", reason: "Oblique targeting" }
      ];
    }
    // Default fallbacks
    else {
      const exerciseEquipment = equipment || "bodyweight";
      fallbacks = [
        { name: "Modified " + exercise.name, equipment: exerciseEquipment, reason: "Adjusted version of original" },
        { name: "Similar Movement Pattern", equipment: exerciseEquipment, reason: "Same movement, different load" },
        { name: "Bodyweight Alternative", equipment: "Body weight", reason: "Equipment-free option" }
      ];
    }

    return {
      substitutes: fallbacks.map(fb => ({
        name: fb.name,
        reason: fb.reason,
        adjustments: {
          sets: exercise.sets,
          reps: exercise.reps,
          weight_note: fb.equipment === "Body weight" ? "Bodyweight" : "Adjust weight accordingly"
        },
        equipment: fb.equipment,
        difficulty: "Similar",
        bodyPart: exercise.bodyPart,
        target: exercise.target
      }))
    };
  };

  const generateSubstitutes = async () => {
    if (!currentExercise) return;

    setLoading(true);
    try {
      // Use smart fallbacks directly instead of AI for more reliable results
      const smartFallbacks = generateSmartFallbacks(currentExercise, reason);
      setSubstitutes(smartFallbacks.substitutes);
      setShowSubstitutes(true);
    } catch (error) {
      console.error('Failed to generate substitutes:', error);
      // Provide smart fallback substitutes based on exercise type
      setSubstitutes(generateSmartFallbacks(currentExercise, reason).substitutes);
      setShowSubstitutes(true);
    } finally {
      setLoading(false);
    }
  };

  if (!isVisible) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      backdropFilter: 'blur(20px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        borderRadius: '24px',
        border: '1px solid rgba(255, 215, 0, 0.3)',
        padding: '32px',
        maxWidth: '600px',
        width: '100%',
        maxHeight: '80vh',
        overflow: 'auto',
        boxShadow: '0 32px 64px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px'
        }}>
          <h3 style={{
            margin: 0,
            fontSize: '24px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            🔄 Exercise Substitutes
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#999',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '8px'
            }}
          >
            <X size={24} />
          </button>
        </div>

        {currentExercise && (
          <div style={{
            background: 'rgba(255, 215, 0, 0.1)',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#FFD700', fontSize: '18px' }}>
              Current Exercise: {currentExercise.name}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', fontSize: '14px', color: '#ccc' }}>
              <div><strong>Sets:</strong> {currentExercise.sets}</div>
              <div><strong>Reps:</strong> {currentExercise.reps}</div>
              <div><strong>Equipment:</strong> {currentExercise.equipment || 'Unknown'}</div>
              <div><strong>Target:</strong> {currentExercise.target || currentExercise.bodyPart || 'Unknown'}</div>
            </div>
          </div>
        )}

        {!showSubstitutes ? (
          <>
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                color: '#fff',
                fontSize: '16px',
                fontWeight: '600'
              }}>
                Why do you need a substitute?
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  fontSize: '16px'
                }}
              >
                <option value="">Select a reason...</option>
                {reasons.map((r) => (
                  <option key={r} value={r} style={{ background: '#1a1a1a', color: '#fff' }}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={generateSubstitutes}
              disabled={!reason || loading}
              style={{
                width: '100%',
                padding: '16px',
                background: reason && !loading
                  ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                  : 'rgba(255, 255, 255, 0.1)',
                color: reason && !loading ? '#000' : '#666',
                border: 'none',
                borderRadius: '16px',
                fontSize: '18px',
                fontWeight: '700',
                cursor: reason && !loading ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                transition: 'all 0.3s ease'
              }}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    border: '2px solid rgba(0, 0, 0, 0.3)',
                    borderTop: '2px solid #000',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  Generating Substitutes...
                </>
              ) : (
                <>
                  <Zap size={20} />
                  Get Smart Substitutes
                </>
              )}
            </button>
          </>
        ) : (
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px'
            }}>
              <h4 style={{ margin: 0, color: '#FFD700', fontSize: '18px' }}>
                Recommended Alternatives
              </h4>
              <button
                onClick={() => {
                  setShowSubstitutes(false);
                  setSubstitutes([]);
                  setReason('');
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  padding: '8px 12px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Try Again
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {substitutes.map((substitute, index) => (
                <div
                  key={index}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.5)';
                    e.currentTarget.style.background = 'rgba(255, 215, 0, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  }}
                  onClick={() => onSubstituteSelected(substitute)}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px'
                  }}>
                    <h5 style={{
                      margin: 0,
                      color: '#fff',
                      fontSize: '18px',
                      fontWeight: '600'
                    }}>
                      {substitute.name}
                    </h5>
                    <div style={{
                      background: 'rgba(76, 175, 80, 0.2)',
                      color: '#4CAF50',
                      padding: '4px 8px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      {substitute.difficulty}
                    </div>
                  </div>

                  <p style={{
                    margin: '0 0 16px 0',
                    color: '#ccc',
                    fontSize: '14px',
                    lineHeight: '1.5'
                  }}>
                    {substitute.reason}
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                    gap: '12px',
                    fontSize: '13px'
                  }}>
                    <div style={{ color: '#FFD700' }}>
                      <Target size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      {substitute.adjustments.sets} sets
                    </div>
                    <div style={{ color: '#4CAF50' }}>
                      <Clock size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      {substitute.adjustments.reps} reps
                    </div>
                    <div style={{ color: '#FF9800' }}>
                      <Dumbbell size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      {substitute.equipment}
                    </div>
                  </div>

                  <div style={{
                    marginTop: '12px',
                    padding: '8px',
                    background: 'rgba(0, 0, 0, 0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#999'
                  }}>
                    💡 {substitute.adjustments.weight_note}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExerciseSubstituteAIWorkout;
