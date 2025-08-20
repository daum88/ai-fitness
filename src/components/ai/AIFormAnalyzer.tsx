import React, { useState } from 'react';
import { theme } from '../../config/theme';

interface AIFormAnalyzerProps {
  exerciseName?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

const AIFormAnalyzer: React.FC<AIFormAnalyzerProps> = ({ 
  exerciseName = 'Exercise', 
  onAnalysisComplete 
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const startAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      // TODO: Connect to actual MediaPipe form analysis API
      // For now, show error message about feature being in development
      setTimeout(() => {
        setIsAnalyzing(false);
        // Show proper error state instead of fake analysis
        setAnalysis(null);
        console.warn('🔧 AI Form Analysis: Real-time analysis requires MediaPipe integration');
      }, 1000);
    } catch (error) {
      console.error('Form analysis failed:', error);
      setIsAnalyzing(false);
      setAnalysis(null);
    }
  };

  return (
    <div style={{
      background: theme.cardBg,
      border: theme.inputBorder,
      borderRadius: theme.cardRadius,
      padding: '20px',
      color: '#fff'
    }}>
      <h3 style={{ marginBottom: '16px' }}>🎯 AI Form Analysis - {exerciseName}</h3>
      
      {!analysis && !isAnalyzing && (
        <button
          onClick={startAnalysis}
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
          Start Form Analysis
        </button>
      )}

      {isAnalyzing && (
        <div style={{ textAlign: 'center', color: '#888888' }}>
          <p>🔄 Analyzing your form...</p>
        </div>
      )}

      {analysis && (
        <div>
          <div style={{ marginBottom: '16px' }}>
            <span style={{ 
              color: analysis.formScore >= 80 ? '#FFD700' : '#ff6b6b',
              fontSize: '24px',
              fontWeight: 'bold'
            }}>
              {analysis.formScore}/100
            </span>
            <span style={{ color: '#888888', marginLeft: '8px' }}>Form Score</span>
          </div>
          
          {analysis.issues.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <h4 style={{ color: '#ff6b6b', marginBottom: '8px' }}>Issues:</h4>
              <ul style={{ color: '#888888', paddingLeft: '20px' }}>
                {analysis.issues.map((issue: string, index: number) => (
                  <li key={index}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
          
          {analysis.corrections.length > 0 && (
            <div>
              <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Corrections:</h4>
              <ul style={{ color: '#888888', paddingLeft: '20px' }}>
                {analysis.corrections.map((correction: string, index: number) => (
                  <li key={index}>{correction}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AIFormAnalyzer;
