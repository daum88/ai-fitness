import React, { useState, useEffect } from 'react';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import { Link } from 'react-router-dom';
// Firebase auth already provides all needed functionality
import { ArrowLeft, User, Settings as SettingsIcon, Save, X, LogOut } from 'lucide-react';

interface UserProfile {
  name: string;
  email: string;
  age?: number;
  height?: number;
  weight?: number;
  fitness_level?: string;
  primary_goal?: string;
  body_scan?: {
    estimated_body_fat_percentage?: number;
    muscle_mass_assessment?: string;
    overall_physique_type?: string;
  };
}

const Profile: React.FC = () => {
  const { logout, user: authUser, userProfile, updateUserProfile } = useFirebaseAuth();
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<UserProfile | null>(null);

  useEffect(() => {
    // Use the user profile from Firebase AuthContext
    if (userProfile) {
      // Map the nested profile fields to the flat form structure
      setForm({
        name: userProfile.name,
        email: userProfile.email,
        age: userProfile.profile?.age,
        height: userProfile.profile?.height,
        weight: userProfile.profile?.weight,
        fitness_level: userProfile.profile?.fitnessLevel,
        primary_goal: userProfile.profile?.primaryGoal
      });
    }
    setLoading(false);
  }, [userProfile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!form) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!form) return;
    try {
      // Map the flat form structure back to the nested profile structure
      const updatedUser = {
        name: form.name,
        email: form.email,
        profile: {
          age: form.age ? Number(form.age) : undefined,
          height: form.height ? Number(form.height) : undefined,
          weight: form.weight ? Number(form.weight) : undefined,
          fitnessLevel: form.fitness_level,
          primaryGoal: form.primary_goal
        }
      };
      
      console.log('Saving profile:', updatedUser);
      await updateUserProfile(updatedUser);
      setEditMode(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  if (loading) return (
    <div style={{ 
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontSize: '18px'
    }}>
      Loading...
    </div>
  );

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)', 
      minHeight: '100vh', 
      color: '#fff',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '24px',
        padding: '24px',
        margin: '20px',
        marginBottom: '32px',
        boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
      }}>
        <Link 
          to="/dashboard" 
          style={{
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '12px',
            color: '#FFD700',
            cursor: 'pointer',
            padding: '8px',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.borderColor = '#FFD700';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.4)';
          }}
        >
          <ArrowLeft size={24} />
        </Link>
        <h1 style={{ 
          fontSize: '28px', 
          fontWeight: 800, 
          background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0 
        }}>
          Profile & Settings
        </h1>
      </div>

      {/* Main Content */}
      <div style={{ padding: '0 20px', maxWidth: 800, margin: '0 auto' }}>
        
        {/* Profile Card */}
        <div style={{ 
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)',
          marginBottom: '32px'
        }}>
          {userProfile && !editMode ? (
            <>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '16px', 
                marginBottom: '24px' 
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #FFD70022 0%, transparent 100%)',
                  borderRadius: '16px',
                  padding: '16px',
                  border: '1px solid #FFD70033'
                }}>
                  <User size={32} color="#FFD700" />
                </div>
                <div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: '4px'
                  }}>
                    {userProfile?.name}
                  </div>
                  <div style={{ color: '#00cfff', fontSize: '16px', fontWeight: 600 }}>
                    {userProfile?.email}
                  </div>
                </div>
              </div>

              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                gap: '16px',
                marginBottom: '24px'
              }}>
                {[
                  { label: 'Age', value: userProfile?.profile?.age, unit: 'years' },
                  { label: 'Height', value: userProfile?.profile?.height, unit: 'cm' },
                  { label: 'Weight', value: userProfile?.profile?.weight, unit: 'kg' },
                  { label: 'Fitness Level', value: userProfile?.profile?.fitnessLevel, unit: '' },
                  { label: 'Primary Goal', value: userProfile?.profile?.primaryGoal, unit: '' },
                  { label: 'Body Fat %', value: userProfile?.body_scan?.estimated_body_fat_percentage, unit: '%' },
                  { label: 'Muscle Mass', value: userProfile?.body_scan?.muscle_mass_assessment, unit: '' },
                  { label: 'Physique Type', value: userProfile?.body_scan?.overall_physique_type, unit: '' }
                ].map((item, index) => (
                  <div key={index} style={{
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '1px solid rgba(255, 215, 0, 0.2)',
                    borderRadius: '16px',
                    padding: '16px',
                    textAlign: 'center'
                  }}>
                    <div style={{ 
                      fontSize: '20px', 
                      fontWeight: 700,
                      color: '#FFD700',
                      marginBottom: '4px'
                    }}>
                      {item.value || '-'}
                    </div>
                    <div style={{ 
                      fontSize: '12px', 
                      color: '#bbb',
                      textTransform: 'uppercase',
                      letterSpacing: '1px'
                    }}>
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: '24px' }}>
                <div style={{ 
                  fontSize: '14px', 
                  color: '#bbb',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '8px'
                }}>
                  Primary Goal
                </div>
                <div style={{ 
                  fontSize: '18px', 
                  fontWeight: 600,
                  color: '#fff'
                }}>
                  {userProfile?.profile?.primaryGoal || 'Not specified'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <button 
                  onClick={() => setEditMode(true)} 
                  style={{ 
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 215, 0, 0.2)',
                    borderRadius: '12px',
                    color: '#FFD700',
                    padding: '12px 24px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#FFD700';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <SettingsIcon size={16} />
                  Edit Profile
                </button>
                
                <button 
                  onClick={logout} 
                  style={{ 
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 107, 107, 0.2)',
                    borderRadius: '12px',
                    color: '#ff6b6b',
                    padding: '12px 24px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#ff6b6b';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(255, 107, 107, 0.2)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <LogOut size={16} />
                  Log Out
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={e => { e.preventDefault(); handleSave(); }}>
              <h3 style={{ 
                fontSize: '20px', 
                fontWeight: 700,
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '24px'
              }}>
                Edit Profile
              </h3>

              <div style={{ display: 'grid', gap: '16px', marginBottom: '24px' }}>
                {[
                  { name: 'name', placeholder: 'Name', type: 'text', value: form?.name ?? '' },
                  { name: 'email', placeholder: 'Email', type: 'email', value: form?.email ?? '' },
                  { name: 'age', placeholder: 'Age', type: 'number', value: form?.age ?? '' },
                  { name: 'height', placeholder: 'Height (cm)', type: 'number', value: form?.height ?? '' },
                  { name: 'weight', placeholder: 'Weight (kg)', type: 'number', value: form?.weight ?? '' },
                  { name: 'primary_goal', placeholder: 'Primary Goal', type: 'text', value: form?.primary_goal ?? '' }
                ].map((field) => (
                  <input
                    key={field.name}
                    name={field.name}
                    type={field.type}
                    value={field.value}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    style={{
                      width: '100%',
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 215, 0, 0.2)',
                      background: 'rgba(0, 0, 0, 0.5)',
                      color: '#fff',
                      fontSize: '16px',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = '#FFD700';
                      e.currentTarget.style.boxShadow = '0 0 20px rgba(255, 215, 0, 0.2)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  />
                ))}
                
                <select 
                  name="fitness_level" 
                  value={form?.fitness_level ?? ''} 
                  onChange={handleChange} 
                  style={{
                    width: '100%',
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 215, 0, 0.2)',
                    background: 'rgba(0, 0, 0, 0.5)',
                    color: '#fff',
                    fontSize: '16px',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <option value="">Select fitness level</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <button 
                  type="submit" 
                  style={{ 
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(0, 207, 255, 0.2)',
                    borderRadius: '12px',
                    color: '#00cfff',
                    padding: '12px 24px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#00cfff';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(0, 207, 255, 0.2)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <Save size={16} />
                  Save
                </button>
                
                <button 
                  type="button" 
                  onClick={() => setEditMode(false)} 
                  style={{ 
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 215, 0, 0.2)',
                    borderRadius: '12px',
                    color: '#FFD700',
                    padding: '12px 24px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#FFD700';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.2)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Settings Card */}
        <div style={{ 
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
        }}>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: 700,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '24px'
          }}>
            App Settings
          </h3>
          
          {[
            { label: 'Dark Mode', checked: true, color: '#FFD700' },
            { label: 'Notifications', checked: false, color: '#00cfff' }
          ].map((setting, index) => (
            <div key={index} style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '16px',
              background: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '12px',
              marginBottom: '12px'
            }}>
              <label style={{ 
                fontWeight: 600, 
                fontSize: '16px',
                color: '#fff'
              }}>
                {setting.label}
              </label>
              <input 
                type="checkbox" 
                checked={setting.checked} 
                readOnly 
                style={{
                  width: '20px',
                  height: '20px',
                  accentColor: setting.color
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Profile;
