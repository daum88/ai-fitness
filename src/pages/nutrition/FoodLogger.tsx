import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Clock, Calendar, Target, Trash2, Edit3 } from 'lucide-react';

interface FoodItem {
  foodId: string;
  name: string;
  amount: number;
  unit: string;
  nutrition_per_100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
  actual_nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
}

interface MealLog {
  id: number;
  date: string;
  meal_type: string;
  food_items: FoodItem[];
  total_nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
  notes?: string;
  logged_at: string;
}

interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

const FoodLogger: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({
    calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0
  });
  const [loading, setLoading] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddData, setQuickAddData] = useState({
    query: '',
    amount: 100,
    meal_type: 'breakfast'
  });

  const loadFoodLogs = async (date: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`http://localhost:3001/api/nutrition/food-logs/${date}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMealLogs(data.logs || []);
        setDailyTotals(data.daily_totals || {
          calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0
        });
      } else {
        console.error('Failed to load food logs');
      }
    } catch (error) {
      console.error('Error loading food logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickAddFood = async () => {
    if (!quickAddData.query.trim()) return;

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('http://localhost:3001/api/nutrition/quick-add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...quickAddData,
          date: selectedDate
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Food added successfully:', data);
        
        // Refresh logs
        await loadFoodLogs(selectedDate);
        
        // Reset form
        setQuickAddData({
          query: '',
          amount: 100,
          meal_type: 'breakfast'
        });
        setShowQuickAdd(false);
      } else {
        alert('Failed to add food. Please try again.');
      }
    } catch (error) {
      console.error('Error adding food:', error);
      alert('Error adding food. Please check your connection.');
    }
  };

  const deleteMealLog = async (logId: number) => {
    if (!confirm('Are you sure you want to delete this meal log?')) return;

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`http://localhost:3001/api/nutrition/food-logs/${logId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        // Refresh logs
        await loadFoodLogs(selectedDate);
      } else {
        alert('Failed to delete meal log');
      }
    } catch (error) {
      console.error('Error deleting meal log:', error);
    }
  };

  useEffect(() => {
    loadFoodLogs(selectedDate);
  }, [selectedDate]);

  const getProgressColor = (current: number, target: number) => {
    const percentage = (current / target) * 100;
    if (percentage < 70) return '#ef4444';
    if (percentage < 90) return '#f59e0b';
    if (percentage < 110) return '#10b981';
    return '#3b82f6';
  };

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  // Daily targets (these could come from user profile)
  const dailyTargets = {
    calories: 2200,
    protein: 120,
    carbs: 250,
    fat: 80
  };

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
        marginBottom: '32px'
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
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Food Logger
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Track your daily nutrition with detailed food logging
          </p>
        </div>
      </div>

      {/* Date Selector */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '16px',
        padding: '20px',
        marginBottom: '24px',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
      }}>
        <Calendar size={20} color="#FFD700" />
        <div style={{ flex: 1 }}>
          <label style={{ color: '#FFD700', fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
            Select Date
          </label>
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
        <button
          onClick={() => setShowQuickAdd(!showQuickAdd)}
          style={{
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            color: '#1a1a1a',
            border: 'none',
            borderRadius: '8px',
            padding: '12px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 600
          }}
        >
          <Plus size={16} />
          Quick Add
        </button>
      </div>

      {/* Quick Add Form */}
      {showQuickAdd && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '24px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '18px', marginBottom: '16px' }}>
            Quick Add Food
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ color: '#fff', fontSize: '14px', display: 'block', marginBottom: '4px' }}>
                Food Name
              </label>
              <input
                type="text"
                placeholder="e.g., chicken breast, banana, oats"
                value={quickAddData.query}
                onChange={(e) => setQuickAddData(prev => ({...prev, query: e.target.value}))}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  color: '#fff',
                  width: '100%'
                }}
              />
            </div>
            <div>
              <label style={{ color: '#fff', fontSize: '14px', display: 'block', marginBottom: '4px' }}>
                Amount (g)
              </label>
              <input
                type="number"
                value={quickAddData.amount}
                onChange={(e) => setQuickAddData(prev => ({...prev, amount: parseInt(e.target.value)}))}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  color: '#fff',
                  width: '100%'
                }}
              />
            </div>
            <div>
              <label style={{ color: '#fff', fontSize: '14px', display: 'block', marginBottom: '4px' }}>
                Meal
              </label>
              <select
                value={quickAddData.meal_type}
                onChange={(e) => setQuickAddData(prev => ({...prev, meal_type: e.target.value}))}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  color: '#fff',
                  width: '100%'
                }}
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <button
              onClick={quickAddFood}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                cursor: 'pointer'
              }}
            >
              Add
            </button>
          </div>
        </div>
      )}

      {/* Daily Progress */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid rgba(255, 215, 0, 0.2)'
      }}>
        <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '20px' }}>
          Daily Progress
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '20px' }}>
          {/* Calories */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: `conic-gradient(${getProgressColor(dailyTotals.calories, dailyTargets.calories)} ${calculateProgress(dailyTotals.calories, dailyTargets.calories)}%, rgba(255,255,255,0.1) 0)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 8px'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column'
              }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                  {Math.round(dailyTotals.calories)}
                </span>
                <span style={{ fontSize: '10px', color: '#bbb' }}>
                  /{dailyTargets.calories}
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '14px', color: '#bbb' }}>Calories</p>
          </div>

          {/* Protein */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: `conic-gradient(#00C851 ${calculateProgress(dailyTotals.protein, dailyTargets.protein)}%, rgba(255,255,255,0.1) 0)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 8px'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column'
              }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                  {Math.round(dailyTotals.protein)}g
                </span>
                <span style={{ fontSize: '10px', color: '#bbb' }}>
                  /{dailyTargets.protein}g
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '14px', color: '#bbb' }}>Protein</p>
          </div>

          {/* Carbs */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: `conic-gradient(#007bff ${calculateProgress(dailyTotals.carbs, dailyTargets.carbs)}%, rgba(255,255,255,0.1) 0)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 8px'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column'
              }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                  {Math.round(dailyTotals.carbs)}g
                </span>
                <span style={{ fontSize: '10px', color: '#bbb' }}>
                  /{dailyTargets.carbs}g
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '14px', color: '#bbb' }}>Carbs</p>
          </div>

          {/* Fat */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: `conic-gradient(#dc3545 ${calculateProgress(dailyTotals.fat, dailyTargets.fat)}%, rgba(255,255,255,0.1) 0)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 8px'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column'
              }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                  {Math.round(dailyTotals.fat)}g
                </span>
                <span style={{ fontSize: '10px', color: '#bbb' }}>
                  /{dailyTargets.fat}g
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '14px', color: '#bbb' }}>Fat</p>
          </div>
        </div>
      </div>

      {/* Meal Logs */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '16px',
        padding: '24px',
        border: '1px solid rgba(255, 215, 0, 0.2)'
      }}>
        <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '20px' }}>
          Meal Logs for {selectedDate}
        </h3>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '32px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(255, 215, 0, 0.3)',
              borderTop: '3px solid #FFD700',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }} />
            <p style={{ color: '#bbb' }}>Loading meal logs...</p>
          </div>
        ) : mealLogs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {mealLogs.map((log) => (
              <div key={log.id} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <h4 style={{ margin: 0, color: '#FFD700', textTransform: 'capitalize' }}>
                      {log.meal_type}
                    </h4>
                    <p style={{ margin: '4px 0 0 0', color: '#bbb', fontSize: '12px' }}>
                      {new Date(log.logged_at).toLocaleTimeString()}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span style={{ 
                      background: 'rgba(255, 215, 0, 0.2)',
                      color: '#FFD700',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}>
                      {Math.round(log.total_nutrition.calories)} cal
                    </span>
                    <button
                      onClick={() => deleteMealLog(log.id)}
                      style={{
                        background: 'rgba(239, 68, 68, 0.2)',
                        color: '#ef4444',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {log.food_items.map((item, index) => (
                    <div key={index} style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <span style={{ color: '#fff', fontWeight: 500 }}>{item.name}</span>
                        <span style={{ color: '#bbb', marginLeft: '8px', fontSize: '12px' }}>
                          {item.amount}{item.unit}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#bbb' }}>
                        {Math.round(item.actual_nutrition?.calories || 0)} cal
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ 
                  display: 'flex', 
                  gap: '16px', 
                  marginTop: '12px', 
                  fontSize: '12px',
                  color: '#bbb'
                }}>
                  <span>P: {Math.round(log.total_nutrition.protein)}g</span>
                  <span>C: {Math.round(log.total_nutrition.carbs)}g</span>
                  <span>F: {Math.round(log.total_nutrition.fat)}g</span>
                  {log.total_nutrition.fiber > 0 && (
                    <span>Fiber: {Math.round(log.total_nutrition.fiber)}g</span>
                  )}
                </div>

                {log.notes && (
                  <p style={{ 
                    margin: '12px 0 0 0', 
                    color: '#bbb', 
                    fontSize: '12px',
                    fontStyle: 'italic'
                  }}>
                    Note: {log.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '32px',
            color: '#bbb'
          }}>
            <Target size={48} color="#FFD700" style={{ margin: '0 auto 16px' }} />
            <p>No meals logged for this date</p>
            <p style={{ fontSize: '14px' }}>Use Quick Add or the Food Database to start logging!</p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default FoodLogger;
