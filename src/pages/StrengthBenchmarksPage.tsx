import React from 'react';
import { Trophy, Target, BarChart3, TrendingUp } from 'lucide-react';
import StrengthBenchmarks from '../components/benchmarks/StrengthBenchmarks';

const StrengthBenchmarksPage: React.FC = () => {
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
            Strength Benchmarks
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Compare your lifts against population data and track your strength progress
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <StrengthBenchmarks />

        {/* Features Overview */}
        <div style={{ 
          marginTop: '48px', 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
          gap: '24px' 
        }}>
          <div style={{
            background: 'rgba(255, 215, 0, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '20px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Trophy className="w-5 h-5" style={{ color: '#FFD700' }} />
              <h3 style={{ fontWeight: 600, color: '#FFD700', margin: 0 }}>Population Percentiles</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              See exactly where your lifts rank compared to thousands of athletes
              across different bodyweight categories.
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
              <h3 style={{ fontWeight: 600, color: '#00cfff', margin: 0 }}>Muscle Group Analysis</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              Analyze your overall standing in specific muscle groups to identify
              strengths and areas for improvement.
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
              <h3 style={{ fontWeight: 600, color: '#00ff88', margin: 0 }}>Data-Driven Insights</h3>
            </div>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
              Based on competition data and validated strength standards to give
              you accurate and meaningful comparisons.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrengthBenchmarksPage;
