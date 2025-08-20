import React from 'react';
import { theme } from '../../config/theme';

const BodyAnalysisTest: React.FC = () => {
  return (
    <div style={{ 
      background: theme.bg, 
      minHeight: '100vh', 
      padding: '20px',
      color: '#fff'
    }}>
      <h1>Body Analysis Test Page</h1>
      <p>If you can see this, the routing is working correctly.</p>
    </div>
  );
};

export default BodyAnalysisTest;
