import React, { useEffect } from 'react';

const OutlookAuthCallback: React.FC = () => {
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const error = urlParams.get('error');

    if (error) {
      // Send error to parent window
      window.opener?.postMessage({
        type: 'CALENDAR_AUTH_ERROR',
        error: error
      }, window.location.origin);
      window.close();
    } else if (code) {
      // Send success to parent window
      window.opener?.postMessage({
        type: 'CALENDAR_AUTH_SUCCESS',
        code: code,
        state: state,
        provider: 'outlook'
      }, window.location.origin);
      window.close();
    }
  }, []);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontFamily: 'system-ui',
      background: '#1a1a1a',
      color: '#fff'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h2>Connecting Outlook Calendar...</h2>
        <p>Please wait while we complete the connection.</p>
      </div>
    </div>
  );
};

export default OutlookAuthCallback;
