import React, { useState, useEffect } from 'react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { CloudOff, Wifi, RefreshCw } from 'lucide-react';
import { theme } from '../../config/theme';

const NetworkStatusIndicator: React.FC = () => {
  const { 
    isOnline, 
    syncInProgress,
    firestorePersistenceEnabled,
    manualSync
  } = useNetworkStatus();
  
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  // Show the indicator when offline or syncing
  useEffect(() => {
    if (!isOnline || syncInProgress) {
      setVisible(true);
    } else {
      // When back online and not syncing, show for 3 seconds then hide
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setShowDetails(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [isOnline, syncInProgress]);
  
  // Don't render if we don't need to show anything
  if (!visible) return null;
  
  const handleClick = () => {
    // Toggle details panel when clicked
    setShowDetails(!showDetails);
    
    // If we're online and sync is in progress, trigger manual sync
    if (isOnline && syncInProgress) {
      manualSync();
    }
  };
  
  return (
    <>
      <div 
        style={{
          position: 'fixed',
          bottom: '70px',
          right: '10px',
          zIndex: 1000,
          padding: '8px 12px',
          borderRadius: '16px',
          backgroundColor: isOnline ? theme.accent2 : theme.error,
          color: '#fff',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
          opacity: 0.9,
          transition: 'all 0.3s ease',
          cursor: 'pointer',
        }}
        onClick={handleClick}
      >
        {!isOnline && (
          <>
            <CloudOff size={16} />
            <span>Offline Mode</span>
          </>
        )}
        
        {isOnline && syncInProgress && (
          <>
            <RefreshCw size={16} style={{
              animation: 'rotate 1.5s linear infinite',
            }} />
            <span>Syncing Data...</span>
          </>
        )}
        
        {isOnline && !syncInProgress && (
          <>
            <Wifi size={16} />
            <span>Online</span>
          </>
        )}
      </div>
      
      {/* Details panel */}
      {showDetails && (
        <div style={{
          position: 'fixed',
          bottom: '120px',
          right: '10px',
          zIndex: 1000,
          padding: '15px',
          borderRadius: '8px',
          backgroundColor: '#000',
          color: '#fff',
          fontSize: '14px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
          border: `1px solid ${theme.accent}`,
          maxWidth: '250px',
        }}>
          <h3 style={{ marginTop: 0, fontSize: '16px', color: theme.accent }}>Network Status</h3>
          <ul style={{ paddingLeft: '20px', margin: '10px 0' }}>
            <li>Connection: {isOnline ? 'Online' : 'Offline'}</li>
            <li>Data Sync: {syncInProgress ? 'Pending' : 'Complete'}</li>
            <li>Offline Storage: {firestorePersistenceEnabled ? 'Enabled' : 'Disabled'}</li>
          </ul>
          {isOnline && syncInProgress && (
            <button onClick={(e) => {
              e.stopPropagation();
              manualSync();
            }} style={{
              backgroundColor: theme.accent,
              color: '#000',
              border: 'none',
              padding: '8px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold',
              width: '100%',
            }}>
              Sync Now
            </button>
          )}
          <div style={{ fontSize: '12px', marginTop: '10px', opacity: 0.7 }}>
            {isOnline 
              ? 'Your data will automatically sync when online'
              : 'Your changes will sync when connection is restored'}
          </div>
        </div>
      )}
      
      {/* Add global animation styles */}
      <style>
        {`
          @keyframes rotate {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
    </>
  );
};

export default NetworkStatusIndicator;
