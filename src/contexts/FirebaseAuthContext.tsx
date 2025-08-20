import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, FieldValue } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { UserProfile } from '../types/firebaseTypes';
import { processQuerySnapshot, handleFirebaseError, getServerTimestamp } from '../utils/firestoreHelpers';
import { preloadOfflineData } from '../utils/offlineUtils';

interface FirebaseAuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name: string) => Promise<User>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<UserProfile>;
  loading: boolean;
  error: string | null;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | null>(null);

export const useFirebaseAuth = () => {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error('useFirebaseAuth must be used within FirebaseAuthProvider');
  }
  return context;
};

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('🔥 Firebase Auth initialized: Firebase Mode');
    
    // Store token refresh interval ID
    let tokenRefreshInterval: NodeJS.Timeout | null = null;
    
    // Real Firebase mode
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('🔄 onAuthStateChanged triggered:', { 
        hasUser: !!firebaseUser, 
        uid: firebaseUser?.uid,
        email: firebaseUser?.email 
      });
      
      if (firebaseUser) {
        console.log('👤 onAuthStateChanged: Setting user state');
        setUser(firebaseUser);
        
        // Ensure we have a fresh token and store it for API service
        try {
          // Force token refresh to ensure we always have the latest token
          const token = await firebaseUser.getIdToken(true);
          localStorage.setItem('authToken', token);
          console.log('🔑 Firebase token refreshed and stored in localStorage');
          
          // Clear any existing interval
          if (tokenRefreshInterval) {
            clearInterval(tokenRefreshInterval);
          }
          
          // Set up token refresh interval (refreshes every 45 minutes)
          // Firebase tokens are valid for 1 hour, so refresh before expiry
          tokenRefreshInterval = setInterval(async () => {
            try {
              if (auth.currentUser) {
                const refreshedToken = await auth.currentUser.getIdToken(true);
                localStorage.setItem('authToken', refreshedToken);
                console.log('🔄 Firebase token auto-refreshed');
              } else {
                if (tokenRefreshInterval) {
                  clearInterval(tokenRefreshInterval);
                  tokenRefreshInterval = null;
                }
              }
            } catch (refreshError) {
              console.error('❌ Token refresh interval error:', refreshError);
            }
          }, 45 * 60 * 1000); // 45 minutes
        } catch (tokenError) {
          console.error('❌ Failed to refresh Firebase token:', tokenError);
        }
        
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            const profileData = userDoc.data() as UserProfile;
            console.log('✅ onAuthStateChanged: User profile loaded from Firestore');
            setUserProfile(profileData);
            
            // Preload offline data when user signs in or refreshes
            try {
              preloadOfflineData(firebaseUser.uid).catch(e => 
                console.warn('⚠️ Background offline data preload error:', e)
              );
            } catch (offlineError) {
              // Non-critical, just log it
              console.warn('⚠️ Failed to start offline data preload:', offlineError);
            }
          } else {
            // Create default profile for new users
            const defaultProfile: UserProfile = {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              email: firebaseUser.email || '',
              profile: {},
              stats: {
                workoutsCompleted: 0,
                streakCount: 0,
                prCount: 0,
                sleepCompliance: 0,
                avgSleepDuration: 0,
                avgSleepQuality: 0
              },
              createdAt: getServerTimestamp(),
              updatedAt: getServerTimestamp()
            };
            
            await setDoc(doc(db, 'users', firebaseUser.uid), defaultProfile);
            console.log('✅ onAuthStateChanged: Created default profile for new user');
            setUserProfile(defaultProfile);
          }
        } catch (error) {
          console.error('❌ onAuthStateChanged: Error loading user profile:', error);
        }
      } else {
        console.log('🚫 onAuthStateChanged: No user, clearing state');
        setUser(null);
        setUserProfile(null);
      }
      console.log('🏁 onAuthStateChanged: Setting loading to false');
      setLoading(false);
    });

    // Return a cleanup function that clears both the auth listener and any token refresh interval
    return () => {
      unsubscribe();
      if (tokenRefreshInterval) {
        clearInterval(tokenRefreshInterval);
        tokenRefreshInterval = null;
      }
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting login for:', email);
      setLoading(true);
      setError(null);
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Login successful:', userCredential.user.uid);
      console.log('🎯 Auth state will be updated by onAuthStateChanged listener');
      
      // Wait a tiny bit for onAuthStateChanged to trigger
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Don't manually set user/profile here - let onAuthStateChanged handle it
      
      // Preload offline data for this user
      try {
        await preloadOfflineData(userCredential.user.uid);
      } catch (offlineError) {
        // Non-critical, just log it
        console.warn('⚠️ Failed to preload offline data:', offlineError);
      }
      
      console.log('✅ Login function completed successfully');
      return userCredential.user;
    } catch (error: any) {
      console.error('❌ Login failed:', error);
      console.error('❌ Error code:', error.code);
      console.error('❌ Error message:', error.message);
      
      // Set user-friendly error messages
      let errorMessage = 'Login failed. Please try again.';
      
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = 'No account found with this email address.';
          break;
        case 'auth/wrong-password':
          errorMessage = 'Incorrect password. Please try again.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address format.';
          break;
        case 'auth/user-disabled':
          errorMessage = 'This account has been disabled.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many failed attempts. Please try again later.';
          break;
        case 'auth/invalid-credential':
          errorMessage = 'Invalid email or password.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your internet connection.';
          break;
        case 'auth/popup-closed-by-user':
          errorMessage = 'Login popup was closed before completing authentication.';
          break;
        case 'auth/requires-recent-login':
          errorMessage = 'This action requires recent authentication. Please log in again.';
          break;
        case 'auth/account-exists-with-different-credential':
          errorMessage = 'An account already exists with the same email but different sign-in credentials.';
          break;
        default:
          errorMessage = `Login failed: ${error.message}`;
      }
      
      setError(errorMessage);
      throw error; // Re-throw to handle in UI
    } finally {
      setLoading(false);
      console.log('🏁 Login function finally block completed');
    }
  };

  const register = async (email: string, password: string, name: string) => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔐 Attempting registration for:', email);
      
      const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ User account created:', newUser.uid);
      
      // Update Firebase Auth profile
      await updateProfile(newUser, { displayName: name });
      console.log('✅ Firebase auth profile updated');
      
      // Create Firestore user document
      const userProfile: UserProfile = {
        name,
        email,
        profile: {},
        stats: {
          workoutsCompleted: 0,
          streakCount: 0,
          prCount: 0,
          sleepCompliance: 0,
          avgSleepDuration: 0,
          avgSleepQuality: 0
        },
        createdAt: getServerTimestamp(),
        updatedAt: getServerTimestamp()
      };
      
      await setDoc(doc(db, 'users', newUser.uid), userProfile);
      console.log('✅ Firestore user document created');
      
      // Don't manually set user here - onAuthStateChanged will handle it
      // But we can set userProfile since we already have it
      setUserProfile(userProfile);
      
      // Preload offline data for this user
      try {
        await preloadOfflineData(newUser.uid);
      } catch (offlineError) {
        // Non-critical, just log it
        console.warn('⚠️ Failed to preload offline data:', offlineError);
      }
      
      return newUser;
    } catch (error: any) {
      console.error('❌ Registration failed:', error);
      console.error('❌ Error code:', error.code);
      
      // Set user-friendly error messages
      let errorMessage = 'Registration failed. Please try again.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'An account with this email already exists.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address format.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Password is too weak. Please use a stronger password.';
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'Email/password accounts are not enabled. Please contact support.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your internet connection.';
          break;
        default:
          errorMessage = `Registration failed: ${error.message}`;
      }
      
      setError(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      console.log('🔒 Logging out user');
      setLoading(true);
      setError(null);
      
      // Clear local storage tokens
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('refreshToken');
      
      // Sign out from Firebase Auth
      await signOut(auth);
      console.log('✅ User signed out from Firebase Auth');
      
      // onAuthStateChanged will handle clearing user state
    } catch (error: any) {
      console.error('❌ Logout failed:', error);
      
      // Non-critical error, we can still clear the local state
      console.log('🧹 Clearing auth state despite error');
      
      // Set a user-friendly error message
      const errorMessage = `Logout encountered an issue: ${error.message}`;
      setError(errorMessage);
      
      // Don't throw, just log
    } finally {
      // Ensure these are called even if there was an error
      setUser(null);
      setUserProfile(null);
      setLoading(false);
      console.log('🏁 Logout completed');
    }
  };

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!user || !userProfile) {
      console.error('❌ Cannot update profile: No authenticated user or profile');
      throw new Error('You must be logged in to update your profile');
    }
    
    try {
      console.log('👤 Updating user profile for:', user.uid);
      setLoading(true);
      
      // Only update the fields that are provided, keeping existing data
      const updatedProfile = {
        ...userProfile,
        ...data,
        updatedAt: getServerTimestamp()
      } as UserProfile;
      
      // Update Firebase Auth display name if it's provided in the update
      if (data.name && data.name !== user.displayName) {
        console.log('👤 Updating Firebase Auth display name');
        try {
          await updateProfile(user, { 
            displayName: data.name 
          });
        } catch (authError) {
          console.warn('⚠️ Failed to update Firebase Auth profile:', authError);
          // Non-critical, continue with Firestore update
        }
      }
      
      // Update the Firestore document with merge: true to only update provided fields
      await setDoc(doc(db, 'users', user.uid), updatedProfile, { merge: true });
      console.log('✅ Firestore user profile updated');
      
      // Update local state
      setUserProfile(updatedProfile);
      return updatedProfile;
    } catch (error: any) {
      console.error('❌ Failed to update user profile:', error);
      
      // Set a user-friendly error message
      let errorMessage = 'Failed to update profile. Please try again.';
      if (error.code === 'permission-denied') {
        errorMessage = 'You do not have permission to update this profile.';
      } else if (error.code === 'unavailable') {
        errorMessage = 'Service unavailable. Please check your internet connection.';
      }
      
      setError(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <FirebaseAuthContext.Provider value={{
      user,
      userProfile,
      login,
      register,
      logout,
      updateUserProfile,
      loading,
      error
    }}>
      {children}
    </FirebaseAuthContext.Provider>
  );
};
