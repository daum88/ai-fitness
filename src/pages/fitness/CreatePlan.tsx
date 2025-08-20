import React from 'react';
import WorkoutBuilder from '../../components/fitness/WorkoutBuilder';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { theme } from '../../config/theme';

const CreatePlan: React.FC = () => {
  return (
    <div style={{ background: theme.bg, minHeight: '100vh' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '20px',
        borderBottom: theme.inputBorder,
        background: theme.bg
      }}>
        <Link 
          to="/dashboard"
          style={{
            background: 'none',
            border: 'none',
            color: '#fff',
            cursor: 'pointer',
            padding: '4px',
            textDecoration: 'none'
          }}
        >
          <ArrowLeft size={24} />
        </Link>
        <h1 style={{
          fontSize: '24px',
          fontWeight: '600',
          color: theme.accent,
          margin: 0
        }}>
          Create Workout Plan
        </h1>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{
          background: theme.cardBg,
          border: theme.inputBorder,
          borderRadius: theme.cardRadius,
          padding: '40px',
          textAlign: 'center',
          color: '#fff'
        }}>
          <Plus size={48} style={{ color: theme.accent, marginBottom: '16px' }} />
          <h2 style={{ marginBottom: '16px' }}>Create Custom Workout</h2>
          <p style={{ color: '#888', marginBottom: '24px' }}>
            Design your own workout plan by selecting exercises, sets, reps, and rest periods.
          </p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <Link
              to="/ai-coach"
              style={{
                background: 'linear-gradient(90deg, '+theme.accent+' 60%, '+theme.accent2+' 100%)',
                color: '#000',
                padding: '12px 24px',
                borderRadius: theme.inputRadius,
                fontWeight: 700,
                fontSize: 16,
                boxShadow: theme.shadowAccent,
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none'
              }}
            >
              Use AI Coach
            </Link>
          </div>
        </div>
        <div style={{ marginTop: 32 }}>
          <WorkoutBuilder />
        </div>
      </div>
    </div>
  );
};

export default CreatePlan;