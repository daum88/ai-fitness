import React, { useState, useRef } from 'react';
import { ArrowLeft, Camera, Upload, User, Target, Activity, Zap, TrendingUp, AlertCircle, CheckCircle, Clock, BarChart3 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { theme } from '../../config/theme';

// Add CSS animation for spinner
const spinKeyframes = `
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`;

// Inject CSS into document
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = spinKeyframes;
  document.head.appendChild(style);
}

interface BodyAnalysisData {
  body_composition: {
    estimated_body_fat_percentage: number;
    confidence_level: string;
    muscle_mass_assessment: string;
    overall_physique_type: string;
  };
  muscle_group_analysis: {
    [key: string]: {
      development: string;
      notes: string;
    };
  };
  areas_for_improvement: Array<{
    area: string;
    priority: string;
    recommendation: string;
  }>;
  strengths: Array<{
    area: string;
    notes: string;
  }>;
  workout_recommendations: {
    primary_focus: string;
    recommended_split: string;
    key_exercises: string[];
    frequency_per_week: number;
    estimated_timeline_months: number;
  };
  nutrition_recommendations: {
    caloric_approach: string;
    protein_grams_per_day: number;
    carb_timing: string;
    fat_intake_notes: string;
    hydration_focus: boolean;
  };
  progress_predictions: {
    realistic_goals_3_months: string;
    realistic_goals_6_months: string;
    realistic_goals_12_months: string;
  };
}

interface PersonalizedPlans {
  workout_plan: {
    overview: {
      split_type: string;
      frequency: number;
      primary_focus: string;
      analysis_based: boolean;
    };
    workouts: Array<{
      day: string;
      target_muscles: string[];
      exercises: string[];
      focus_note: string;
    }>;
    analysis_insights: {
      weak_areas: string[];
      strong_areas: string[];
      recommendations: Array<{ area: string; priority: string; recommendation: string; }>;
    };
  };
  meal_plan: {
    meal_plan: {
      overview: {
        goal: string;
        duration_days: number;
        daily_targets: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          fiber: number;
        };
        body_analysis_adjustments: string[];
      };
      days: Array<{
        day: number;
        total_nutrition: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
        meals: Array<{
          meal_type: string;
          name: string;
          nutrition: {
            calories: number;
            protein: number;
            carbs: number;
            fat: number;
          };
          description: string;
        }>;
        analysis_focus: string;
      }>;
    };
  };
  analysis_integration: {
    targeted_muscle_groups: string[];
    nutrition_focus: string[];
    estimated_timeline: number;
    key_recommendations: Array<{ area: string; priority: string; recommendation: string; }>;
  };
}

