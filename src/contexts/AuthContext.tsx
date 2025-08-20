import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useFirebaseAuth } from './FirebaseAuthContext';

// Legacy User interface for compatibility with existing components
interface User {
  id: string;
  name: string;
  email: string;
  age?: number;
  height?: number;
  weight?: number;
  fitness_level?: string;
  primary_goal?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: any) => Promise<boolean>;
  socialLogin: (provider: 'google' | 'facebook', token: string) => Promise<boolean>;
  updateUser: (userData: User) => void;
  logout: () => void;
  clearAuthData: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

// This is now an adapter that wraps FirebaseAuthContext
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // Get Firebase auth context directly
  const firebase = useFirebaseAuth();
  
  // Map Firebase user to legacy User format
  const [legacyUser, setLegacyUser] = useState<User | null>(null);

  // Map Firebase user to legacy User format whenever it changes
  useEffect(() => {
    console.log('🔄 Legacy AuthContext: Syncing with Firebase auth');
    
    if (firebase.user && firebase.userProfile) {
      const mappedUser: User = {
        id: firebase.user.uid,
        name: firebase.userProfile.name,
        email: firebase.userProfile.email,
        // Map Firebase profile structure to legacy structure
        age: firebase.userProfile.profile?.age,
        height: firebase.userProfile.profile?.height,
        weight: firebase.userProfile.profile?.weight,
        fitness_level: firebase.userProfile.profile?.fitnessLevel || '',
        primary_goal: firebase.userProfile.profile?.primaryGoal || ''
      };
      
      console.log('✅ Legacy AuthContext: Mapped Firebase user to legacy format');
      setLegacyUser(mappedUser);
    } else {
      setLegacyUser(null);
    }
  }, [firebase.user, firebase.userProfile]);

  // Delegate authentication to Firebase
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      await firebase.login(email, password);
      return true;
    } catch (error) {
      console.error('Legacy login error:', error);
      return false;
    }
  };

  const register = async (data: any): Promise<boolean> => {
    try {
      await firebase.register(data.email, data.password, data.name);
      return true;
    } catch (error) {
      console.error('Legacy register error:', error);
      return false;
    }
  };

  // Social login adapter for Firebase Auth providers
  const socialLogin = async (provider: 'google' | 'facebook', token: string): Promise<boolean> => {
    try {
      console.log('🔐 Legacy AuthContext: Attempting social login with provider:', provider);
      
      // This is a stub that should be connected to Firebase's social auth methods
      // For now, we'll just log a warning since we need to modify FirebaseAuthContext
      console.warn('⚠️ Social login needs to be implemented in FirebaseAuthContext');
      
      // In the future, FirebaseAuthContext should expose socialLogin methods
      // Then we would call them here like:
      // await firebase.socialLogin(provider);
      
      return false;
    } catch (error) {
      console.error('❌ Legacy social login error:', error);
      return false;
    }
  };

  // Update user profile using Firebase
  const updateUser = (userData: User) => {
    if (firebase.userProfile && firebase.updateUserProfile) {
      firebase.updateUserProfile({
        profile: {
          age: userData.age,
          height: userData.height,
          weight: userData.weight,
          fitnessLevel: userData.fitness_level,
          primaryGoal: userData.primary_goal
        }
      });
    }
  };

  // Delegate logout to Firebase
  const logout = () => {
    localStorage.removeItem('authToken'); // Remove legacy token
    firebase.logout();
  };

  // Clear all auth data
  const clearAuthData = () => {
    console.log('🗑️ Legacy AuthContext: Force clearing all auth data');
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
    // Clear Firebase auth too
    firebase.logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user: legacyUser,
        isAuthenticated: !!legacyUser,
        login,
        register,
        socialLogin,
        updateUser,
        logout,
        clearAuthData,
        loading: firebase.loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
