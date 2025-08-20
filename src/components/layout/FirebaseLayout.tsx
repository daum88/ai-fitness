import React from 'react';
import { theme } from '../../config/theme';
import { Navigate, Outlet } from 'react-router-dom';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import MenuBar from './MenuBar';
import OfflineStatus from '../ui/OfflineStatus';

interface LayoutProps {
  children?: React.ReactNode;
}

const FirebaseLayout: React.FC<LayoutProps> = ({ children }) => {
  const { user, loading } = useFirebaseAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
        color: '#fff'
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '3px solid #FFD700',
            borderTop: '3px solid transparent',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ fontSize: '18px', fontWeight: 600 }}>Loading AI Fitness...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      color: '#fff',
      position: 'relative'
    }}>
      {/* Offline Status Indicator - Removed for cleaner UI */}
      {/* <OfflineStatus /> */}
      
      {/* Main Content */}
      <main style={{ paddingBottom: '80px' }}>
        {children || <Outlet />}
      </main>
      
      {/* Bottom Navigation */}
      <MenuBar />
      
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `
      }} />
    </div>
  );
};

export default FirebaseLayout;
