import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  ChefHat, 
  Camera, 
  Calendar, 
  TrendingUp, 
  Target, 
  Apple,
  Utensils,
  BarChart3,
  Sparkles,
  Lightbulb,
  Droplets,
  Clock,
  Pill
} from 'lucide-react';
import FoodSuggestions from '../../components/nutrition/FoodSuggestions';
import NutritionTiming from '../../components/nutrition/NutritionTiming';
import HydrationOptimizer from '../../components/nutrition/HydrationOptimizer';
import SupplementAnalyzer from '../../components/nutrition/SupplementAnalyzer';
import MealPlanner from './MealPlanner';

const Nutrition: React.FC = () => {
  const [dailySummary, setDailySummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'suggestions' | 'timing' | 'hydration' | 'supplements' | 'meal-planner'>('dashboard');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadDailySummary();
    
    // Load user data
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const loadDailySummary = async () => {
    try {
      // In a real app, this would fetch actual data
      setDailySummary({
        date: new Date().toISOString().split('T')[0],
        total_nutrition: {
          calories: 1650,
          protein: 95,
          carbs: 180,
          fat: 65,
          fiber: 22
        },
        daily_targets: {
          calories: 2000,
          protein: 120,
          carbs: 220,
          fat: 75,
          fiber: 30
        },
        meals: {
          breakfast: { logged: true },
          lunch: { logged: true },
          dinner: { logged: false },
          snacks: [{ logged: true }]
        }
      });
      setLoading(false);
    } catch (error) {
      console.error('Failed to load daily summary:', error);
      setLoading(false);
    }
  };

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return '#00C851';
    if (percentage >= 70) return '#FFD700';
    return '#FF4444';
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
        <div style={{ textAlign: 'center' }}>
          <Apple size={48} color="#FFD700" style={{ marginBottom: '16px' }} />
          <p style={{ color: '#ccc', fontSize: '18px' }}>Loading nutrition data...</p>
        </div>
      </div>
    );
  }

  // Show Food Suggestions view
  if (currentView === 'suggestions') {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '20px',
          marginBottom: '0px'
        }}>
          <button
            onClick={() => setCurrentView('dashboard')}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFD700',
              cursor: 'pointer',
              marginRight: '16px',
              padding: '8px'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 700,
            margin: 0,
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Food Suggestions
          </h1>
        </div>
        <FoodSuggestions />
      </div>
    );
  }

  // Show AI Nutrition Tools views
  if (['timing', 'hydration', 'supplements', 'meal-planner'].includes(currentView)) {
    const toolTitles = {
      'timing': 'Nutrition Timing',
      'hydration': 'Hydration Optimizer', 
      'supplements': 'Supplement Analysis',
      'meal-planner': 'AI Meal Planner'
    };

    return (
      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: '#ffffff',
        minHeight: '100vh'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '20px',
          marginBottom: '0px'
        }}>
          <button
            onClick={() => setCurrentView('dashboard')}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFD700',
              cursor: 'pointer',
              marginRight: '16px',
              padding: '8px'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 700,
            margin: 0,
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            {toolTitles[currentView as keyof typeof toolTitles]}
          </h1>
        </div>
        
        <div style={{ padding: '0 20px 20px' }}>
          {currentView === 'timing' && (
            <NutritionTiming 
              workoutType="strength"
              intensity="moderate"
              duration={60}
              goals="muscle_gain"
            />
          )}

          {currentView === 'hydration' && (
            <HydrationOptimizer
              bodyWeight={user?.weight}
              onOptimization={(data: any) => {
                console.log('Hydration optimization data:', data);
              }}
            />
          )}

          {currentView === 'supplements' && (
            <SupplementAnalyzer
              onAnalysis={(data: any) => {
                console.log('Supplement analysis data:', data);
              }}
            />
          )}

          {currentView === 'meal-planner' && (
            <MealPlanner key={`meal-planner-${Date.now()}`} />
          )}
        </div>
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
        marginBottom: '32px'
      }}>
        <Link to="/dashboard" style={{
          color: '#FFD700',
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          marginRight: '16px'
        }}>
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            AI Nutrition Coach
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb', fontSize: '16px' }}>
            Personalized nutrition guidance powered by AI
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      {dailySummary && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{
            color: '#FFD700',
            fontSize: '20px',
            fontWeight: 700,
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Target size={20} />
            Today's Progress
          </h3>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '16px' 
          }}>
            {/* Calories */}
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: `conic-gradient(${getProgressColor(calculateProgress(dailySummary.total_nutrition.calories, dailySummary.daily_targets.calories))} ${calculateProgress(dailySummary.total_nutrition.calories, dailySummary.daily_targets.calories)}%, rgba(255,255,255,0.1) 0)`,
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
                    {dailySummary.total_nutrition.calories}
                  </span>
                  <span style={{ fontSize: '10px', color: '#bbb' }}>
                    /{dailySummary.daily_targets.calories}
                  </span>
                </div>
              </div>
              <p style={{ fontSize: '12px', color: '#bbb', margin: 0 }}>Calories</p>
            </div>

            {/* Protein */}
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: `conic-gradient(${getProgressColor(calculateProgress(dailySummary.total_nutrition.protein, dailySummary.daily_targets.protein))} ${calculateProgress(dailySummary.total_nutrition.protein, dailySummary.daily_targets.protein)}%, rgba(255,255,255,0.1) 0)`,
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
                    {dailySummary.total_nutrition.protein}g
                  </span>
                  <span style={{ fontSize: '10px', color: '#bbb' }}>
                    /{dailySummary.daily_targets.protein}g
                  </span>
                </div>
              </div>
              <p style={{ fontSize: '12px', color: '#bbb', margin: 0 }}>Protein</p>
            </div>

            {/* Carbs */}
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: `conic-gradient(${getProgressColor(calculateProgress(dailySummary.total_nutrition.carbs, dailySummary.daily_targets.carbs))} ${calculateProgress(dailySummary.total_nutrition.carbs, dailySummary.daily_targets.carbs)}%, rgba(255,255,255,0.1) 0)`,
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
                    {dailySummary.total_nutrition.carbs}g
                  </span>
                  <span style={{ fontSize: '10px', color: '#bbb' }}>
                    /{dailySummary.daily_targets.carbs}g
                  </span>
                </div>
              </div>
              <p style={{ fontSize: '12px', color: '#bbb', margin: 0 }}>Carbs</p>
            </div>

            {/* Fat */}
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: `conic-gradient(${getProgressColor(calculateProgress(dailySummary.total_nutrition.fat, dailySummary.daily_targets.fat))} ${calculateProgress(dailySummary.total_nutrition.fat, dailySummary.daily_targets.fat)}%, rgba(255,255,255,0.1) 0)`,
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
                    {dailySummary.total_nutrition.fat}g
                  </span>
                  <span style={{ fontSize: '10px', color: '#bbb' }}>
                    /{dailySummary.daily_targets.fat}g
                  </span>
                </div>
              </div>
              <p style={{ fontSize: '12px', color: '#bbb', margin: 0 }}>Fat</p>
            </div>
          </div>
        </div>
      )}

      {/* Feature Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '20px',
        marginBottom: '32px'
      }}>
        {/* AI Meal Planner */}
        <Link to="/nutrition/meal-planner" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <ChefHat size={24} color="#1a1a1a" />
            </div>
            <h3 style={{
              color: '#FFD700',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              AI Meal Planner
              <Sparkles size={16} />
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Get personalized meal plans based on your goals, preferences, and dietary restrictions. Powered by advanced AI.
            </p>
          </div>
        </Link>

        {/* Saved Meal Plans */}
        <Link to="/nutrition/saved-meal-plans" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(56, 178, 172, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #38B2AC 0%, #2C7A7B 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <Calendar size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#38B2AC',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              My Meal Plans
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              View and manage all your saved meal plans. Access your personalized nutrition schedules.
            </p>
          </div>
        </Link>

        {/* Food Scanner */}
        <Link to="/nutrition/food-scanner" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #00C851 0%, #007E33 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <Camera size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#00C851',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px'
            }}>
              Food Scanner
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Snap a photo of your meal and instantly get detailed nutritional information with AI-powered analysis.
            </p>
          </div>
        </Link>

        {/* Enhanced Food Logger */}
        <Link to="/nutrition/food-logger" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <BarChart3 size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#007bff',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              Daily Food Logger
              <Target size={16} />
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Log meals from the USDA database, track nutrition progress, and see detailed daily analytics.
            </p>
          </div>
        </Link>

        {/* Workout Nutrition */}
        <Link to="/nutrition/workout-nutrition" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <TrendingUp size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#dc3545',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px'
            }}>
              Workout Nutrition
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Get personalized pre and post-workout nutrition recommendations based on your training schedule.
            </p>
          </div>
        </Link>

        {/* Food Database */}
        <Link to="/nutrition/food-database" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <Apple size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#10B981',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              Food Database
              <BarChart3 size={16} />
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Search thousands of foods and get accurate nutrition data powered by the USDA Food Database.
            </p>
          </div>
        </Link>

        {/* Food Suggestions */}
        <div onClick={() => setCurrentView('suggestions')} style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A24 100%)',
              borderRadius: '12px',
              padding: '12px',
              width: 'fit-content',
              marginBottom: '16px'
            }}>
              <Lightbulb size={24} color="#ffffff" />
            </div>
            <h3 style={{
              color: '#FF6B6B',
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              Food Suggestions
              <Sparkles size={16} />
            </h3>
            <p style={{ color: '#bbb', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
              Discover new healthy foods and recipes tailored to your fitness goals and dietary preferences.
            </p>
          </div>
        </div>
      </div>

      {/* AI Nutrition Tools */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '20px',
        padding: '24px',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        marginBottom: '32px'
      }}>
        <h3 style={{
          color: '#FFD700',
          fontSize: '24px',
          fontWeight: 700,
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Sparkles size={24} />
          AI Nutrition Intelligence
        </h3>
        <p style={{ color: '#bbb', marginBottom: '24px', fontSize: '16px' }}>
          Advanced AI-powered nutrition optimization tools
        </p>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '16px',
          marginBottom: '24px'
        }}>
          <button
            onClick={() => setCurrentView('timing')}
            style={{
              background: currentView === 'timing' 
                ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                : 'rgba(255, 255, 255, 0.1)',
              color: currentView === 'timing' ? '#000' : '#fff',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <Clock size={20} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>Nutrition Timing</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Pre & post-workout optimization</div>
            </div>
          </button>

          <button
            onClick={() => setCurrentView('hydration')}
            style={{
              background: currentView === 'hydration' 
                ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                : 'rgba(255, 255, 255, 0.1)',
              color: currentView === 'hydration' ? '#000' : '#fff',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <Droplets size={20} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>Hydration Optimizer</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Environmental & workout hydration</div>
            </div>
          </button>

          <button
            onClick={() => setCurrentView('supplements')}
            style={{
              background: currentView === 'supplements' 
                ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                : 'rgba(255, 255, 255, 0.1)',
              color: currentView === 'supplements' ? '#000' : '#fff',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <Pill size={20} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>Supplement Analysis</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Blood work & recommendations</div>
            </div>
          </button>

          <button
            onClick={() => setCurrentView('meal-planner')}
            style={{
              background: currentView === 'meal-planner' 
                ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
                : 'rgba(255, 255, 255, 0.1)',
              color: currentView === 'meal-planner' ? '#000' : '#fff',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <ChefHat size={20} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>AI Meal Planner</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Training-optimized meal plans</div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Meals */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        borderRadius: '20px',
        padding: '24px',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
      }}>
        <h3 style={{
          color: '#FFD700',
          fontSize: '20px',
          fontWeight: 700,
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Utensils size={20} />
          Today's Meals
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Breakfast */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <p style={{ color: '#fff', fontWeight: 600, margin: 0 }}>Breakfast</p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0 0 0' }}>
                {dailySummary?.meals.breakfast.logged ? 'Logged' : 'Not logged'}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ color: '#FFD700', fontWeight: 600, margin: 0 }}>420 cal</p>
              <p style={{ color: '#bbb', fontSize: '12px', margin: '4px 0 0 0' }}>28g protein</p>
            </div>
          </div>

          {/* Lunch */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <p style={{ color: '#fff', fontWeight: 600, margin: 0 }}>Lunch</p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0 0 0' }}>
                {dailySummary?.meals.lunch.logged ? 'Logged' : 'Not logged'}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ color: '#FFD700', fontWeight: 600, margin: 0 }}>580 cal</p>
              <p style={{ color: '#bbb', fontSize: '12px', margin: '4px 0 0 0' }}>35g protein</p>
            </div>
          </div>

          {/* Dinner */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: dailySummary?.meals.dinner.logged ? 1 : 0.6
          }}>
            <div>
              <p style={{ color: '#fff', fontWeight: 600, margin: 0 }}>Dinner</p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0 0 0' }}>
                {dailySummary?.meals.dinner.logged ? 'Logged' : 'Plan your dinner'}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ color: '#bbb', fontWeight: 600, margin: 0 }}>
                {dailySummary?.meals.dinner.logged ? '650 cal' : 'Not logged'}
              </p>
              {dailySummary?.meals.dinner.logged && (
                <p style={{ color: '#bbb', fontSize: '12px', margin: '4px 0 0 0' }}>32g protein</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Nutrition;
