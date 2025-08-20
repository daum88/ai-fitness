import React, { useState, useEffect } from 'react';
import { theme } from '../../config/theme';
import { Utensils, Clock, Users, Star, RefreshCw, Search, Filter } from 'lucide-react';

interface FoodSuggestion {
  name: string;
  category: string;
  calories_per_100g: number;
  benefits: string;
  serving_suggestions: string;
}

interface Recipe {
  name: string;
  prep_time: string;
  cook_time: string;
  servings: number;
  difficulty: string;
  ingredients: string[];
  instructions: string[];
  nutrition_per_serving: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  tags: string[];
}

interface SuggestionsData {
  food_suggestions: FoodSuggestion[];
  recipes: Recipe[];
}

const FoodSuggestions: React.FC = () => {
  const [suggestions, setSuggestions] = useState<SuggestionsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    dietary_preferences: '',
    goal: '',
    cuisine: '',
    meal_type: ''
  });
  const [showFilters, setShowFilters] = useState(false);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await fetch(`http://localhost:3001/api/nutrition/suggestions?${params}`);
      const data = await response.json();
      setSuggestions(data);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    fetchSuggestions();
    setShowFilters(false);
  };

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'protein': return '#FF6B6B';
      case 'carbs': return '#4ECDC4';
      case 'vegetable': return '#45B7D1';
      case 'fruit': return '#96CEB4';
      case 'healthy_fat': return '#FFEAA7';
      default: return '#DDA0DD';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'easy': return '#45B7D1';
      case 'medium': return '#FFEAA7';
      case 'hard': return '#FF6B6B';
      default: return '#DDA0DD';
    }
  };

  return (
    <div style={{ padding: '20px', color: '#fff' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '25px'
      }}>
        <div>
          <h2 style={{
            fontSize: '28px',
            fontWeight: 'bold',
            margin: 0,
            marginBottom: '8px',
            background: 'linear-gradient(135deg, #FFD700, #FFA500)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Food Suggestions & Recipes
          </h2>
          <p style={{ color: '#B0B0B0', margin: 0 }}>
            Discover new foods and recipes tailored to your fitness goals
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{
              padding: '12px 16px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '12px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px'
            }}
          >
            <Filter size={16} />
            Filters
          </button>
          
          <button
            onClick={fetchSuggestions}
            disabled={loading}
            style={{
              padding: '12px 16px',
              background: loading ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 215, 0, 0.2)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '12px',
              color: loading ? '#666' : '#FFD700',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px'
            }}
          >
            <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '25px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginBottom: '15px'
          }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#B0B0B0' }}>
                Dietary Preference
              </label>
              <select
                value={filters.dietary_preferences}
                onChange={(e) => handleFilterChange('dietary_preferences', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px'
                }}
              >
                <option value="">Any</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="keto">Keto</option>
                <option value="paleo">Paleo</option>
                <option value="mediterranean">Mediterranean</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#B0B0B0' }}>
                Fitness Goal
              </label>
              <select
                value={filters.goal}
                onChange={(e) => handleFilterChange('goal', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px'
                }}
              >
                <option value="">Any</option>
                <option value="weight loss">Weight Loss</option>
                <option value="muscle gain">Muscle Gain</option>
                <option value="maintenance">Maintenance</option>
                <option value="endurance">Endurance</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#B0B0B0' }}>
                Cuisine
              </label>
              <select
                value={filters.cuisine}
                onChange={(e) => handleFilterChange('cuisine', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px'
                }}
              >
                <option value="">Any</option>
                <option value="mediterranean">Mediterranean</option>
                <option value="asian">Asian</option>
                <option value="mexican">Mexican</option>
                <option value="italian">Italian</option>
                <option value="american">American</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#B0B0B0' }}>
                Meal Type
              </label>
              <select
                value={filters.meal_type}
                onChange={(e) => handleFilterChange('meal_type', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px'
                }}
              >
                <option value="">Any</option>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
          </div>

          <button
            onClick={applyFilters}
            style={{
              padding: '10px 20px',
              background: 'rgba(255, 215, 0, 0.2)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '8px',
              color: '#FFD700',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            Apply Filters
          </button>
        </div>
      )}

      {loading ? (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          fontSize: '18px',
          color: '#B0B0B0'
        }}>
          Loading suggestions...
        </div>
      ) : suggestions ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
          {/* Food Suggestions */}
          <div>
            <h3 style={{
              fontSize: '22px',
              fontWeight: 'bold',
              marginBottom: '20px',
              color: '#FFD700',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <Utensils size={24} />
              Food Suggestions
            </h3>
            
            <div style={{ display: 'grid', gap: '15px' }}>
              {suggestions.food_suggestions?.map((food, index) => (
                <div
                  key={index}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    position: 'relative'
                  }}
                >
                  <div style={{
                    position: 'absolute',
                    top: '15px',
                    right: '15px',
                    background: getCategoryColor(food.category),
                    color: '#000',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    textTransform: 'capitalize'
                  }}>
                    {food.category}
                  </div>
                  
                  <h4 style={{
                    fontSize: '18px',
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    color: '#fff',
                    paddingRight: '80px'
                  }}>
                    {food.name}
                  </h4>
                  
                  <div style={{
                    fontSize: '14px',
                    color: '#FFD700',
                    marginBottom: '10px',
                    fontWeight: '600'
                  }}>
                    {food.calories_per_100g} cal per 100g
                  </div>
                  
                  <p style={{
                    fontSize: '14px',
                    color: '#B0B0B0',
                    lineHeight: '1.5',
                    marginBottom: '10px'
                  }}>
                    {food.benefits}
                  </p>
                  
                  <div style={{
                    fontSize: '13px',
                    color: '#4ECDC4',
                    fontStyle: 'italic'
                  }}>
                    💡 {food.serving_suggestions}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recipes */}
          <div>
            <h3 style={{
              fontSize: '22px',
              fontWeight: 'bold',
              marginBottom: '20px',
              color: '#FFD700',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <Star size={24} />
              Recipe Ideas
            </h3>
            
            <div style={{ display: 'grid', gap: '20px' }}>
              {suggestions.recipes?.map((recipe, index) => (
                <div
                  key={index}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '15px'
                  }}>
                    <h4 style={{
                      fontSize: '18px',
                      fontWeight: 'bold',
                      color: '#fff',
                      margin: 0
                    }}>
                      {recipe.name}
                    </h4>
                    
                    <div style={{
                      background: getDifficultyColor(recipe.difficulty),
                      color: '#000',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      textTransform: 'capitalize'
                    }}>
                      {recipe.difficulty}
                    </div>
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    gap: '15px',
                    marginBottom: '15px',
                    fontSize: '14px',
                    color: '#B0B0B0'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={14} />
                      {recipe.prep_time}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Users size={14} />
                      {recipe.servings} servings
                    </div>
                  </div>
                  
                  <div style={{
                    background: 'rgba(255, 215, 0, 0.1)',
                    borderRadius: '12px',
                    padding: '12px',
                    marginBottom: '15px'
                  }}>
                    <div style={{
                      fontSize: '14px',
                      color: '#FFD700',
                      fontWeight: 'bold',
                      marginBottom: '5px'
                    }}>
                      Nutrition per serving:
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: '8px',
                      fontSize: '12px',
                      color: '#fff'
                    }}>
                      <div>Cal: {recipe.nutrition_per_serving.calories}</div>
                      <div>P: {recipe.nutrition_per_serving.protein}g</div>
                      <div>C: {recipe.nutrition_per_serving.carbs}g</div>
                      <div>F: {recipe.nutrition_per_serving.fat}g</div>
                      <div>Fiber: {recipe.nutrition_per_serving.fiber}g</div>
                    </div>
                  </div>
                  
                  {recipe.tags && (
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px'
                    }}>
                      {recipe.tags.map((tag, tagIndex) => (
                        <span
                          key={tagIndex}
                          style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            color: '#4ECDC4',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '11px'
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          color: '#B0B0B0',
          fontSize: '16px'
        }}>
          Click "Refresh" to get personalized food suggestions
        </div>
      )}
    </div>
  );
};

export default FoodSuggestions;
