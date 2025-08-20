import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { theme } from '../../config/theme';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';

const MenuBar: React.FC = () => {
  const { logout, user } = useFirebaseAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/exercise-library', label: 'Exercises' },
    { path: '/workout-plans', label: 'Plans' },
    { path: '/nutrition', label: 'Nutrition' },
    { path: '/calendar', label: 'Calendar' },
    { path: '/ai-coach', label: 'AI Coach' },
    { path: '/ai-advanced', label: 'AI Advanced' },
  { path: '/benchmarks', label: 'Benchmarks' },
    { path: '/wellness', label: 'Wellness' },
    { path: '/profile', label: 'Profile' }
  ];

  const activeIndex = tabs.findIndex(tab => location.pathname === tab.path);
  const tabWidth = 100; // Approximate width of each tab in pixels

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };
  return (
    <nav style={{
      width: '100%',
      background: 'rgba(0, 0, 0, 0.92)', // Slightly less opaque
      backdropFilter: 'blur(15px)', // Slightly less blur for better performance
      borderTop: '1px solid #333',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '14px 20px', // Slightly less padding to reduce height
      position: 'fixed',
      bottom: 0,
      left: 0,
      zIndex: 100, // Reduced from 1000 to be less intrusive
      boxShadow: '0 -8px 25px rgba(0, 0, 0, 0.7)' // Slightly softer shadow
    }}>
      <div style={{
        display: 'flex',
        background: 'rgba(34, 34, 34, 0.8)',
        borderRadius: '24px',
        padding: '8px',
        gap: '4px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
        border: '1px solid #333',
        position: 'relative'
      }}>
        {/* Sliding Active Tab Indicator */}
        {activeIndex >= 0 && (
          <div style={{
            position: 'absolute',
            top: '8px',
            left: `${8 + (activeIndex * (tabWidth + 4))}px`,
            width: `${tabWidth}px`,
            height: 'calc(100% - 16px)',
            background: 'rgba(255, 215, 0, 0.15)',
            borderRadius: '18px',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            zIndex: 0,
            border: '1px solid rgba(255, 215, 0, 0.3)'
          }} />
        )}
        
        {tabs.map((tab, index) => (
          <Link 
            key={tab.path}
            to={tab.path} 
            style={{ 
              color: location.pathname === tab.path ? '#FFD700' : '#BBB',
              fontWeight: 600, 
              fontSize: 14, 
              padding: '12px 16px',
              textDecoration: 'none',
              borderRadius: '18px',
              transition: 'all 0.3s ease',
              position: 'relative',
              zIndex: 1,
              width: `${tabWidth}px`,
              textAlign: 'center',
              minWidth: `${tabWidth}px`
            }}
          >
            {tab.label}
          </Link>
        ))}
        {user && (
          <button onClick={handleLogout} style={{ 
            color: '#ef4444', 
            background: 'rgba(239, 68, 68, 0.1)', 
            border: 'none', 
            fontWeight: 600, 
            fontSize: 14, 
            padding: '12px 16px',
            cursor: 'pointer',
            borderRadius: '18px',
            transition: 'all 0.3s ease'
          }}>Log Out</button>
        )}
      </div>
    </nav>
  );
};

export default MenuBar;
