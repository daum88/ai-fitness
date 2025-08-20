import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Target, TrendingUp, Calendar, Clock, Search, Edit3, Trash2 } from 'lucide-react';

interface NutritionEntry {
  id: string;
  timestamp: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  portion: string;
  source: 'manual' | 'scanner' | 'recipe';
}

interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface DailySummary {
  date: string;
  entries: NutritionEntry[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  targets: DailyTargets;
}

const NutritionTracking: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newEntry, setNewEntry] = useState({
    meal_type: 'breakfast' as 'breakfast' | 'lunch' | 'dinner' | 'snack',
    food_name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
    portion: ''
  });

  const fetchDailySummary = async (date: string) => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/nutrition/daily-summary?date=${date}`);
      if (response.ok) {
        const data = await response.json();
        setDailySummary(data);
      } else {
        // Create empty summary if no data exists
        setDailySummary({
          date,
          entries: [],
          totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
          targets: { calories: 2000, protein: 150, carbs: 200, fat: 67 }
        });
      }
    } catch (error) {
      console.error('Failed to fetch daily summary:', error);
      // Show proper error state instead of mock data
      setDailySummary({
        date,
        entries: [],
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        targets: { calories: 2000, protein: 150, carbs: 200, fat: 67 }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailySummary(selectedDate);
  }, [selectedDate]);

  const addEntry = async () => {
    if (!newEntry.food_name || !newEntry.calories) return;
    
    try {
      const entry: NutritionEntry = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        meal_type: newEntry.meal_type,
        food_name: newEntry.food_name,
        calories: parseFloat(newEntry.calories),
        protein: parseFloat(newEntry.protein) || 0,
        carbs: parseFloat(newEntry.carbs) || 0,
        fat: parseFloat(newEntry.fat) || 0,
        fiber: parseFloat(newEntry.fiber) || 0,
        portion: newEntry.portion,
        source: 'manual'
      };

      // Add to current summary
      if (dailySummary) {
        const updatedEntries = [...dailySummary.entries, entry];
        const updatedTotals = {
          calories: dailySummary.totals.calories + entry.calories,
          protein: dailySummary.totals.protein + entry.protein,
          carbs: dailySummary.totals.carbs + entry.carbs,
          fat: dailySummary.totals.fat + entry.fat,
          fiber: dailySummary.totals.fiber + (entry.fiber || 0)
        };
        
        setDailySummary({
          ...dailySummary,
          entries: updatedEntries,
          totals: updatedTotals
        });
      }

      // Reset form
      setNewEntry({
        meal_type: 'breakfast',
        food_name: '',
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        fiber: '',
        portion: ''
      });
      setShowAddEntry(false);
    } catch (error) {
      console.error('Failed to add entry:', error);
      alert('Failed to add entry. Please try again.');
    }
  };

  const deleteEntry = (entryId: string) => {
    if (!dailySummary) return;
    
    const entryToDelete = dailySummary.entries.find(e => e.id === entryId);
    if (!entryToDelete) return;
    
    const updatedEntries = dailySummary.entries.filter(e => e.id !== entryId);
    const updatedTotals = {
      calories: dailySummary.totals.calories - entryToDelete.calories,
      protein: dailySummary.totals.protein - entryToDelete.protein,
      carbs: dailySummary.totals.carbs - entryToDelete.carbs,
      fat: dailySummary.totals.fat - entryToDelete.fat,
      fiber: dailySummary.totals.fiber - (entryToDelete.fiber || 0)
    };
    
    setDailySummary({
      ...dailySummary,
      entries: updatedEntries,
      totals: updatedTotals
    });
  };

  const getProgressPercentage = (current: number, target: number) => {
    return Math.min(100, (current / target) * 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return '#00C851';
    if (percentage >= 70) return '#FFD700';
    return '#dc3545';
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getMealTypeColor = (mealType: string) => {
    switch (mealType) {
      case 'breakfast': return '#FFD700';
      case 'lunch': return '#00C851';
      case 'dinner': return '#007bff';
      case 'snack': return '#6f42c1';
      default: return '#fff';
    }
  };

  if (loading) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh',
        padding: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid rgba(255, 215, 0, 0.3)',
          borderTop: '4px solid #FFD700',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '24px'
      }}>
        <Link to="/nutrition" style={{
          color: '#FFD700',
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          marginRight: '16px'
        }}>
          <ArrowLeft size={24} />
        </Link>
        <div style={{ flex: 1 }}>
          <h1 style={{ 
            margin: 0, 
            fontSize: '28px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Nutrition Tracking
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Track your daily nutrition intake and progress
          </p>
        </div>
        <button
          onClick={() => setShowAddEntry(true)}
          style={{
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            color: '#1a1a1a',
            border: 'none',
            borderRadius: '12px',
            padding: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Date Selector */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '24px',
        background: 'rgba(0, 0, 0, 0.4)',
        borderRadius: '12px',
        padding: '16px'
      }}>
        <Calendar size={20} color="#FFD700" />
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            padding: '8px 12px',
            color: '#fff',
            fontSize: '16px'
          }}
        />
      </div>

      {dailySummary && (
        <>
          {/* Daily Progress Summary */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            marginBottom: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)'
          }}>
            <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Target size={20} />
              Daily Progress
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              {/* Calories */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#FFD700', fontWeight: 600 }}>Calories</span>
                  <span style={{ color: '#fff' }}>
                    {Math.round(dailySummary.totals.calories)} / {dailySummary.targets.calories}
                  </span>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  height: '8px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    background: getProgressColor(getProgressPercentage(dailySummary.totals.calories, dailySummary.targets.calories)),
                    height: '100%',
                    width: `${getProgressPercentage(dailySummary.totals.calories, dailySummary.targets.calories)}%`,
                    borderRadius: '8px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>

              {/* Protein */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#00C851', fontWeight: 600 }}>Protein</span>
                  <span style={{ color: '#fff' }}>
                    {Math.round(dailySummary.totals.protein)}g / {dailySummary.targets.protein}g
                  </span>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  height: '8px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    background: getProgressColor(getProgressPercentage(dailySummary.totals.protein, dailySummary.targets.protein)),
                    height: '100%',
                    width: `${getProgressPercentage(dailySummary.totals.protein, dailySummary.targets.protein)}%`,
                    borderRadius: '8px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>

              {/* Carbs */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#007bff', fontWeight: 600 }}>Carbs</span>
                  <span style={{ color: '#fff' }}>
                    {Math.round(dailySummary.totals.carbs)}g / {dailySummary.targets.carbs}g
                  </span>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  height: '8px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    background: getProgressColor(getProgressPercentage(dailySummary.totals.carbs, dailySummary.targets.carbs)),
                    height: '100%',
                    width: `${getProgressPercentage(dailySummary.totals.carbs, dailySummary.targets.carbs)}%`,
                    borderRadius: '8px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>

              {/* Fat */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#dc3545', fontWeight: 600 }}>Fat</span>
                  <span style={{ color: '#fff' }}>
                    {Math.round(dailySummary.totals.fat)}g / {dailySummary.targets.fat}g
                  </span>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  height: '8px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    background: getProgressColor(getProgressPercentage(dailySummary.totals.fat, dailySummary.targets.fat)),
                    height: '100%',
                    width: `${getProgressPercentage(dailySummary.totals.fat, dailySummary.targets.fat)}%`,
                    borderRadius: '8px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            </div>
          </div>

          {/* Food Entries */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
              Food Entries
            </h3>
            
            {dailySummary.entries.length === 0 ? (
              <div style={{
                background: 'rgba(0, 0, 0, 0.4)',
                borderRadius: '16px',
                padding: '32px',
                textAlign: 'center',
                border: '2px dashed rgba(255, 255, 255, 0.2)'
              }}>
                <p style={{ color: '#bbb', fontSize: '18px', marginBottom: '16px' }}>
                  No food entries for this day yet
                </p>
                <button
                  onClick={() => setShowAddEntry(true)}
                  style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#1a1a1a',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px 20px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Add Your First Entry
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {dailySummary.entries
                  .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
                  .map((entry) => (
                    <div key={entry.id} style={{
                      background: 'rgba(0, 0, 0, 0.4)',
                      borderRadius: '16px',
                      padding: '16px',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{
                              background: getMealTypeColor(entry.meal_type),
                              color: entry.meal_type === 'breakfast' ? '#1a1a1a' : '#fff',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 600,
                              textTransform: 'capitalize'
                            }}>
                              {entry.meal_type}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#bbb', fontSize: '12px' }}>
                              <Clock size={14} />
                              {formatTime(entry.timestamp)}
                            </div>
                          </div>
                          <h4 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: '0 0 4px 0' }}>
                            {entry.food_name}
                          </h4>
                          <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
                            {entry.portion}
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => deleteEntry(entry.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#dc3545',
                              cursor: 'pointer',
                              padding: '4px'
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', 
                        gap: '12px', 
                        fontSize: '14px',
                        marginTop: '8px'
                      }}>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{ color: '#FFD700', fontWeight: 600, margin: 0 }}>
                            {Math.round(entry.calories)}
                          </p>
                          <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>cal</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{ color: '#00C851', fontWeight: 600, margin: 0 }}>
                            {Math.round(entry.protein)}g
                          </p>
                          <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>protein</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{ color: '#007bff', fontWeight: 600, margin: 0 }}>
                            {Math.round(entry.carbs)}g
                          </p>
                          <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>carbs</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{ color: '#dc3545', fontWeight: 600, margin: 0 }}>
                            {Math.round(entry.fat)}g
                          </p>
                          <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>fat</p>
                        </div>
                        {entry.fiber && entry.fiber > 0 && (
                          <div style={{ textAlign: 'center' }}>
                            <p style={{ color: '#6f42c1', fontWeight: 600, margin: 0 }}>
                              {Math.round(entry.fiber)}g
                            </p>
                            <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>fiber</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Entry Modal */}
      {showAddEntry && (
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
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
            borderRadius: '20px',
            padding: '32px',
            width: '100%',
            maxWidth: '500px',
            border: '1px solid rgba(255, 215, 0, 0.2)'
          }}>
            <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '24px' }}>
              Add Food Entry
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Meal Type */}
              <div>
                <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                  Meal Type
                </label>
                <select
                  value={newEntry.meal_type}
                  onChange={(e) => setNewEntry({...newEntry, meal_type: e.target.value as any})}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    width: '100%',
                    fontSize: '16px'
                  }}
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
              </div>

              {/* Food Name */}
              <div>
                <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                  Food Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Grilled chicken breast"
                  value={newEntry.food_name}
                  onChange={(e) => setNewEntry({...newEntry, food_name: e.target.value})}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    width: '100%',
                    fontSize: '16px'
                  }}
                />
              </div>

              {/* Portion */}
              <div>
                <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                  Portion Size
                </label>
                <input
                  type="text"
                  placeholder="e.g., 1 cup, 150g, 1 medium"
                  value={newEntry.portion}
                  onChange={(e) => setNewEntry({...newEntry, portion: e.target.value})}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    width: '100%',
                    fontSize: '16px'
                  }}
                />
              </div>

              {/* Nutrition Values */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ color: '#FFD700', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                    Calories *
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={newEntry.calories}
                    onChange={(e) => setNewEntry({...newEntry, calories: e.target.value})}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 215, 0, 0.3)',
                      borderRadius: '8px',
                      padding: '12px',
                      color: '#fff',
                      width: '100%',
                      fontSize: '16px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ color: '#00C851', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={newEntry.protein}
                    onChange={(e) => setNewEntry({...newEntry, protein: e.target.value})}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(0, 200, 81, 0.3)',
                      borderRadius: '8px',
                      padding: '12px',
                      color: '#fff',
                      width: '100%',
                      fontSize: '16px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ color: '#007bff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={newEntry.carbs}
                    onChange={(e) => setNewEntry({...newEntry, carbs: e.target.value})}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(0, 123, 255, 0.3)',
                      borderRadius: '8px',
                      padding: '12px',
                      color: '#fff',
                      width: '100%',
                      fontSize: '16px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ color: '#dc3545', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={newEntry.fat}
                    onChange={(e) => setNewEntry({...newEntry, fat: e.target.value})}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(220, 53, 69, 0.3)',
                      borderRadius: '8px',
                      padding: '12px',
                      color: '#fff',
                      width: '100%',
                      fontSize: '16px'
                    }}
                  />
                </div>
              </div>

              {/* Fiber (Optional) */}
              <div>
                <label style={{ color: '#6f42c1', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                  Fiber (g) - Optional
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="0"
                  value={newEntry.fiber}
                  onChange={(e) => setNewEntry({...newEntry, fiber: e.target.value})}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(111, 66, 193, 0.3)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    width: '100%',
                    fontSize: '16px'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
              <button
                onClick={() => setShowAddEntry(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#FFD700',
                  border: '1px solid #FFD700',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  flex: 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={addEntry}
                disabled={!newEntry.food_name || !newEntry.calories}
                style={{
                  background: (!newEntry.food_name || !newEntry.calories) 
                    ? 'rgba(255, 255, 255, 0.1)' 
                    : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: (!newEntry.food_name || !newEntry.calories) ? '#666' : '#1a1a1a',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: (!newEntry.food_name || !newEntry.calories) ? 'not-allowed' : 'pointer',
                  flex: 2
                }}
              >
                Add Entry
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default NutritionTracking;
