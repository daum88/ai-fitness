import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, Plus, Zap, Apple, Award } from 'lucide-react';

interface FoodItem {
  foodId: string;
  label: string;
  brand?: string;
  category: string;
  image?: string;
  nutrients: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
  measures: Array<{
    uri: string;
    label: string;
    weight: number;
  }>;
}

interface NutritionAnalysis {
  totalNutrients: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
  totalWeight: number;
  dietLabels: string[];
  healthLabels: string[];
  cautions: string[];
  source: string;
}

const FoodDatabase: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFoods, setSelectedFoods] = useState<FoodItem[]>([]);
  const [nutritionAnalysis, setNutritionAnalysis] = useState<NutritionAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const searchFoods = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/nutrition/food/search?q=${encodeURIComponent(query)}&limit=20`);
      const data = await response.json();
      
      console.log('🔍 Food search results:', data);
      setSearchResults(data.foods || []);
    } catch (error) {
      console.error('Food search failed:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const addFood = (food: FoodItem) => {
    if (!selectedFoods.find(f => f.foodId === food.foodId)) {
      setSelectedFoods(prev => [...prev, food]);
    }
  };

  const removeFood = (foodId: string) => {
    setSelectedFoods(prev => prev.filter(f => f.foodId !== foodId));
    setNutritionAnalysis(null);
  };

  const analyzeNutrition = async () => {
    if (selectedFoods.length === 0) return;

    setAnalyzing(true);
    try {
      // Create ingredient list for USDA API
      const ingredients = selectedFoods.map(food => 
        `1 serving ${food.label}${food.brand ? ` (${food.brand})` : ''}`
      );

      const response = await fetch('http://localhost:3001/api/nutrition/food/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ingredients })
      });

      const analysis = await response.json();
      console.log('🧪 Nutrition analysis:', analysis);
      setNutritionAnalysis(analysis);
    } catch (error) {
      console.error('Nutrition analysis failed:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchFoods(searchQuery);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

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
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: 800,
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Food Database
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Search foods and analyze nutrition with USDA API
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{
        position: 'relative',
        marginBottom: '32px'
      }}>
        <Search 
          size={20} 
          style={{
            position: 'absolute',
            left: '16px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#bbb'
          }}
        />
        <input
          type="text"
          placeholder="Search for foods (e.g., 'chicken breast', 'brown rice', 'avocado')..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 215, 0, 0.3)',
            borderRadius: '16px',
            padding: '16px 16px 16px 48px',
            color: '#fff',
            fontSize: '16px',
            backdropFilter: 'blur(10px)'
          }}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        {/* Search Results */}
        <div>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
            Search Results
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
              <p style={{ color: '#bbb' }}>Searching foods...</p>
            </div>
          ) : searchResults.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {searchResults.map((food) => (
                <div key={food.foodId} style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: '16px',
                  padding: '16px',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: 0, color: '#fff', fontSize: '16px' }}>
                      {food.label}
                    </h4>
                    {food.brand && (
                      <p style={{ margin: '4px 0', color: '#bbb', fontSize: '14px' }}>
                        {food.brand}
                      </p>
                    )}
                    <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#bbb', marginTop: '8px' }}>
                      <span>{food.nutrients.calories} cal</span>
                      <span>P: {food.nutrients.protein}g</span>
                      <span>C: {food.nutrients.carbs}g</span>
                      <span>F: {food.nutrients.fat}g</span>
                    </div>
                  </div>
                  <button
                    onClick={() => addFood(food)}
                    style={{
                      background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                      color: '#1a1a1a',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Plus size={16} />
                    Add
                  </button>
                </div>
              ))}
            </div>
          ) : searchQuery ? (
            <div style={{
              textAlign: 'center',
              padding: '32px',
              color: '#bbb'
            }}>
              No foods found for "{searchQuery}"
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '32px',
              color: '#bbb'
            }}>
              Start typing to search for foods...
            </div>
          )}
        </div>

        {/* Selected Foods & Analysis */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ color: '#FFD700', fontSize: '20px', margin: 0 }}>
              Selected Foods ({selectedFoods.length})
            </h3>
            {selectedFoods.length > 0 && (
              <button
                onClick={analyzeNutrition}
                disabled={analyzing}
                style={{
                  background: analyzing ? 'rgba(255, 215, 0, 0.3)' : 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#1a1a1a',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  cursor: analyzing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Zap size={16} />
                {analyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            )}
          </div>

          {selectedFoods.length > 0 ? (
            <div style={{ marginBottom: '32px' }}>
              {selectedFoods.map((food) => (
                <div key={food.foodId} style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: '12px',
                  padding: '12px',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  marginBottom: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h5 style={{ margin: 0, color: '#fff' }}>{food.label}</h5>
                    <p style={{ margin: '4px 0 0 0', color: '#bbb', fontSize: '12px' }}>
                      {food.nutrients.calories} cal | {food.nutrients.protein}g protein
                    </p>
                  </div>
                  <button
                    onClick={() => removeFood(food.foodId)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      color: '#ef4444',
                      border: '1px solid #ef4444',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              borderRadius: '16px',
              padding: '32px',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              textAlign: 'center',
              marginBottom: '32px'
            }}>
              <Apple size={48} color="#FFD700" style={{ margin: '0 auto 16px' }} />
              <p style={{ color: '#bbb', margin: 0 }}>
                Add foods from search results to analyze nutrition
              </p>
            </div>
          )}

          {/* Nutrition Analysis Results */}
          {nutritionAnalysis && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(10px)',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid rgba(255, 215, 0, 0.2)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Award size={20} color="#FFD700" />
                <h4 style={{ margin: 0, color: '#FFD700' }}>
                  Nutrition Analysis
                </h4>
                <span style={{ 
                  background: 'rgba(255, 215, 0, 0.2)', 
                  color: '#FFD700', 
                  padding: '2px 8px', 
                  borderRadius: '12px', 
                  fontSize: '12px' 
                }}>
                  {nutritionAnalysis.source}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ color: '#FFD700', fontSize: '20px', fontWeight: 700, margin: 0 }}>
                    {Math.round(nutritionAnalysis.totalNutrients.calories)}
                  </p>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>Calories</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ color: '#00C851', fontSize: '18px', fontWeight: 700, margin: 0 }}>
                    {Math.round(nutritionAnalysis.totalNutrients.protein)}g
                  </p>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>Protein</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ color: '#007bff', fontSize: '18px', fontWeight: 700, margin: 0 }}>
                    {Math.round(nutritionAnalysis.totalNutrients.carbs)}g
                  </p>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>Carbs</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ color: '#dc3545', fontSize: '18px', fontWeight: 700, margin: 0 }}>
                    {Math.round(nutritionAnalysis.totalNutrients.fat)}g
                  </p>
                  <p style={{ color: '#bbb', fontSize: '12px', margin: 0 }}>Fat</p>
                </div>
              </div>

              {nutritionAnalysis.healthLabels.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <p style={{ color: '#fff', fontSize: '14px', marginBottom: '8px' }}>Health Labels:</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {nutritionAnalysis.healthLabels.slice(0, 6).map((label, index) => (
                      <span key={index} style={{
                        background: 'rgba(0, 200, 81, 0.2)',
                        color: '#00C851',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px'
                      }}>
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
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

export default FoodDatabase;
