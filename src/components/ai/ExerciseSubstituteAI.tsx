import React from 'react';
import { theme } from '../../config/theme';

interface ExerciseSubstituteAIProps {
  onSubstituteSuggested: (substitute: any) => void;
}

const ExerciseSubstituteAI: React.FC<ExerciseSubstituteAIProps> = ({ onSubstituteSuggested }) => {
  return (
    <div style={{
      background: theme.cardBg,
      border: theme.inputBorder,
      borderRadius: theme.cardRadius,
      padding: '20px',
      color: '#fff'
    }}>
      <h3 style={{ marginBottom: '16px' }}>🤖 Exercise Substitute AI</h3>
      <p style={{ color: '#888888', marginBottom: '16px' }}>
        Find alternative exercises when equipment is busy or unavailable.
      </p>
      <button
        onClick={() => onSubstituteSuggested({ 
          exercise: 'Push-ups (Bodyweight Alternative)',
          reason: 'Equipment busy - bodyweight alternative provides similar muscle activation',
          adjustments: {
            weight_multiplier: 1,
            rep_adjustment: 5
          }
        })}
        style={{
          background: 'linear-gradient(90deg, '+theme.accent+' 60%, '+theme.accent2+' 100%)',
          border: 'none',
          borderRadius: theme.inputRadius,
          padding: '12px 16px',
          color: '#000',
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: theme.shadowAccent
        }}
      >
        Get Substitute Suggestions
      </button>
    </div>
  );
};

export default ExerciseSubstituteAI;