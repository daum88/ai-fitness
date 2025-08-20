import React from 'react';
import { theme } from '../../config/theme';
import { Navigate, Outlet } from 'react-router-dom';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import MenuBar from './MenuBar';

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, loading } = useFirebaseAuth();

  console.log('🏗️ Layout render:', { 
    hasUser: !!user, 
    userUID: user?.uid,
    loading, 
    currentPath: window.location.pathname,
    timestamp: new Date().toISOString()
  });

  if (loading) {
    console.log('⏳ Layout: Still loading, showing loading screen for path:', window.location.pathname);
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: theme.bg,
        color: '#fff'
      }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    console.log('🚫 Layout: No user found, redirecting to auth from:', window.location.pathname);
    console.log('📍 Redirecting from:', window.location.pathname);
    console.log('🔍 Layout Debug - user object:', user);
    console.log('🔍 Layout Debug - loading state:', loading);
    console.log('🔍 Layout Debug - user type:', typeof user);
    console.log('🔍 Layout Debug - user truthy check:', !!user);
    return <Navigate to="/auth" replace />;
  }

  console.log('✅ Layout: User authenticated, rendering layout and Outlet for path:', window.location.pathname);
  console.log('🔍 Layout: About to render Outlet for path:', window.location.pathname);

  return (
    <div style={{ background: theme.bg, minHeight: '100vh' }}>
      <MenuBar />
      
      {/* Main content area with bottom padding to avoid menu overlap */}
      <div style={{ paddingBottom: '90px' }}>
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
