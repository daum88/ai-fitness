import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChefHat, Sparkles, Clock, DollarSign, Users, AlertCircle } from 'lucide-react';
import { apiService } from '../../services/api';

interface MealPlan {
  meal_plan: {
    overview: {
      goal: string;
      duration_days: number;
      daily_targets: {
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
      };
    };
    days: Array<{
      day: number;
      total_nutrition: {
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        fiber: number;
      };
      meals: Array<{
        meal_type: string;
        name: string;
        description?: string;
        prep_time?: number;
        cook_time?: number;
        nutrition: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          fiber?: number;
        };
        ingredients: string[] | Array<{item: string, amount: string}>;
        instructions?: string[];
      }>;
      snacks?: Array<{
        name: string;
        nutrition: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
        ingredients: string[];
      }>;
    }>;
  };
  shopping_list?: {
    proteins: string[];
    carbs: string[];
    fats: string[];
    vegetables: string[];
    fruits: string[];
    pantry: string[];
  };
  meal_prep_tips?: string[];
}

const MealPlannerIntegrated: React.FC = () => {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [formData, setFormData] = useState({
    goal: 'maintenance',
    dietary_restrictions: [] as string[],
    allergies: [] as string[],
    preferred_cuisines: [] as string[],
    cooking_time: 'medium',
    budget: 'medium',
    days: 7,
    meals_per_day: 3,
    calories_target: '2000',
    protein_target: '150',
    user_profile: {
      weight: '70',
      height: '175',
      age: '30',
      gender: 'male',
      activity_level: 'moderate'
    }
  });

  // Add meal to nutrition tracking
  const addMealToTracking = async (meal: any, dayNumber: number) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch('http://localhost:3001/api/nutrition/add-meal-plan-meal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meal,
          date: today,
          dayNumber
        })
      });

      if (response.ok) {
        const result = await response.json();
        alert(`✅ "${meal.name}" added to today's nutrition tracking!`);
        console.log('Meal added to tracking:', result);
      } else {
        throw new Error('Failed to add meal to tracking');
      }
    } catch (error) {
      console.error('Error adding meal to tracking:', error);
      alert('❌ Failed to add meal to tracking. Please try again.');
    }
  };

  // Add entire day to nutrition tracking
  const addDayToTracking = async (day: any) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch('http://localhost:3001/api/nutrition/add-meal-plan-day', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          day,
          date: today
        })
      });

      if (response.ok) {
        const result = await response.json();
        alert(`✅ All ${result.count} meals from Day ${day.day} added to today's nutrition tracking!`);
        console.log('Day added to tracking:', result);
      } else {
        throw new Error('Failed to add day to tracking');
      }
    } catch (error) {
      console.error('Error adding day to tracking:', error);
      alert('❌ Failed to add day to tracking. Please try again.');
    }
  };

  const handleSaveMealPlan = async () => {
    if (!mealPlan) return;
    
    const planName = prompt('Enter a name for your meal plan:', 'My Meal Plan');
    if (!planName) return;
    
    try {
      setSaving(true);
      const response = await fetch('http://localhost:3001/api/nutrition/save-meal-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mealPlan,
          planName
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save meal plan');
      }

      const result = await response.json();
      alert('✅ Meal plan saved successfully!');
      console.log('💾 Meal plan saved:', result);
    } catch (error) {
      console.error('Failed to save meal plan:', error);
      alert('❌ Failed to save meal plan. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent as keyof typeof prev],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleArrayToggle = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field as keyof typeof prev] as string[]).includes(value)
        ? (prev[field as keyof typeof prev] as string[]).filter(item => item !== value)
        : [...(prev[field as keyof typeof prev] as string[]), value]
    }));
  };

  const generateMealPlan = async () => {
    setLoading(true);
    try {
      const requestData = {
        ...formData,
        calories_target: formData.calories_target ? parseInt(formData.calories_target) : undefined,
        protein_target: formData.protein_target ? parseInt(formData.protein_target) : undefined,
        user_profile: {
          ...formData.user_profile,
          weight: formData.user_profile.weight ? parseFloat(formData.user_profile.weight) : undefined,
          height: formData.user_profile.height ? parseFloat(formData.user_profile.height) : undefined,
          age: formData.user_profile.age ? parseInt(formData.user_profile.age) : undefined
        }
      };

      const response = await fetch('http://localhost:3001/api/nutrition/generate-meal-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        throw new Error('Failed to generate meal plan');
      }

      const plan = await response.json();
      console.log('🍽️ Received meal plan:', plan);
      console.log('🍽️ First meal nutrition:', plan?.meal_plan?.days?.[0]?.meals?.[0]?.nutrition);
      setMealPlan(plan);
      setStep(4);
    } catch (error) {
      console.error('Meal plan generation failed:', error);
      alert('Failed to generate meal plan. Please try again.');
    } finally {
      setLoading(false);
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
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '80px',
            height: '80px',
            border: '4px solid rgba(255, 215, 0, 0.3)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 24px'
          }} />
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '8px' }}>
            Creating Your Personalized Meal Plan
          </h3>
          <p style={{ color: '#bbb', fontSize: '16px' }}>
            Our AI is analyzing your preferences and nutritional needs...
          </p>
        </div>
      </div>
    );
  }

  if (mealPlan) {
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
          <button
            onClick={() => setMealPlan(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFD700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              marginRight: '16px',
              padding: '8px'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 style={{ 
              margin: 0, 
              fontSize: '28px', 
              fontWeight: 800,
              background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Your AI-Generated Meal Plan
            </h1>
            <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
              {mealPlan.meal_plan.overview.duration_days}-day personalized nutrition plan
            </p>
          </div>
        </div>

        {/* Overview */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
            Daily Nutrition Targets
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '16px' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#FFD700', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {mealPlan.meal_plan.overview.daily_targets.calories}
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Calories</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#00C851', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {mealPlan.meal_plan.overview.daily_targets.protein}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Protein</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#007bff', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {mealPlan.meal_plan.overview.daily_targets.carbs}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Carbs</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#dc3545', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {mealPlan.meal_plan.overview.daily_targets.fat}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Fat</p>
            </div>
          </div>
        </div>

        {/* Meal Plan Days */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '20px' }}>
            Meal Plan Schedule
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {mealPlan.meal_plan.days.map((day, index) => (
              <div key={index} style={{
                background: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(10px)',
                borderRadius: '16px',
                padding: '20px',
                border: '1px solid rgba(255, 215, 0, 0.2)'
              }}>
                <h4 style={{ color: '#FFD700', fontSize: '18px', marginBottom: '16px' }}>
                  Day {day.day}
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                  {day.meals.map((meal, mealIndex) => (
                    <div key={mealIndex} style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <ChefHat size={16} color="#FFD700" />
                        <p style={{ color: '#FFD700', fontWeight: 600, margin: 0, textTransform: 'capitalize' }}>
                          {meal.meal_type}
                        </p>
                      </div>
                      <h5 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                        {meal.name}
                      </h5>
                      {meal.description && (
                        <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '8px' }}>
                          {meal.description}
                        </p>
                      )}
                      <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#bbb', marginBottom: '8px' }}>
                        {meal.prep_time && <span>Prep: {meal.prep_time}min</span>}
                        {meal.cook_time && <span>Cook: {meal.cook_time}min</span>}
                        <span>{meal.nutrition?.calories ?? 'N/A'} cal</span>
                      </div>
                      <div style={{ display: 'flex', gap: '12px', fontSize: '11px', marginBottom: '12px' }}>
                        <span style={{ color: '#00C851' }}>P: {meal.nutrition?.protein ?? 'N/A'}g</span>
                        <span style={{ color: '#007bff' }}>C: {meal.nutrition?.carbs ?? 'N/A'}g</span>
                        <span style={{ color: '#dc3545' }}>F: {meal.nutrition?.fat ?? 'N/A'}g</span>
                      </div>
                      
                      {/* Add to Tracking Button */}
                      <button
                        onClick={() => addMealToTracking(meal, day.day)}
                        style={{
                          background: 'linear-gradient(135deg, #00C851 0%, #007e33 100%)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '8px 12px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          width: '100%'
                        }}
                      >
                        Add to Tracking
                      </button>
                    </div>
                  ))}
                </div>
                
                {/* Snacks */}
                {day.snacks && day.snacks.length > 0 && (
                  <div style={{ marginTop: '16px' }}>
                    <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '8px' }}>Snacks:</p>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      {day.snacks.map((snack, snackIndex) => (
                        <div key={snackIndex} style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '8px',
                          padding: '8px 12px',
                          fontSize: '12px'
                        }}>
                          <span style={{ color: '#fff', fontWeight: 500 }}>{snack.name}</span>
                          <span style={{ color: '#bbb', marginLeft: '8px' }}>
                            {snack.nutrition?.calories || 0} cal
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Add Entire Day Button */}
                <div style={{ textAlign: 'center', marginTop: '16px' }}>
                  <button
                    onClick={() => addDayToTracking(day)}
                    style={{
                      background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                      color: '#1a1a1a',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '12px 24px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Add Entire Day to Tracking
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shopping List */}
        {mealPlan.shopping_list && (
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            marginBottom: '32px',
            border: '1px solid rgba(255, 215, 0, 0.2)'
          }}>
            <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
              Shopping List
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              {Object.entries(mealPlan.shopping_list).map(([category, items]) => (
                <div key={category}>
                  <h5 style={{ color: '#fff', textTransform: 'capitalize', marginBottom: '8px' }}>
                    {category}
                  </h5>
                  <ul style={{ color: '#bbb', fontSize: '14px', paddingLeft: '16px', margin: 0 }}>
                    {items.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={handleSaveMealPlan}
            disabled={saving}
            style={{
              background: saving ? 'rgba(0, 200, 81, 0.5)' : 'linear-gradient(135deg, #00C851 0%, #007e33 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '12px 24px',
              fontWeight: 600,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : 1
            }}
          >
            {saving ? 'Saving...' : 'Save Meal Plan'}
          </button>
          <button
            onClick={() => window.print()}
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: '#1a1a1a',
              border: 'none',
              borderRadius: '12px',
              padding: '12px 24px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Print Meal Plan
          </button>
          <button
            onClick={() => setStep(1)}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#FFD700',
              border: '1px solid #FFD700',
              borderRadius: '12px',
              padding: '12px 24px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Create New Plan
          </button>
        </div>
      </div>
    );
  }

  // Rest of the component would include the 3-step form...
  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      <div style={{ textAlign: 'center', marginTop: '100px' }}>
        <h2 style={{ color: '#FFD700', marginBottom: '16px' }}>
          AI Meal Planner
        </h2>
        <p style={{ color: '#bbb', marginBottom: '24px' }}>
          Generate personalized meal plans tailored to your fitness goals.
        </p>
        <button
          onClick={generateMealPlan}
          disabled={loading}
          style={{
            background: loading ? 'rgba(255, 215, 0, 0.5)' : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            color: '#1a1a1a',
            border: 'none',
            borderRadius: '12px',
            padding: '16px 32px',
            fontSize: '18px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Generating...' : 'Generate Meal Plan'}
        </button>
      </div>
    </div>
  );
};

export default MealPlannerIntegrated;
