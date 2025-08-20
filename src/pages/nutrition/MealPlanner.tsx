import React, { useState, useEffect } from 'react';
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
        ingredients: string[] | Array<{item: string, amount: string}> | Array<{name: string, amount: string, category?: string, estimated_cost?: number, storage?: string}>;
        instructions?: string[];
        recipe?: {
          name?: string;
          description?: string;
          prep_time?: number;
          cook_time?: number;
          ingredients?: string[];
          instructions?: string[];
          tips?: string;
          difficulty?: string;
          recipe_type?: string;
        };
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
    [category: string]: Array<string | {
      name?: string;
      item?: string;
      amount?: string;
      category?: string;
      estimated_cost?: number;
      storage?: string;
    }>;
  };
  meal_prep_tips?: string[];
}

const MealPlanner: React.FC = () => {
  const [step, setStep] = useState(0); // Always start with step 0 for preferences questionnaire
  const [saving, setSaving] = useState(false);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    dietary_restrictions: [] as string[],
    cuisine_preferences: [] as string[],
    cooking_skill: 'beginner',
    budget: 'medium',
    days: 7,
    meals_per_day: 3,
    calories_target: '2000',
    protein_target: '150',
    goal: '',
    cooking_time: '',
    user_profile: {
      weight: '70',
      height: '175',
      age: '30',
      gender: 'male',
      activity_level: 'moderate'
    }
  });

  // Force questionnaire to start from beginning every time
  useEffect(() => {
    console.log('🍽️ MealPlanner mounted, resetting state');
    setStep(0);
    setMealPlan(null);
    setSaving(false);
    setError(null);
    
    // Clear any localStorage that might interfere
    try {
      localStorage.removeItem('mealPlan');
      localStorage.removeItem('mealPlanStep');
    } catch (e) {
      console.log('No localStorage to clear');
    }
  }, []);

  const handleSaveMealPlan = async () => {
    
    const planName = prompt('Enter a name for your meal plan:', 'My Meal Plan');
    if (!planName) return;
    
    // Get start date for meal plan
    const startDate = prompt('Enter start date for your meal plan (YYYY-MM-DD):', 
      new Date().toISOString().split('T')[0]
    );
    if (!startDate) return;
    
    try {
      setSaving(true);
      
      const response = await fetch('http://localhost:3001/api/nutrition/save-meal-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mealPlan: {
            ...mealPlan,
            meals: mealPlan?.meal_plan?.days ? 
              mealPlan.meal_plan.days.reduce((acc: {[key: string]: any}, day) => {
                const dayDate = new Date(startDate);
                dayDate.setDate(dayDate.getDate() + (day.day - 1));
                const dateStr = dayDate.toISOString().split('T')[0];
                
                acc[dateStr] = {
                  breakfast: day.meals.find(m => m.meal_type === 'breakfast') || null,
                  lunch: day.meals.find(m => m.meal_type === 'lunch') || null,
                  dinner: day.meals.find(m => m.meal_type === 'dinner') || null,
                  snacks: day.snacks || []
                };
                return acc;
              }, {}) : {},
            preferences: formData,
            nutritionalSummary: mealPlan?.meal_plan?.overview || {}
          },
          planName,
          startDate
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save meal plan');
      }

      const result = await response.json();
      
      if (result.success) {
        alert('✅ Meal plan saved successfully and added to your calendar!');
        console.log('💾 Meal plan saved with calendar integration:', result);
        
        // Optionally store the plan ID for future reference
        localStorage.setItem('lastMealPlanId', result.planId);
      } else {
        throw new Error(result.message || 'Failed to save meal plan');
      }
      
    } catch (error) {
      console.error('Failed to save meal plan:', error);
      alert('❌ Failed to save meal plan. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    if (field.startsWith('user_profile.')) {
      const profileField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        user_profile: {
          ...prev.user_profile,
          [profileField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleMultiSelect = (field: string, value: string) => {
    setFormData(prev => {
      const currentArray = prev[field as keyof typeof prev] as string[];
      const isSelected = currentArray.includes(value);
      
      return {
        ...prev,
        [field]: isSelected 
          ? currentArray.filter(item => item !== value)
          : [...currentArray, value]
      };
    });
  };

  const generateMealPlan = async () => {
    setSaving(true);
    try {
      // Convert string inputs to numbers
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
      setSaving(false);
    }
  };

  // Debug current state
  console.log('🍽️ MealPlanner render - step:', step, 'mealPlan:', !!mealPlan, 'saving:', saving);

  // Force fresh start if there's any existing meal plan without going through questionnaire
  if (mealPlan && step < 4) {
    console.log('⚠️ Found meal plan without completing questionnaire, resetting');
    setMealPlan(null);
    setStep(0);
  }

  if (error) {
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
          <AlertCircle size={48} color="#FF4444" style={{ marginBottom: '16px' }} />
          <h3 style={{ color: '#FF4444', fontSize: '24px', marginBottom: '8px' }}>
            Something went wrong
          </h3>
          <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '16px' }}>
            {error}
          </p>
          <button
            onClick={() => {
              setError(null);
              setMealPlan(null);
              setStep(0);
            }}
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
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (saving) {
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
                      <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
                        <span style={{ color: '#00C851' }}>P: {meal.nutrition?.protein ?? 'N/A'}g</span>
                        <span style={{ color: '#007bff' }}>C: {meal.nutrition?.carbs ?? 'N/A'}g</span>
                        <span style={{ color: '#dc3545' }}>F: {meal.nutrition?.fat ?? 'N/A'}g</span>
                      </div>
                      
                      {/* Enhanced Recipe Details */}
                      {meal.recipe && (
                        <details style={{ marginTop: '12px', cursor: 'pointer' }}>
                          <summary style={{ 
                            color: '#FFD700', 
                            fontSize: '12px', 
                            fontWeight: 600,
                            marginBottom: '8px'
                          }}>
                            🍳 View Recipe Details
                          </summary>
                          <div style={{ 
                            marginTop: '8px', 
                            padding: '12px', 
                            background: 'rgba(255, 255, 255, 0.03)',
                            borderRadius: '8px',
                            border: '1px solid rgba(255, 215, 0, 0.2)'
                          }}>
                            {meal.recipe.description && (
                              <p style={{ 
                                color: '#bbb', 
                                fontSize: '12px', 
                                marginBottom: '8px',
                                fontStyle: 'italic'
                              }}>
                                {meal.recipe.description}
                              </p>
                            )}
                            
                            <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                              {meal.recipe.prep_time && (
                                <span style={{ color: '#FFD700', fontSize: '11px' }}>
                                  ⏱️ Prep: {meal.recipe.prep_time}min
                                </span>
                              )}
                              {meal.recipe.cook_time && (
                                <span style={{ color: '#FFD700', fontSize: '11px' }}>
                                  🔥 Cook: {meal.recipe.cook_time}min
                                </span>
                              )}
                              {meal.recipe.difficulty && (
                                <span style={{ color: '#FFD700', fontSize: '11px' }}>
                                  📊 {meal.recipe.difficulty}
                                </span>
                              )}
                            </div>

                            {meal.recipe.ingredients && meal.recipe.ingredients.length > 0 && (
                              <div style={{ marginBottom: '12px' }}>
                                <h6 style={{ 
                                  color: '#FFD700', 
                                  fontSize: '12px', 
                                  marginBottom: '6px',
                                  fontWeight: 600
                                }}>
                                  📝 Ingredients:
                                </h6>
                                <ul style={{ 
                                  margin: 0, 
                                  paddingLeft: '16px',
                                  color: '#ccc',
                                  fontSize: '11px'
                                }}>
                                  {meal.recipe.ingredients.map((ingredient, idx) => (
                                    <li key={idx} style={{ marginBottom: '2px' }}>
                                      {ingredient}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {meal.recipe.instructions && meal.recipe.instructions.length > 0 && (
                              <div style={{ marginBottom: '8px' }}>
                                <h6 style={{ 
                                  color: '#FFD700', 
                                  fontSize: '12px', 
                                  marginBottom: '6px',
                                  fontWeight: 600
                                }}>
                                  👨‍🍳 Instructions:
                                </h6>
                                <ol style={{ 
                                  margin: 0, 
                                  paddingLeft: '16px',
                                  color: '#ccc',
                                  fontSize: '11px'
                                }}>
                                  {meal.recipe.instructions.map((instruction, idx) => (
                                    <li key={idx} style={{ marginBottom: '4px', lineHeight: '1.4' }}>
                                      {instruction}
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}

                            {meal.recipe.tips && (
                              <div style={{ 
                                marginTop: '8px',
                                padding: '8px',
                                background: 'rgba(255, 215, 0, 0.1)',
                                borderRadius: '6px',
                                borderLeft: '3px solid #FFD700'
                              }}>
                                <p style={{ 
                                  color: '#FFD700', 
                                  fontSize: '11px', 
                                  margin: 0,
                                  fontWeight: 500
                                }}>
                                  💡 Tip: {meal.recipe.tips}
                                </p>
                              </div>
                            )}
                          </div>
                        </details>
                      )}
                      
                      {/* Fallback ingredients display for meals without detailed recipes */}
                      {!meal.recipe && meal.ingredients && meal.ingredients.length > 0 && (
                        <details style={{ marginTop: '8px' }}>
                          <summary style={{ 
                            color: '#bbb', 
                            fontSize: '11px', 
                            cursor: 'pointer'
                          }}>
                            View Ingredients
                          </summary>
                          <div style={{ marginTop: '4px', fontSize: '10px', color: '#888' }}>
                            {Array.isArray(meal.ingredients) ? (
                              meal.ingredients.map((ingredient, idx) => (
                                <span key={idx}>
                                  {typeof ingredient === 'string' ? ingredient : 
                                   (ingredient as any).item || (ingredient as any).name || 'Unknown ingredient'}
                                  {idx < meal.ingredients.length - 1 ? ', ' : ''}
                                </span>
                              ))
                            ) : (
                              <span>{meal.ingredients}</span>
                            )}
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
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
              {Object.entries(mealPlan.shopping_list).map(([category, items]) => {
                try {
                  return (
                    <div key={category}>
                      <h5 style={{ color: '#fff', textTransform: 'capitalize', marginBottom: '8px' }}>
                        {category}
                      </h5>
                      <ul style={{ color: '#bbb', fontSize: '14px', paddingLeft: '16px', margin: 0 }}>
                        {Array.isArray(items) ? items.map((item, index) => {
                          let displayText = '';
                          
                          try {
                            if (typeof item === 'string') {
                              displayText = item;
                            } else if (typeof item === 'object' && item !== null) {
                              // Handle ingredient objects with various properties
                              const itemObj = item as any;
                              if (itemObj.name) {
                                displayText = itemObj.amount ? `${itemObj.name} (${itemObj.amount})` : itemObj.name;
                              } else if (itemObj.item) {
                                displayText = itemObj.amount ? `${itemObj.item} (${itemObj.amount})` : itemObj.item;
                              } else {
                                // Fallback for unexpected object structure
                                displayText = Object.values(itemObj).filter(v => typeof v === 'string').join(' - ') || 'Unknown item';
                              }
                            } else {
                              displayText = String(item);
                            }
                          } catch (itemError) {
                            console.error('Error processing shopping list item:', item, itemError);
                            displayText = 'Item (parsing error)';
                          }
                          
                          return (
                            <li key={index}>
                              {displayText}
                            </li>
                          );
                        }) : (
                          <li>No items</li>
                        )}
                      </ul>
                    </div>
                  );
                } catch (categoryError) {
                  console.error('Error processing shopping list category:', category, categoryError);
                  return (
                    <div key={category}>
                      <h5 style={{ color: '#fff', textTransform: 'capitalize', marginBottom: '8px' }}>
                        {category}
                      </h5>
                      <p style={{ color: '#bbb', fontSize: '14px' }}>Error loading items</p>
                    </div>
                  );
                }
              })}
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
            onClick={() => {
              setStep(0);
              setMealPlan(null);
              setFormData({
                dietary_restrictions: [] as string[],
                cuisine_preferences: [] as string[],
                cooking_skill: 'beginner',
                budget: 'medium',
                days: 7,
                meals_per_day: 3,
                calories_target: '2000',
                protein_target: '150',
                goal: '',
                cooking_time: '',
                user_profile: {
                  weight: '70',
                  height: '175',
                  age: '30',
                  gender: 'male',
                  activity_level: 'moderate'
                }
              });
            }}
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

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      color: '#ffffff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          position: 'fixed',
          top: '10px',
          right: '10px',
          background: 'rgba(255, 0, 0, 0.8)',
          color: 'white',
          padding: '8px',
          borderRadius: '4px',
          fontSize: '12px',
          zIndex: 9999
        }}>
          Step: {step} | Plan: {mealPlan ? 'Yes' : 'No'} | Saving: {saving ? 'Yes' : 'No'}
        </div>
      )}
      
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
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            AI Meal Planner
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            {step === 0 && "Tell us about your preferences"}
            {step === 1 && "Define your nutrition goals"}
            {step === 2 && "Set your dietary restrictions"}
            {step === 3 && "Complete your profile"}
            {step >= 4 && "Your personalized meal plan"}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '8px',
        height: '8px',
        marginBottom: '32px'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          borderRadius: '8px',
          height: '100%',
          width: `${(step / 4) * 100}%`,
          transition: 'width 0.3s ease'
        }} />
      </div>

      {step === 0 && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '24px' }}>
            🍽️ Let's Create Your Perfect Meal Plan
          </h3>
          <p style={{ color: '#ccc', fontSize: '16px', marginBottom: '32px' }}>
            Tell us about your dietary preferences, cooking skills, and nutrition goals so we can create a personalized meal plan just for you.
          </p>

          {/* Dietary Restrictions */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Dietary Restrictions & Preferences
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
              {['Vegetarian', 'Vegan', 'Keto', 'Paleo', 'Gluten-Free', 'Dairy-Free', 'Low-Carb', 'High-Protein'].map((restriction) => (
                <button
                  key={restriction}
                  onClick={() => handleMultiSelect('dietary_restrictions', restriction)}
                  style={{
                    padding: '12px 16px',
                    border: `2px solid ${formData.dietary_restrictions.includes(restriction) ? '#FFD700' : 'rgba(255, 255, 255, 0.2)'}`,
                    background: formData.dietary_restrictions.includes(restriction) ? 'rgba(255, 215, 0, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                    color: formData.dietary_restrictions.includes(restriction) ? '#FFD700' : '#fff',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {restriction}
                </button>
              ))}
            </div>
          </div>

          {/* Cuisine Preferences */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Favorite Cuisines
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
              {['Italian', 'Mexican', 'Asian', 'Mediterranean', 'American', 'Indian', 'Thai', 'Greek'].map((cuisine) => (
                <button
                  key={cuisine}
                  onClick={() => handleMultiSelect('cuisine_preferences', cuisine)}
                  style={{
                    padding: '12px 16px',
                    border: `2px solid ${formData.cuisine_preferences.includes(cuisine) ? '#FFD700' : 'rgba(255, 255, 255, 0.2)'}`,
                    background: formData.cuisine_preferences.includes(cuisine) ? 'rgba(255, 215, 0, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                    color: formData.cuisine_preferences.includes(cuisine) ? '#FFD700' : '#fff',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {cuisine}
                </button>
              ))}
            </div>
          </div>

          {/* Cooking Skill & Budget */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
            <div>
              <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
                Cooking Skill Level
              </label>
              <select
                value={formData.cooking_skill}
                onChange={(e) => handleInputChange('cooking_skill', e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px'
                }}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
                Budget Level
              </label>
              <select
                value={formData.budget}
                onChange={(e) => handleInputChange('budget', e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px'
                }}
              >
                <option value="low">Budget-Friendly</option>
                <option value="medium">Moderate</option>
                <option value="high">Premium</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => setStep(1)}
            style={{
              width: '100%',
              padding: '16px 32px',
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              border: 'none',
              borderRadius: '12px',
              color: '#000',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'transform 0.2s ease'
            }}
          >
            Continue to Goals →
          </button>
        </div>
      )}

      {step === 1 && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '24px' }}>
            Tell us about your goals
          </h3>

          {/* Primary Goal */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Primary Goal
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              {[
                { value: 'weight_loss', label: 'Weight Loss', desc: 'Create a calorie deficit' },
                { value: 'muscle_gain', label: 'Muscle Gain', desc: 'Optimize for muscle growth' },
                { value: 'maintenance', label: 'Maintenance', desc: 'Maintain current weight' },
                { value: 'performance', label: 'Performance', desc: 'Fuel athletic performance' }
              ].map(goal => (
                <button
                  key={goal.value}
                  onClick={() => handleInputChange('goal', goal.value)}
                  style={{
                    background: formData.goal === goal.value ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: formData.goal === goal.value ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '16px',
                    color: '#fff',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <p style={{ margin: 0, fontWeight: 600, color: formData.goal === goal.value ? '#FFD700' : '#fff' }}>
                    {goal.label}
                  </p>
                  <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#bbb' }}>
                    {goal.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Days */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Plan Duration
            </label>
            <div style={{ display: 'flex', gap: '12px' }}>
              {[3, 7, 14].map(days => (
                <button
                  key={days}
                  onClick={() => handleInputChange('days', days)}
                  style={{
                    background: formData.days === days ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: formData.days === days ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '12px 20px',
                    color: formData.days === days ? '#FFD700' : '#fff',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>

          {/* Continue Button */}
          <button
            onClick={() => setStep(2)}
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: '#1a1a1a',
              border: 'none',
              borderRadius: '12px',
              padding: '16px 32px',
              fontSize: '16px',
              fontWeight: 700,
              cursor: 'pointer',
              width: '100%'
            }}
          >
            Continue to Preferences
          </button>
        </div>
      )}

      {step === 2 && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '24px' }}>
            Dietary Preferences & Restrictions
          </h3>

          {/* Dietary Restrictions */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Dietary Restrictions
            </label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {['vegetarian', 'vegan', 'keto', 'paleo', 'gluten-free', 'dairy-free'].map(restriction => (
                <button
                  key={restriction}
                  onClick={() => handleMultiSelect('dietary_restrictions', restriction)}
                  style={{
                    background: formData.dietary_restrictions.includes(restriction) ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: formData.dietary_restrictions.includes(restriction) ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    color: formData.dietary_restrictions.includes(restriction) ? '#FFD700' : '#fff',
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  {restriction}
                </button>
              ))}
            </div>
          </div>

          {/* Cooking Time */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Cooking Time Preference
            </label>
            <div style={{ display: 'flex', gap: '12px' }}>
              {[
                { value: 'quick', label: 'Quick (15-30 min)', icon: '⚡' },
                { value: 'medium', label: 'Medium (30-60 min)', icon: '⏱️' },
                { value: 'elaborate', label: 'Elaborate (60+ min)', icon: '🍳' }
              ].map(time => (
                <button
                  key={time.value}
                  onClick={() => handleInputChange('cooking_time', time.value)}
                  style={{
                    background: formData.cooking_time === time.value ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: formData.cooking_time === time.value ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    color: formData.cooking_time === time.value ? '#FFD700' : '#fff',
                    cursor: 'pointer',
                    flex: 1,
                    textAlign: 'center'
                  }}
                >
                  <div>{time.icon}</div>
                  <div style={{ fontSize: '14px', marginTop: '4px' }}>{time.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <button
              onClick={() => setStep(1)}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFD700',
                border: '1px solid #FFD700',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                flex: 1
              }}
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#1a1a1a',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                flex: 2
              }}
            >
              Continue to Profile
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '24px' }}>
            Your Profile (Optional)
          </h3>
          <p style={{ color: '#bbb', marginBottom: '24px' }}>
            Help us calculate more accurate nutrition targets by providing your details.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <div>
              <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                Weight (kg)
              </label>
              <input
                type="number"
                placeholder="70"
                value={formData.user_profile.weight}
                onChange={(e) => handleInputChange('user_profile.weight', e.target.value)}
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
            <div>
              <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                Height (cm)
              </label>
              <input
                type="number"
                placeholder="170"
                value={formData.user_profile.height}
                onChange={(e) => handleInputChange('user_profile.height', e.target.value)}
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
            <div>
              <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                Age
              </label>
              <input
                type="number"
                placeholder="30"
                value={formData.user_profile.age}
                onChange={(e) => handleInputChange('user_profile.age', e.target.value)}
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
            <div>
              <label style={{ color: '#fff', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
                Gender
              </label>
              <select
                value={formData.user_profile.gender}
                onChange={(e) => handleInputChange('user_profile.gender', e.target.value)}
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
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          {/* Activity Level */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#fff', fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'block' }}>
              Activity Level
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              {[
                { value: 'sedentary', label: 'Sedentary', desc: 'Little/no exercise' },
                { value: 'light', label: 'Light', desc: '1-3 days/week' },
                { value: 'moderate', label: 'Moderate', desc: '3-5 days/week' },
                { value: 'active', label: 'Active', desc: '6-7 days/week' },
                { value: 'very_active', label: 'Very Active', desc: '2x/day, intense' }
              ].map(level => (
                <button
                  key={level.value}
                  onClick={() => handleInputChange('user_profile.activity_level', level.value)}
                  style={{
                    background: formData.user_profile.activity_level === level.value ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: formData.user_profile.activity_level === level.value ? '2px solid #FFD700' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    padding: '12px 8px',
                    color: formData.user_profile.activity_level === level.value ? '#FFD700' : '#fff',
                    cursor: 'pointer',
                    textAlign: 'center',
                    fontSize: '12px'
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{level.label}</div>
                  <div style={{ color: '#bbb', marginTop: '4px' }}>{level.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <button
              onClick={() => setStep(2)}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFD700',
                border: '1px solid #FFD700',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                flex: 1
              }}
            >
              Back
            </button>
            <button
              onClick={generateMealPlan}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#1a1a1a',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                flex: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Sparkles size={20} />
              Generate My AI Meal Plan
            </button>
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

export default MealPlanner;
