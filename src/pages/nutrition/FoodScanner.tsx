import React, { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, Upload, Sparkles, Scan, AlertCircle, CheckCircle } from 'lucide-react';

interface NutritionAnalysis {
  food_items: Array<{
    name: string;
    portion_estimate: string;
    nutrition: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
      sugar?: number;
      sodium?: number;
    };
    confidence: number;
  }>;
  total_nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  analysis_confidence: number;
  recommendations: string[];
}

const FoodScanner: React.FC = () => {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<NutritionAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
      setCameraMode(true);
      setError(null);
    } catch (err) {
      setError('Failed to access camera. Please check permissions.');
      console.error('Camera access error:', err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraMode(false);
  }, []);

  const captureImage = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageData);
        stopCamera();
      }
    }
  }, [stopCamera]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setCapturedImage(result);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const analyzeFood = async () => {
    if (!capturedImage) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Extract base64 data from the captured image
      const base64Data = capturedImage.split(',')[1];
      
      const token = localStorage.getItem('fitlog_token') || localStorage.getItem('token');
      const response = await fetch('/api/nutrition/vision/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || 'demo'}`
        },
        body: JSON.stringify({ 
          image_base64: base64Data,
          user_context: {
            dietary_restrictions: [],
            fitness_goals: ["general_health"],
            meal_timing: "meal"
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('🍎 Received nutrition analysis:', result);
      
      // The backend now returns the correct structure directly in result.analysis
      const analysis = result.analysis;
      
      if (!analysis || !analysis.food_items) {
        throw new Error('Invalid response format from nutrition API');
      }
      
      const transformedResult: NutritionAnalysis = {
        food_items: analysis.food_items || [],
        total_nutrition: analysis.total_nutrition || {
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          fiber: 0
        },
        analysis_confidence: analysis.analysis_confidence || 0.1,
        recommendations: analysis.recommendations || []
      };
      
      console.log('🔄 Transformed result:', transformedResult);
      setAnalysis(transformedResult);
    } catch (err) {
      setError('Failed to analyze food with AI Vision. Please try again.');
      console.error('AI Food analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setAnalysis(null);
    setError(null);
    stopCamera();
  };

  const saveToLog = async () => {
    if (!analysis) return;
    
    try {
      const token = localStorage.getItem('fitlog_token') || localStorage.getItem('token');
      const response = await fetch('/api/nutrition/vision/save-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || 'demo'}`
        },
        body: JSON.stringify({
          analysis_result: analysis,
          meal_timing: "meal",
          notes: "Logged via AI Food Scanner"
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Food logged successfully:', result);
        alert('Food intake logged successfully to your nutrition diary!');
        reset();
      } else {
        const errorData = await response.json();
        console.error('❌ Server error:', errorData);
        throw new Error(errorData.error || 'Failed to save to nutrition log');
      }
    } catch (err) {
      console.error('Failed to save food log:', err);
      alert('Failed to save to food log. Please try again.');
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
            Analyzing Your Food
          </h3>
          <p style={{ color: '#bbb', fontSize: '16px' }}>
            AI is identifying ingredients and calculating nutrition...
          </p>
        </div>
      </div>
    );
  }

  if (analysis) {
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
          <button
            onClick={reset}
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
              Food Analysis Results
            </h1>
            <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
              Confidence: {Math.round(analysis.analysis_confidence * 100)}%
            </p>
          </div>
        </div>

        {/* Captured Image */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          borderRadius: '20px',
          padding: '20px',
          marginBottom: '24px',
          textAlign: 'center'
        }}>
          <img 
            src={capturedImage!} 
            alt="Captured food"
            style={{
              maxWidth: '100%',
              maxHeight: '300px',
              borderRadius: '12px',
              objectFit: 'cover'
            }}
          />
        </div>

        {/* Total Nutrition Summary */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
            Total Nutrition
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '16px' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#FFD700', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {analysis.total_nutrition.calories}
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Calories</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#00C851', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {Math.round(analysis.total_nutrition.protein)}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Protein</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#007bff', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {Math.round(analysis.total_nutrition.carbs)}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Carbs</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#dc3545', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {Math.round(analysis.total_nutrition.fat)}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Fat</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#6f42c1', fontSize: '24px', fontWeight: 700, margin: 0 }}>
                {Math.round(analysis.total_nutrition.fiber)}g
              </p>
              <p style={{ color: '#bbb', fontSize: '14px', margin: 0 }}>Fiber</p>
            </div>
          </div>
        </div>

        {/* Individual Food Items */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ color: '#FFD700', fontSize: '20px', marginBottom: '16px' }}>
            Identified Foods
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {analysis.food_items.map((item, index) => (
              <div key={index} style={{
                background: 'rgba(0, 0, 0, 0.4)',
                borderRadius: '16px',
                padding: '16px',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h4 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                      {item.name}
                    </h4>
                    <p style={{ color: '#bbb', fontSize: '14px', margin: '4px 0 0 0' }}>
                      Portion: {item.portion_estimate}
                    </p>
                  </div>
                  <div style={{
                    background: item.confidence > 0.7 ? 'rgba(0, 200, 81, 0.2)' : 'rgba(255, 193, 7, 0.2)',
                    color: item.confidence > 0.7 ? '#00C851' : '#FFC107',
                    padding: '4px 8px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600
                  }}>
                    {Math.round(item.confidence * 100)}% confident
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '8px', fontSize: '12px' }}>
                  <span style={{ color: '#FFD700' }}>{item.nutrition.calories} cal</span>
                  <span style={{ color: '#00C851' }}>P: {Math.round(item.nutrition.protein)}g</span>
                  <span style={{ color: '#007bff' }}>C: {Math.round(item.nutrition.carbs)}g</span>
                  <span style={{ color: '#dc3545' }}>F: {Math.round(item.nutrition.fat)}g</span>
                  <span style={{ color: '#6f42c1' }}>Fiber: {Math.round(item.nutrition.fiber)}g</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendations */}
        {analysis.recommendations && analysis.recommendations.length > 0 && (
          <div style={{
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '24px',
            marginBottom: '24px',
            border: '1px solid rgba(0, 200, 81, 0.2)'
          }}>
            <h3 style={{ color: '#00C851', fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={20} />
              AI Recommendations
            </h3>
            <ul style={{ color: '#bbb', lineHeight: '1.6', paddingLeft: '20px', margin: 0 }}>
              {analysis.recommendations.map((rec, index) => (
                <li key={index} style={{ marginBottom: '8px' }}>{rec}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <button
            onClick={saveToLog}
            style={{
              background: 'linear-gradient(135deg, #00C851 0%, #00A142 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '16px 24px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <CheckCircle size={20} />
            Save to Food Log
          </button>
          <button
            onClick={reset}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#FFD700',
              border: '1px solid #FFD700',
              borderRadius: '12px',
              padding: '16px 24px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              flex: 1
            }}
          >
            Scan Another Food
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
            AI Food Scanner
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#bbb' }}>
            Capture or upload a food photo for instant nutrition analysis
          </p>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(220, 53, 69, 0.2)',
          border: '1px solid rgba(220, 53, 69, 0.4)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <AlertCircle size={20} color="#dc3545" />
          <p style={{ margin: 0, color: '#dc3545' }}>{error}</p>
        </div>
      )}

      {!cameraMode && !capturedImage && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{
            background: 'rgba(255, 215, 0, 0.1)',
            borderRadius: '50%',
            width: '100px',
            height: '100px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px'
          }}>
            <Scan size={48} color="#FFD700" />
          </div>
          
          <h3 style={{ color: '#FFD700', fontSize: '24px', marginBottom: '16px' }}>
            Ready to Analyze Your Food?
          </h3>
          <p style={{ color: '#bbb', marginBottom: '32px', lineHeight: '1.6' }}>
            Take a photo or upload an image of your meal, and our AI will instantly identify 
            the foods and calculate detailed nutrition information.
          </p>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={startCamera}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#1a1a1a',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 24px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minWidth: '180px',
                justifyContent: 'center'
              }}
            >
              <Camera size={20} />
              Take Photo
            </button>
            
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFD700',
                border: '1px solid #FFD700',
                borderRadius: '12px',
                padding: '16px 24px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minWidth: '180px',
                justifyContent: 'center'
              }}
            >
              <Upload size={20} />
              Upload Photo
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>
      )}

      {cameraMode && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '20px',
          border: '1px solid rgba(255, 215, 0, 0.2)'
        }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{
              width: '100%',
              height: 'auto',
              borderRadius: '12px',
              marginBottom: '20px'
            }}
          />
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <button
              onClick={captureImage}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#1a1a1a',
                border: 'none',
                borderRadius: '50%',
                width: '60px',
                height: '60px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Camera size={24} />
            </button>
            <button
              onClick={stopCamera}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFD700',
                border: '1px solid #FFD700',
                borderRadius: '12px',
                padding: '16px 24px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {capturedImage && !analysis && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '20px',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          textAlign: 'center'
        }}>
          <img
            src={capturedImage}
            alt="Captured food"
            style={{
              width: '100%',
              maxHeight: '400px',
              objectFit: 'cover',
              borderRadius: '12px',
              marginBottom: '20px'
            }}
          />
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={analyzeFood}
              style={{
                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                color: '#1a1a1a',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 24px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Sparkles size={20} />
              Analyze with AI
            </button>
            <button
              onClick={reset}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFD700',
                border: '1px solid #FFD700',
                borderRadius: '12px',
                padding: '16px 24px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Retake Photo
            </button>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default FoodScanner;
