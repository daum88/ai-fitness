import React from 'react';

const Debug: React.FC = () => {
  return (
    <div style={{
      padding: '20px',
      background: '#fff',
      color: '#000',
      minHeight: '100vh'
    }}>
      <h1>Debug Page</h1>
      <p>If you can see this, React is working!</p>
      <p>Current time: {new Date().toISOString()}</p>
      <div style={{
        background: '#f0f0f0',
        padding: '10px',
        margin: '10px 0',
        borderRadius: '5px'
      }}>
        <p>User Agent: {navigator.userAgent}</p>
      </div>
    </div>
  );
};

export default Debug;
