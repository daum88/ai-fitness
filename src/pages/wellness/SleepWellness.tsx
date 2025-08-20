import React, { useState, useEffect } from 'react';
import { theme } from '../../config/theme';
import { Moon, BookOpen, Plus, Activity, Heart, Brain, Star, Clock, TrendingUp } from 'lucide-react';
// Fully migrated to Firebase
import { firebaseApi } from '../../services/firebaseApi';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import type { SleepEntry, DiaryEntry } from '../../types/database';

const SleepWellness: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [activeTab, setActiveTab] = useState<'sleep' | 'diary' | 'health'>('sleep');
  // Use any type to handle both database.ts and firebaseApi.ts formats
  const [sleepEntries, setSleepEntries] = useState<any[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<any[]>([]);
  const [showSleepForm, setShowSleepForm] = useState(false);
  const [showDiaryForm, setShowDiaryForm] = useState(false);
  const [sleepForm, setSleepForm] = useState({
    hours: '',
    quality: 5,
    notes: ''
  });
  const [diaryForm, setDiaryForm] = useState({
    mood: 5,
    stress: 3,
    energy: 5,
    content: ''
  });

  useEffect(() => {
    if (user) {
      loadSleepEntries();
      loadDiaryEntries();
    }
  }, [user]);

  const loadSleepEntries = async () => {
    if (!user) return;
    try {
      const entries = await firebaseApi.getSleepEntries(user.uid);
      setSleepEntries(entries);
    } catch (error) {
      console.error('Failed to load sleep entries:', error);
      setSleepEntries([]);
    }
  };

  const loadDiaryEntries = async () => {
    if (!user) return;
    try {
      const entries = await firebaseApi.getDiaryEntries(user.uid);
      setDiaryEntries(entries);
    } catch (error) {
      console.error('Failed to load diary entries:', error);
      setDiaryEntries([]);
    }
  };

  const handleSleepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sleepForm.hours || !user) return;

    try {
      const entry = {
        duration: parseFloat(sleepForm.hours),  // Use duration for Firebase
        hours: parseFloat(sleepForm.hours),     // Include hours alias for compatibility
        quality: sleepForm.quality,
        notes: sleepForm.notes,
        date: new Date().toISOString()
      };
      
      await firebaseApi.logSleepEntry(user.uid, entry);
      setSleepForm({ hours: '', quality: 5, notes: '' });
      setShowSleepForm(false);
      loadSleepEntries();
      console.log('✅ Sleep entry saved successfully');
    } catch (error) {
      console.error('❌ Failed to save sleep entry:', error);
    }
  };

  const handleDiarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diaryForm.content.trim() || !user) return;

    try {
      const entry = {
        mood: diaryForm.mood,
        stress: diaryForm.stress,
        energy: diaryForm.energy,
        content: diaryForm.content.trim(),
        date: new Date().toISOString()
      };
      
      await firebaseApi.logDiaryEntry(user.uid, entry);
      setDiaryForm({ mood: 5, stress: 3, energy: 5, content: '' });
      setShowDiaryForm(false);
      loadDiaryEntries();
      console.log('✅ Diary entry saved successfully');
    } catch (error) {
      console.error('❌ Failed to save diary entry:', error);
    }
  };

  return (
    <div style={{ background: theme.bg, minHeight: '100vh', color: '#fff' }}>
      {/* Header */}
      <div style={{
        padding: '32px',
        borderBottom: theme.border,
        background: theme.bg,
        textAlign: 'center'
      }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 700,
          color: '#fff',
          margin: '0 0 8px 0',
          letterSpacing: -1
        }}>
          Wellness Hub
        </h1>
        <p style={{
          fontSize: '18px',
          color: theme.accent,
          margin: 0,
          fontWeight: 600
        }}>
          Track your sleep, mood, and health
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        padding: '24px 32px',
        background: theme.bg
      }}>
        <div style={{
          display: 'flex',
          background: '#111',
          borderRadius: '16px',
          padding: '6px',
          border: theme.border
        }}>
          {[
            { id: 'sleep', label: 'Sleep', icon: Moon },
            { id: 'diary', label: 'Diary', icon: BookOpen },
            { id: 'health', label: 'Health', icon: Heart }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                background: activeTab === id ? theme.accent : 'transparent',
                color: activeTab === id ? '#000' : '#fff',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 32px 100px 32px' }}>
        {/* Sleep Tab */}
        {activeTab === 'sleep' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: '#fff',
                margin: 0
              }}>
                Sleep Tracking
              </h2>
              <button
                onClick={() => setShowSleepForm(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  background: theme.accent,
                  color: '#000',
                  border: 'none',
                  borderRadius: theme.cardRadius,
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                <Plus size={20} />
                Add Sleep Entry
              </button>
            </div>

            {/* Sleep Form Modal */}
            {showSleepForm && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <div style={{
                  background: theme.cardBg,
                  border: theme.border,
                  borderRadius: theme.cardRadius,
                  padding: theme.cardPadding,
                  width: '90%',
                  maxWidth: '500px',
                  color: '#fff'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: theme.accent,
                    marginBottom: '20px'
                  }}>
                    Add Sleep Entry
                  </h3>
                  <form onSubmit={handleSleepSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Hours of Sleep
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={sleepForm.hours}
                        onChange={(e) => setSleepForm({...sleepForm, hours: e.target.value})}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: theme.inputBg,
                          border: theme.inputBorder,
                          borderRadius: theme.inputRadius,
                          color: '#fff',
                          fontSize: '16px'
                        }}
                        required
                      />
                    </div>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Quality (1-10): {sleepForm.quality}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={sleepForm.quality}
                        onChange={(e) => setSleepForm({...sleepForm, quality: parseInt(e.target.value)})}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Notes (optional)
                      </label>
                      <textarea
                        value={sleepForm.notes}
                        onChange={(e) => setSleepForm({...sleepForm, notes: e.target.value})}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: theme.inputBg,
                          border: theme.inputBorder,
                          borderRadius: theme.inputRadius,
                          color: '#fff',
                          fontSize: '16px',
                          minHeight: '100px',
                          resize: 'vertical'
                        }}
                        placeholder="How did you sleep? Any dreams or disturbances?"
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        type="submit"
                        style={{
                          flex: 1,
                          padding: '14px',
                          background: theme.accent,
                          color: '#000',
                          border: 'none',
                          borderRadius: theme.inputRadius,
                          fontSize: '16px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Save Entry
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSleepForm(false)}
                        style={{
                          flex: 1,
                          padding: '14px',
                          background: '#333',
                          color: '#fff',
                          border: 'none',
                          borderRadius: theme.inputRadius,
                          fontSize: '16px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Sleep Entries */}
            <div>
              {sleepEntries.length === 0 ? (
                <div style={{
                  background: theme.cardBg,
                  border: theme.border,
                  borderRadius: theme.cardRadius,
                  padding: theme.cardPadding,
                  textAlign: 'center'
                }}>
                  <Moon size={48} style={{ color: '#555', marginBottom: '16px' }} />
                  <h3 style={{ color: '#fff', marginBottom: '8px' }}>No sleep entries yet</h3>
                  <p style={{ color: '#888', marginBottom: '20px' }}>Start tracking your sleep to monitor your wellness</p>
                  <button
                    onClick={() => setShowSleepForm(true)}
                    style={{
                      padding: '12px 24px',
                      background: theme.accent,
                      color: '#000',
                      border: 'none',
                      borderRadius: theme.inputRadius,
                      fontSize: '16px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Add Your First Entry
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {sleepEntries.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        background: theme.cardBg,
                        border: theme.border,
                        borderRadius: theme.cardRadius,
                        padding: theme.cardPadding
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '12px'
                      }}>
                        <h4 style={{ color: theme.accent, margin: 0 }}>
                          {new Date(entry.created_at).toLocaleDateString()}
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Star size={16} style={{ color: theme.accent }} />
                          <span style={{ color: '#fff' }}>{entry.quality}/10</span>
                        </div>
                      </div>
                      <p style={{ color: '#fff', margin: '0 0 8px 0' }}>
                        <Clock size={16} style={{ display: 'inline', marginRight: '8px', color: '#888' }} />
                        {(entry.hours || entry.duration)} hours
                      </p>
                      {entry.notes && (
                        <p style={{ color: '#888', margin: 0, fontStyle: 'italic' }}>
                          "{entry.notes}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Diary Tab */}
        {activeTab === 'diary' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: '#fff',
                margin: 0
              }}>
                Wellness Diary
              </h2>
              <button
                onClick={() => setShowDiaryForm(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  background: theme.accent2,
                  color: '#000',
                  border: 'none',
                  borderRadius: theme.cardRadius,
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                <Plus size={20} />
                New Entry
              </button>
            </div>

            {/* Diary Form Modal */}
            {showDiaryForm && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <div style={{
                  background: theme.cardBg,
                  border: theme.border,
                  borderRadius: theme.cardRadius,
                  padding: theme.cardPadding,
                  width: '90%',
                  maxWidth: '600px',
                  color: '#fff'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: theme.accent2,
                    marginBottom: '20px'
                  }}>
                    New Diary Entry
                  </h3>
                  <form onSubmit={handleDiarySubmit}>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Mood (1-10): {diaryForm.mood}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={diaryForm.mood}
                        onChange={(e) => setDiaryForm({...diaryForm, mood: parseInt(e.target.value)})}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Energy (1-10): {diaryForm.energy}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={diaryForm.energy}
                        onChange={(e) => setDiaryForm({...diaryForm, energy: parseInt(e.target.value)})}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{
                        display: 'block',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#fff',
                        marginBottom: '8px'
                      }}>
                        Your thoughts and reflections
                      </label>
                      <textarea
                        value={diaryForm.content}
                        onChange={(e) => setDiaryForm({...diaryForm, content: e.target.value})}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: theme.inputBg,
                          border: theme.inputBorder,
                          borderRadius: theme.inputRadius,
                          color: '#fff',
                          fontSize: '16px',
                          minHeight: '150px',
                          resize: 'vertical'
                        }}
                        placeholder="How are you feeling today? What's on your mind?"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        type="submit"
                        style={{
                          flex: 1,
                          padding: '14px',
                          background: theme.accent2,
                          color: '#000',
                          border: 'none',
                          borderRadius: theme.inputRadius,
                          fontSize: '16px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Save Entry
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDiaryForm(false)}
                        style={{
                          flex: 1,
                          padding: '14px',
                          background: '#333',
                          color: '#fff',
                          border: 'none',
                          borderRadius: theme.inputRadius,
                          fontSize: '16px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Diary Entries */}
            <div>
              {diaryEntries.length === 0 ? (
                <div style={{
                  background: theme.cardBg,
                  border: theme.border,
                  borderRadius: theme.cardRadius,
                  padding: theme.cardPadding,
                  textAlign: 'center'
                }}>
                  <BookOpen size={48} style={{ color: '#555', marginBottom: '16px' }} />
                  <h3 style={{ color: '#fff', marginBottom: '8px' }}>No diary entries yet</h3>
                  <p style={{ color: '#888', marginBottom: '20px' }}>Start journaling to track your wellness journey</p>
                  <button
                    onClick={() => setShowDiaryForm(true)}
                    style={{
                      padding: '12px 24px',
                      background: theme.accent2,
                      color: '#000',
                      border: 'none',
                      borderRadius: theme.inputRadius,
                      fontSize: '16px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Write Your First Entry
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {diaryEntries.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        background: theme.cardBg,
                        border: theme.border,
                        borderRadius: theme.cardRadius,
                        padding: theme.cardPadding
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '12px'
                      }}>
                        <h4 style={{ color: theme.accent2, margin: 0 }}>
                          {new Date(entry.created_at).toLocaleDateString()}
                        </h4>
                        <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#888' }}>
                          <span>Mood: {entry.mood}/10</span>
                          <span>Energy: {entry.energy || entry.energy_level}/10</span>
                        </div>
                      </div>
                      <p style={{ color: '#fff', margin: 0, lineHeight: 1.6 }}>
                        {entry.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Health Tab */}
        {activeTab === 'health' && (
          <div>
            <p style={{ color: '#888', textAlign: 'center', padding: '40px' }}>
              Health integration features have been removed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SleepWellness;