const BodyAnalysis: React.FC = () => {
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [userInfo, setUserInfo] = useState({
    height: '',
    weight: '',
    age: '',
    gender: 'male',
    goals: 'general_fitness',
    experience: 'beginner'
  });
  const [analysis, setAnalysis] = useState<BodyAnalysisData | null>(null);
  const [personalizedPlans, setPersonalizedPlans] = useState<PersonalizedPlans | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const steps = [
    'Photo Upload',
    'User Info', 
    'Analysis',
    'Results'
  ];

  // Helper function to convert image to JPEG format
  const convertImageToJPEG = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Set canvas dimensions to match image
        canvas.width = img.width;
        canvas.height = img.height;
        
        // Draw image on canvas
        ctx?.drawImage(img, 0, 0);
        
        // Convert to JPEG blob
        canvas.toBlob((blob) => {
          if (blob) {
            // Create new File object with JPEG format
            const convertedFile = new File([blob], `${file.name.split('.')[0]}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(convertedFile);
          } else {
            reject(new Error('Failed to convert image'));
          }
        }, 'image/jpeg', 0.9); // 90% quality
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  };

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 5) {
      alert('Maximum 5 photos allowed');
      return;
    }

    setConverting(true);
    setError(null);

    try {
      const convertedFiles: File[] = [];
      
      for (const file of files) {
        // Check if file is already a supported format
        const supportedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        
        if (supportedFormats.includes(file.type)) {
          // File is already supported, use as-is
          convertedFiles.push(file);
          console.log(`✅ File ${file.name} is already in supported format: ${file.type}`);
        } else {
          // Convert unsupported format to JPEG
          console.log(`🔄 Converting ${file.name} from ${file.type} to JPEG...`);
          const convertedFile = await convertImageToJPEG(file);
          convertedFiles.push(convertedFile);
          console.log(`✅ Successfully converted ${file.name} to JPEG`);
        }
      }
      
      setSelectedPhotos(convertedFiles);
    } catch (error) {
      console.error('Error converting images:', error);
      setError('Failed to process images. Please try again.');
    } finally {
      setConverting(false);
    }
  };

  const removePhoto = (index: number) => {
    setSelectedPhotos(photos => photos.filter((_, i) => i !== index));
  };

  const handleAnalyze = async () => {
    if (selectedPhotos.length === 0) {
      setError('Please upload at least one photo');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      selectedPhotos.forEach(photo => {
        formData.append('photos', photo);
      });
      
      // Add user info to form data
      Object.entries(userInfo).forEach(([key, value]) => {
        formData.append(key, value);
      });

      const response = await fetch('/api/ai/body-analysis', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`);
      }

      const data = await response.json();
      setAnalysis(data.analysis);
      setPersonalizedPlans(data.personalized_plans);
      setCurrentStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return '#00ff88';
      case 'medium': return '#FFD700';
      case 'low': return '#ff6b6b';
      default: return '#fff';
    }
  };

  const getDevelopmentColor = (development: string) => {
    switch (development) {
      case 'well_developed': return '#00ff88';
      case 'average': return '#FFD700';
      case 'underdeveloped': return '#ff6b6b';
      default: return '#fff';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#ff6b6b';
      case 'medium': return '#FFD700';
      case 'low': return '#00ff88';
      default: return '#fff';
    }
  };

  return (
    <div style={{ 
      background: theme.bg, 
      minHeight: '100vh', 
      padding: '20px',
      color: '#fff'
    }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        marginBottom: '32px',
        maxWidth: 1200,
        margin: '0 auto 32px auto'
      }}>
        <Link to="/ai-coach" style={{ 
          color: '#FFD700', 
          textDecoration: 'none',
          marginRight: '16px'
        }}>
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
          AI Body Composition Analysis
        </h1>
      </div>

      {/* Progress Steps */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '32px',
        maxWidth: 1200,
        margin: '0 auto 32px auto'
      }}>
        {steps.map((step, index) => (
          <div key={step} style={{
            display: 'flex',
            alignItems: 'center',
            margin: '0 16px'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: index <= currentStep ? '#FFD700' : '#333',
              color: index <= currentStep ? '#000' : '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              fontWeight: 'bold'
            }}>
              {index + 1}
            </div>
            <span style={{
              marginLeft: '8px',
              color: index <= currentStep ? '#FFD700' : '#666'
            }}>{step}</span>
          </div>
        ))}
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* Step 0: Photo Upload */}
        {currentStep === 0 && (
          <div style={{
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '24px',
            padding: '32px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <Camera size={48} style={{ color: '#FFD700', marginBottom: '16px' }} />
              <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Upload Your Photos</h2>
              <p style={{ color: '#bbb', fontSize: '16px' }}>
                Upload 1-5 photos for the most accurate analysis. Include front, side, and back views if possible.
              </p>
            </div>

            {/* Photo Guidelines */}
            <div style={{
              background: 'rgba(255, 215, 0, 0.1)',
              border: '1px solid rgba(255, 215, 0, 0.3)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '32px'
            }}>
              <h3 style={{ color: '#FFD700', marginBottom: '16px' }}>📸 Photo Guidelines</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div>
                  <strong>✅ Good Photos:</strong>
                  <ul style={{ margin: '8px 0', paddingLeft: '20px', color: '#bbb' }}>
                    <li>Natural lighting</li>
                    <li>Form-fitting clothes</li>
                    <li>Straight posture</li>
                    <li>Clear, unobstructed view</li>
                  </ul>
                </div>
                <div>
                  <strong>❌ Avoid:</strong>
                  <ul style={{ margin: '8px 0', paddingLeft: '20px', color: '#bbb' }}>
                    <li>Baggy clothing</li>
                    <li>Poor lighting/shadows</li>
                    <li>Blurry images</li>
                    <li>Flexing or unnatural poses</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Upload Area */}
            <div 
              onClick={() => !converting && fileInputRef.current?.click()}
              style={{
                border: '2px dashed rgba(255, 215, 0, 0.3)',
                borderRadius: '16px',
                padding: '48px',
                textAlign: 'center',
                cursor: converting ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                marginBottom: '24px',
                opacity: converting ? 0.6 : 1
              }}
            >
              {converting ? (
                <>
                  <div style={{ 
                    width: '48px', 
                    height: '48px', 
                    border: '4px solid rgba(255, 215, 0, 0.3)',
                    borderTop: '4px solid #FFD700',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 16px'
                  }} />
                  <p style={{ fontSize: '18px', marginBottom: '8px' }}>
                    Converting images to supported format...
                  </p>
                  <p style={{ color: '#bbb', fontSize: '14px' }}>
                    Please wait while we process your photos
                  </p>
                </>
              ) : (
                <>
                  <Upload size={48} style={{ color: '#FFD700', marginBottom: '16px' }} />
                  <p style={{ fontSize: '18px', marginBottom: '8px' }}>
                    Click to upload photos or drag and drop
                  </p>
                  <p style={{ color: '#bbb', fontSize: '14px' }}>
                    Maximum 5 photos, any image format (auto-converted)
                  </p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoSelect}
              style={{ display: 'none' }}
            />

            {/* Selected Photos Preview */}
            {selectedPhotos.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ marginBottom: '16px' }}>Selected Photos ({selectedPhotos.length}/5)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '16px' }}>
                  {selectedPhotos.map((photo, index) => (
                    <div key={index} style={{ position: 'relative' }}>
                      <img
                        src={URL.createObjectURL(photo)}
                        alt={`Preview ${index + 1}`}
                        style={{
                          width: '100%',
                          height: '120px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 215, 0, 0.3)'
                        }}
                      />
                      <button
                        onClick={() => removePhoto(index)}
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          background: 'rgba(255, 0, 0, 0.8)',
                          border: 'none',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          color: '#fff',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Next Button */}
            <button
              onClick={() => setCurrentStep(1)}
              disabled={selectedPhotos.length === 0 || converting}
              style={{
                width: '100%',
                padding: '16px',
                background: (selectedPhotos.length > 0 && !converting) ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' : '#333',
                color: (selectedPhotos.length > 0 && !converting) ? '#000' : '#666',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: (selectedPhotos.length > 0 && !converting) ? 'pointer' : 'not-allowed'
              }}
            >
              {converting ? 'Processing Images...' : 'Continue to User Info'}
            </button>
          </div>
        )}

        {/* Step 1: User Info */}
        {currentStep === 1 && (
          <div style={{
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '24px',
            padding: '32px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <User size={48} style={{ color: '#FFD700', marginBottom: '16px' }} />
              <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Personal Information</h2>
              <p style={{ color: '#bbb', fontSize: '16px' }}>
                This information helps provide more accurate analysis and recommendations.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Height (cm)
                </label>
                <input
                  type="number"
                  value={userInfo.height}
                  onChange={(e) => setUserInfo({ ...userInfo, height: e.target.value })}
                  placeholder="175"
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '16px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Weight (kg)
                </label>
                <input
                  type="number"
                  value={userInfo.weight}
                  onChange={(e) => setUserInfo({ ...userInfo, weight: e.target.value })}
                  placeholder="70"
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '16px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Age
                </label>
                <input
                  type="number"
                  value={userInfo.age}
                  onChange={(e) => setUserInfo({ ...userInfo, age: e.target.value })}
                  placeholder="25"
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '16px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Gender
                </label>
                <select
                  value={userInfo.gender}
                  onChange={(e) => setUserInfo({ ...userInfo, gender: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '16px'
                  }}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Primary Goal
                </label>
                <select
                  value={userInfo.goals}
                  onChange={(e) => setUserInfo({ ...userInfo, goals: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '16px'
                  }}
                >
                  <option value="weight_loss">Weight Loss</option>
                  <option value="muscle_gain">Muscle Gain</option>
                  <option value="general_fitness">General Fitness</option>
                  <option value="strength">Strength Building</option>
                  <option value="endurance">Endurance</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Experience Level
                </label>
                <select
                  value={userInfo.experience}
                  onChange={(e) => setUserInfo({ ...userInfo, experience: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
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
            </div>

            {/* Navigation Buttons */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '32px' }}>
              <button
                onClick={() => setCurrentStep(0)}
                style={{
                  flex: 1,
                  padding: '16px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Back
              </button>
              <button
                onClick={() => setCurrentStep(2)}
                disabled={!userInfo.height || !userInfo.weight || !userInfo.age}
                style={{
                  flex: 1,
                  padding: '16px',
                  background: (userInfo.height && userInfo.weight && userInfo.age) 
                    ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' 
                    : '#333',
                  color: (userInfo.height && userInfo.weight && userInfo.age) ? '#000' : '#666',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: (userInfo.height && userInfo.weight && userInfo.age) ? 'pointer' : 'not-allowed'
                }}
              >
                Start Analysis
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Analysis in Progress */}
        {currentStep === 2 && (
          <div style={{
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '24px',
            padding: '32px',
            textAlign: 'center'
          }}>
            {!loading && !analysis && (
              <>
                <Activity size={48} style={{ color: '#FFD700', marginBottom: '16px' }} />
                <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>Ready for Analysis</h2>
                <p style={{ color: '#bbb', fontSize: '16px', marginBottom: '32px' }}>
                  Our AI will analyze your photos and provide comprehensive body composition insights.
                </p>
                
                {error && (
                  <div style={{
                    background: 'rgba(255, 107, 107, 0.2)',
                    border: '1px solid rgba(255, 107, 107, 0.5)',
                    borderRadius: '8px',
                    padding: '16px',
                    marginBottom: '24px',
                    color: '#ff6b6b'
                  }}>
                    <AlertCircle size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                    {error}
                  </div>
                )}

                <button
                  onClick={handleAnalyze}
                  style={{
                    padding: '16px 32px',
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '18px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    margin: '0 auto'
                  }}
                >
                  <Zap size={20} />
                  Analyze My Body Composition
                </button>
              </>
            )}

            {loading && (
              <>
                <div style={{
                  width: '64px',
                  height: '64px',
                  border: '4px solid rgba(255, 215, 0, 0.3)',
                  borderTop: '4px solid #FFD700',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 24px auto'
                }} />
                <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>Analyzing Your Photos...</h2>
                <p style={{ color: '#bbb', fontSize: '16px' }}>
                  Our AI is examining your body composition, muscle development, and creating personalized recommendations.
                </p>
              </>
            )}
          </div>
        )}

        {/* Step 3: Results */}
        {currentStep === 3 && analysis && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Overview Card */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                <CheckCircle size={48} style={{ color: '#00ff88', marginBottom: '16px' }} />
                <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>Analysis Complete!</h2>
                <p style={{ color: '#bbb', fontSize: '16px' }}>
                  Here's your comprehensive body composition analysis
                </p>
              </div>

              {/* Key Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <div style={{
                  background: 'rgba(255, 215, 0, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center'
                }}>
                  <h3 style={{ color: '#FFD700', marginBottom: '8px' }}>Body Fat %</h3>
                  <div style={{ fontSize: '32px', fontWeight: 'bold' }}>
                    {analysis.body_composition.estimated_body_fat_percentage}%
                  </div>
                  <div style={{ 
                    fontSize: '12px', 
                    color: getConfidenceColor(analysis.body_composition.confidence_level),
                    marginTop: '4px'
                  }}>
                    {analysis.body_composition.confidence_level} confidence
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 255, 136, 0.1)',
                  border: '1px solid rgba(0, 255, 136, 0.3)',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center'
                }}>
                  <h3 style={{ color: '#00ff88', marginBottom: '8px' }}>Muscle Mass</h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', textTransform: 'capitalize' }}>
                    {analysis.body_composition.muscle_mass_assessment.replace('_', ' ')}
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 207, 255, 0.1)',
                  border: '1px solid rgba(0, 207, 255, 0.3)',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center'
                }}>
                  <h3 style={{ color: '#00cfff', marginBottom: '8px' }}>Body Type</h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', textTransform: 'capitalize' }}>
                    {analysis.body_composition.overall_physique_type}
                  </div>
                </div>
              </div>
            </div>

            {/* Muscle Group Analysis */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart3 size={24} />
                Muscle Group Development
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                {Object.entries(analysis.muscle_group_analysis).map(([muscle, data]) => (
                  <div key={muscle} style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '12px',
                    padding: '20px',
                    border: `1px solid ${getDevelopmentColor(data.development)}33`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h4 style={{ textTransform: 'capitalize', fontSize: '18px' }}>{muscle}</h4>
                      <span style={{ 
                        color: getDevelopmentColor(data.development),
                        fontWeight: 'bold',
                        fontSize: '14px',
                        textTransform: 'capitalize'
                      }}>
                        {data.development.replace('_', ' ')}
                      </span>
                    </div>
                    <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
                      {data.notes}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Areas for Improvement */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={24} />
                Areas for Improvement
              </h3>
              
              <div style={{ display: 'grid', gap: '16px' }}>
                {analysis.areas_for_improvement.map((area, index) => (
                  <div key={index} style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '12px',
                    padding: '20px',
                    borderLeft: `4px solid ${getPriorityColor(area.priority)}`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h4 style={{ fontSize: '18px' }}>{area.area}</h4>
                      <span style={{ 
                        color: getPriorityColor(area.priority),
                        fontWeight: 'bold',
                        fontSize: '12px',
                        textTransform: 'uppercase',
                        padding: '4px 8px',
                        background: `${getPriorityColor(area.priority)}22`,
                        borderRadius: '4px'
                      }}>
                        {area.priority} Priority
                      </span>
                    </div>
                    <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>
                      {area.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Workout Recommendations */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={24} />
                Workout Recommendations
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>Primary Focus</h4>
                  <p style={{ fontSize: '16px' }}>{analysis.workout_recommendations.primary_focus}</p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>Recommended Split</h4>
                  <p style={{ fontSize: '16px' }}>{analysis.workout_recommendations.recommended_split}</p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>Frequency</h4>
                  <p style={{ fontSize: '16px' }}>{analysis.workout_recommendations.frequency_per_week} days per week</p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>Timeline</h4>
                  <p style={{ fontSize: '16px' }}>{analysis.workout_recommendations.estimated_timeline_months} months to see significant results</p>
                </div>
              </div>

              <div style={{ marginTop: '20px' }}>
                <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>Key Exercises</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {analysis.workout_recommendations.key_exercises.map((exercise, index) => (
                    <span key={index} style={{
                      background: 'rgba(255, 215, 0, 0.2)',
                      color: '#FFD700',
                      padding: '6px 12px',
                      borderRadius: '16px',
                      fontSize: '14px',
                      textTransform: 'capitalize'
                    }}>
                      {exercise}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Nutrition Recommendations */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                🍎 Nutrition Recommendations
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Caloric Approach</h4>
                  <p style={{ fontSize: '16px', textTransform: 'capitalize' }}>
                    {analysis.nutrition_recommendations.caloric_approach}
                  </p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Daily Protein</h4>
                  <p style={{ fontSize: '16px' }}>
                    {analysis.nutrition_recommendations.protein_grams_per_day}g per day
                  </p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Carb Timing</h4>
                  <p style={{ fontSize: '16px' }}>
                    {analysis.nutrition_recommendations.carb_timing}
                  </p>
                </div>
                <div>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Fat Intake</h4>
                  <p style={{ fontSize: '16px' }}>
                    {analysis.nutrition_recommendations.fat_intake_notes}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress Predictions */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '24px',
              padding: '32px'
            }}>
              <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={24} />
                Progress Timeline
              </h3>
              
              <div style={{ display: 'grid', gap: '20px' }}>
                <div style={{
                  background: 'rgba(0, 255, 136, 0.1)',
                  border: '1px solid rgba(0, 255, 136, 0.3)',
                  borderRadius: '12px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#00ff88', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={16} />
                    3 Months
                  </h4>
                  <p style={{ fontSize: '16px' }}>{analysis.progress_predictions.realistic_goals_3_months}</p>
                </div>
                <div style={{
                  background: 'rgba(255, 215, 0, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#FFD700', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={16} />
                    6 Months
                  </h4>
                  <p style={{ fontSize: '16px' }}>{analysis.progress_predictions.realistic_goals_6_months}</p>
                </div>
                <div style={{
                  background: 'rgba(0, 207, 255, 0.1)',
                  border: '1px solid rgba(0, 207, 255, 0.3)',
                  borderRadius: '12px',
                  padding: '20px'
                }}>
                  <h4 style={{ color: '#00cfff', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={16} />
                    12 Months
                  </h4>
                  <p style={{ fontSize: '16px' }}>{analysis.progress_predictions.realistic_goals_12_months}</p>
                </div>
              </div>
            </div>

            {/* Personalized Plans Based on Body Analysis */}
            {personalizedPlans && (
              <>
                {/* Personalized Workout Plan */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.7)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '24px',
                  padding: '32px'
                }}>
                  <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Target size={24} />
                    🎯 Your Personalized Workout Plan
                  </h3>
                  
                  {/* Workout Overview */}
                  <div style={{
                    background: 'rgba(255, 215, 0, 0.1)',
                    border: '1px solid rgba(255, 215, 0, 0.3)',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '24px'
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                      <div>
                        <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Split Type</h4>
                        <p>{personalizedPlans.workout_plan.overview.split_type}</p>
                      </div>
                      <div>
                        <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Frequency</h4>
                        <p>{personalizedPlans.workout_plan.overview.frequency} days/week</p>
                      </div>
                      <div>
                        <h4 style={{ color: '#FFD700', marginBottom: '8px' }}>Primary Focus</h4>
                        <p>{personalizedPlans.workout_plan.overview.primary_focus}</p>
                      </div>
                    </div>
                  </div>

                  {/* Analysis-Based Insights */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ color: '#FFD700', marginBottom: '16px' }}>📊 Based on Your Body Analysis:</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                      {personalizedPlans.workout_plan.analysis_insights.weak_areas.length > 0 && (
                        <div style={{
                          background: 'rgba(255, 107, 107, 0.1)',
                          border: '1px solid rgba(255, 107, 107, 0.3)',
                          borderRadius: '12px',
                          padding: '16px'
                        }}>
                          <h5 style={{ color: '#ff6b6b', marginBottom: '8px' }}>Priority Areas</h5>
                          <p style={{ fontSize: '14px' }}>
                            {personalizedPlans.workout_plan.analysis_insights.weak_areas.join(', ')}
                          </p>
                        </div>
                      )}
                      {personalizedPlans.workout_plan.analysis_insights.strong_areas.length > 0 && (
                        <div style={{
                          background: 'rgba(0, 255, 136, 0.1)',
                          border: '1px solid rgba(0, 255, 136, 0.3)',
                          borderRadius: '12px',
                          padding: '16px'
                        }}>
                          <h5 style={{ color: '#00ff88', marginBottom: '8px' }}>Strong Areas</h5>
                          <p style={{ fontSize: '14px' }}>
                            {personalizedPlans.workout_plan.analysis_insights.strong_areas.join(', ')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Workout Sessions */}
                  <div>
                    <h4 style={{ color: '#FFD700', marginBottom: '16px' }}>Workout Sessions:</h4>
                    <div style={{ display: 'grid', gap: '16px' }}>
                      {personalizedPlans.workout_plan.workouts.map((workout, index) => (
                        <div key={index} style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '12px',
                          padding: '20px',
                          border: '1px solid rgba(255, 215, 0, 0.2)'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h5 style={{ fontSize: '18px' }}>{workout.day}</h5>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              {workout.target_muscles.map((muscle, idx) => (
                                <span key={idx} style={{
                                  background: 'rgba(255, 215, 0, 0.2)',
                                  color: '#FFD700',
                                  padding: '4px 8px',
                                  borderRadius: '12px',
                                  fontSize: '12px',
                                  textTransform: 'capitalize'
                                }}>
                                  {muscle}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div style={{ marginBottom: '12px' }}>
                            <strong>Exercises:</strong>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                              {workout.exercises.map((exercise, idx) => (
                                <span key={idx} style={{
                                  background: 'rgba(255, 255, 255, 0.1)',
                                  padding: '4px 8px',
                                  borderRadius: '8px',
                                  fontSize: '14px'
                                }}>
                                  {exercise}
                                </span>
                              ))}
                            </div>
                          </div>
                          <p style={{ 
                            fontSize: '14px', 
                            color: '#bbb',
                            fontStyle: 'italic',
                            margin: 0 
                          }}>
                            💡 {workout.focus_note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Personalized Meal Plan */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.7)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '24px',
                  padding: '32px'
                }}>
                  <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    🍎 Your Personalized Nutrition Plan
                  </h3>

                  {/* Nutrition Overview */}
                  <div style={{
                    background: 'rgba(76, 237, 196, 0.1)',
                    border: '1px solid rgba(76, 237, 196, 0.3)',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '24px'
                  }}>
                    <h4 style={{ color: '#4CEDC4', marginBottom: '16px' }}>📊 Daily Nutrition Targets (Based on Analysis)</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '16px' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4CEDC4' }}>
                          {personalizedPlans.meal_plan.meal_plan.overview.daily_targets.calories}
                        </div>
                        <div style={{ fontSize: '12px', color: '#bbb' }}>Calories</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4CEDC4' }}>
                          {personalizedPlans.meal_plan.meal_plan.overview.daily_targets.protein}g
                        </div>
                        <div style={{ fontSize: '12px', color: '#bbb' }}>Protein</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4CEDC4' }}>
                          {personalizedPlans.meal_plan.meal_plan.overview.daily_targets.carbs}g
                        </div>
                        <div style={{ fontSize: '12px', color: '#bbb' }}>Carbs</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4CEDC4' }}>
                          {personalizedPlans.meal_plan.meal_plan.overview.daily_targets.fat}g
                        </div>
                        <div style={{ fontSize: '12px', color: '#bbb' }}>Fat</div>
                      </div>
                    </div>

                    {/* Body Analysis Adjustments */}
                    {personalizedPlans.meal_plan.meal_plan.overview.body_analysis_adjustments.length > 0 && (
                      <div style={{ marginTop: '16px' }}>
                        <h5 style={{ color: '#4CEDC4', marginBottom: '8px' }}>🎯 Analysis-Based Adjustments:</h5>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {personalizedPlans.meal_plan.meal_plan.overview.body_analysis_adjustments.map((adjustment, idx) => (
                            <span key={idx} style={{
                              background: 'rgba(76, 237, 196, 0.2)',
                              color: '#4CEDC4',
                              padding: '4px 12px',
                              borderRadius: '16px',
                              fontSize: '14px',
                              textTransform: 'capitalize'
                            }}>
                              {adjustment.replace('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sample Days */}
                  <div>
                    <h4 style={{ color: '#4CEDC4', marginBottom: '16px' }}>📅 Sample Meal Days:</h4>
                    <div style={{ display: 'grid', gap: '16px' }}>
                      {personalizedPlans.meal_plan.meal_plan.days.slice(0, 3).map((day, index) => (
                        <div key={index} style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '12px',
                          padding: '20px',
                          border: '1px solid rgba(76, 237, 196, 0.2)'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h5 style={{ fontSize: '18px' }}>Day {day.day}</h5>
                            <div style={{ fontSize: '14px', color: '#4CEDC4' }}>
                              {day.total_nutrition.calories} cal | {day.total_nutrition.protein}g protein
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                            {day.meals.map((meal, mealIdx) => (
                              <div key={mealIdx} style={{
                                background: 'rgba(255, 255, 255, 0.05)',
                                borderRadius: '8px',
                                padding: '12px'
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                  <strong style={{ textTransform: 'capitalize', fontSize: '14px' }}>{meal.meal_type}</strong>
                                  <span style={{ fontSize: '12px', color: '#bbb' }}>
                                    {meal.nutrition.calories} cal
                                  </span>
                                </div>
                                <div style={{ fontSize: '16px', marginBottom: '4px' }}>{meal.name}</div>
                                <p style={{ fontSize: '12px', color: '#bbb', margin: 0 }}>
                                  {meal.description}
                                </p>
                              </div>
                            ))}
                          </div>

                          <p style={{ 
                            fontSize: '14px', 
                            color: '#4CEDC4',
                            fontStyle: 'italic',
                            margin: 0 
                          }}>
                            💡 {day.analysis_focus}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Analysis Integration Summary */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.7)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 215, 0, 0.2)',
                  borderRadius: '24px',
                  padding: '32px'
                }}>
                  <h3 style={{ fontSize: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    🔗 How Your Plans Connect to Your Analysis
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                    <div style={{
                      background: 'rgba(255, 215, 0, 0.1)',
                      border: '1px solid rgba(255, 215, 0, 0.3)',
                      borderRadius: '16px',
                      padding: '20px'
                    }}>
                      <h4 style={{ color: '#FFD700', marginBottom: '12px' }}>🎯 Targeted Areas</h4>
                      <p style={{ fontSize: '16px', marginBottom: '8px' }}>
                        Your workout focuses on: <strong>{personalizedPlans.analysis_integration.targeted_muscle_groups.join(', ') || 'Overall development'}</strong>
                      </p>
                      <p style={{ fontSize: '14px', color: '#bbb' }}>
                        These were identified as priority areas in your body composition analysis.
                      </p>
                    </div>

                    <div style={{
                      background: 'rgba(76, 237, 196, 0.1)',
                      border: '1px solid rgba(76, 237, 196, 0.3)',
                      borderRadius: '16px',
                      padding: '20px'
                    }}>
                      <h4 style={{ color: '#4CEDC4', marginBottom: '12px' }}>🍎 Nutrition Focus</h4>
                      <p style={{ fontSize: '16px', marginBottom: '8px' }}>
                        Your meal plan emphasizes: <strong>{personalizedPlans.analysis_integration.nutrition_focus.join(' & ') || 'Balanced nutrition'}</strong>
                      </p>
                      <p style={{ fontSize: '14px', color: '#bbb' }}>
                        Based on your body composition and stated goals.
                      </p>
                    </div>

                    <div style={{
                      background: 'rgba(0, 207, 255, 0.1)',
                      border: '1px solid rgba(0, 207, 255, 0.3)',
                      borderRadius: '16px',
                      padding: '20px'
                    }}>
                      <h4 style={{ color: '#00cfff', marginBottom: '12px' }}>⏱️ Timeline</h4>
                      <p style={{ fontSize: '16px', marginBottom: '8px' }}>
                        Expected results in: <strong>{personalizedPlans.analysis_integration.estimated_timeline} months</strong>
                      </p>
                      <p style={{ fontSize: '14px', color: '#bbb' }}>
                        With consistent adherence to both workout and nutrition plans.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  setCurrentStep(0);
                  setAnalysis(null);
                  setPersonalizedPlans(null);
                  setSelectedPhotos([]);
                }}
                style={{
                  flex: 1,
                  minWidth: '200px',
                  padding: '16px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                New Analysis
              </button>
              <Link
                to="/ai-coach"
                style={{
                  flex: 1,
                  minWidth: '200px',
                  padding: '16px',
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Target size={16} />
                Create Custom Workout Plan
              </Link>
            </div>
          </div>
        )}
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default BodyAnalysis;
