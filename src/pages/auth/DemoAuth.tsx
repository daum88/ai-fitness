import React, { useState, useEffect } from 'react';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import { isDemoMode } from '../../config/firebase';
import { Lock, Mail, User, Eye, EyeOff, Dumbbell } from 'lucide-react';

const DemoAuth: React.FC = () => {
  const { login, register, loading } = useFirebaseAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill demo credentials
  useEffect(() => {
    if (isDemoMode) {
      setEmail('demo@fitness.app');
      setPassword('demo123');
      setName('Fitness Enthusiast');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError('');

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, name);
      }
    } catch (error: any) {
      setError(error.message);
    }
    
    setAuthLoading(false);
  };

  const handleDemoLogin = async () => {
    setAuthLoading(true);
    setError('');
    
    try {
      await login('demo@fitness.app', 'demo123');
    } catch (error: any) {
      setError(error.message);
    }
    
    setAuthLoading(false);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Dumbbell size={48} color="#FFD700" style={{ marginBottom: '16px' }} />
          <div style={{ fontSize: '18px', fontWeight: 600 }}>Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '40px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <Dumbbell size={48} color="#FFD700" style={{ marginBottom: '16px' }} />
          <h1 style={{
            fontSize: '28px',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 8px 0'
          }}>
            AI Fitness
          </h1>
          <p style={{
            fontSize: '16px',
            color: '#bbb',
            margin: 0
          }}>
            {isDemoMode ? 'Demo Mode - No Firebase Required' : 'Your AI Fitness Coach'}
          </p>
        </div>

        {/* Demo Mode Notice */}
        {isDemoMode && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1) 0%, rgba(0, 0, 0, 0.5) 100%)',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 700,
              color: '#FFD700',
              margin: '0 0 8px 0'
            }}>
              🚀 Demo Mode Active
            </h3>
            <p style={{
              fontSize: '14px',
              color: '#ccc',
              margin: '0 0 16px 0',
              lineHeight: '1.4'
            }}>
              Experience the full app with realistic demo data. No Firebase setup required!
            </p>
            
            <button
              onClick={handleDemoLogin}
              disabled={authLoading}
              style={{
                width: '100%',
                padding: '14px',
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                border: 'none',
                borderRadius: '12px',
                color: '#000',
                fontSize: '16px',
                fontWeight: 700,
                cursor: authLoading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                opacity: authLoading ? 0.7 : 1
              }}
            >
              {authLoading ? 'Logging in...' : '⚡ Try Demo Instantly'}
            </button>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit}>
          {/* Toggle Login/Register */}
          <div style={{
            display: 'flex',
            background: 'rgba(0, 0, 0, 0.5)',
            borderRadius: '12px',
            padding: '4px',
            marginBottom: '24px'
          }}>
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              style={{
                flex: 1,
                padding: '12px',
                background: isLogin ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: isLogin ? '#000' : '#fff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              style={{
                flex: 1,
                padding: '12px',
                background: !isLogin ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: !isLogin ? '#000' : '#fff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Register
            </button>
          </div>

          {/* Name Field (Register only) */}
          {!isLogin && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{
                position: 'relative',
                background: 'rgba(0, 0, 0, 0.5)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 215, 0, 0.2)'
              }}>
                <User size={20} color="#FFD700" style={{
                  position: 'absolute',
                  left: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }} />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '16px 16px 16px 48px',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '16px',
                    outline: 'none'
                  }}
                  required
                />
              </div>
            </div>
          )}

          {/* Email Field */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              position: 'relative',
              background: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 215, 0, 0.2)'
            }}>
              <Mail size={20} color="#FFD700" style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)'
              }} />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 16px 16px 48px',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '16px',
                  outline: 'none'
                }}
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{
              position: 'relative',
              background: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 215, 0, 0.2)'
            }}>
              <Lock size={20} color="#FFD700" style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)'
              }} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 48px 16px 48px',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '16px',
                  outline: 'none'
                }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#FFD700',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div style={{
              background: 'rgba(255, 0, 0, 0.1)',
              border: '1px solid rgba(255, 0, 0, 0.3)',
              borderRadius: '12px',
              padding: '12px',
              marginBottom: '20px',
              color: '#ff6b6b',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={authLoading}
            style={{
              width: '100%',
              padding: '16px',
              background: authLoading ? 'rgba(255, 215, 0, 0.5)' : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              border: 'none',
              borderRadius: '12px',
              color: '#000',
              fontSize: '16px',
              fontWeight: 700,
              cursor: authLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            {authLoading ? 'Please wait...' : (isLogin ? 'Login' : 'Create Account')}
          </button>
        </form>

        {/* Demo Info */}
        {isDemoMode && (
          <div style={{
            marginTop: '24px',
            padding: '16px',
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <h4 style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#FFD700',
              margin: '0 0 8px 0'
            }}>
              Demo Credentials:
            </h4>
            <div style={{ fontSize: '13px', color: '#ccc', lineHeight: '1.4' }}>
              <strong>Email:</strong> demo@fitness.app<br />
              <strong>Password:</strong> demo123<br />
              <em>Or use any email/password combo!</em>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DemoAuth;
