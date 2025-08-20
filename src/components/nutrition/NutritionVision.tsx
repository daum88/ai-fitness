import React, { useState, useRef, useCallback } from 'react';
import { Camera, Upload, Zap, CheckCircle, AlertCircle, Eye, Loader } from 'lucide-react';

interface FoodAnalysis {
  foods: Array<{
    name: string;
    portion_estimate: string;
    confidence: number;
    portion_grams: number;
    nutrition: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
    database_match: boolean;
  }>;
  total_nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  analysis_timestamp: string;
  logging_suggestions: string[];
}

const NutritionVision: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quickLogSuccess, setQuickLogSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = reader.result as string;
        // Remove data:image/...;base64, prefix
        const base64Data = base64.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = error => reject(error);
    });
  };

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await fileToBase64(file);
      const dataUrl = `data:${file.type};base64,${base64}`;
      setImage(dataUrl);
      setError(null);
      setAnalysis(null);
      setQuickLogSuccess(false);
    } catch (error) {
      setError('Failed to process image');
    }
  };

  // Start camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Use back camera on mobile
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (error) {
      setError('Camera access denied or not available');
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Capture photo from camera
  const capturePhoto = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    context.drawImage(videoRef.current, 0, 0);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setImage(dataUrl);
    stopCamera();
    setError(null);
    setAnalysis(null);
    setQuickLogSuccess(false);
  };

  // Analyze food image
  const analyzeFood = async () => {
    if (!image) return;

    setLoading(true);
    setError(null);

    try {
      // Extract base64 data
      const base64Data = image.split(',')[1];
      
      const token = localStorage.getItem('token') || 'demo-token';
      const response = await fetch('/api/nutrition/vision/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          image_base64: base64Data,
          user_context: {
            dietary_restrictions: [], // TODO: Get from user profile
            fitness_goals: ['muscle_gain'], // TODO: Get from user profile
            meal_timing: new Date().getHours() < 12 ? 'breakfast' : 
                        new Date().getHours() < 17 ? 'lunch' : 'dinner'
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const data = await response.json();
      setAnalysis(data.analysis);

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to analyze food');
    } finally {
      setLoading(false);
    }
  };

  // Quick log meal
  const quickLogMeal = async () => {
    if (!image) return;

    setLoading(true);
    setError(null);

    try {
      const base64Data = image.split(',')[1];
      const mealType = new Date().getHours() < 12 ? 'breakfast' : 
                     new Date().getHours() < 17 ? 'lunch' : 'dinner';
      
      const token = localStorage.getItem('token') || 'demo-token';
      const response = await fetch('/api/nutrition/vision/quick-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          image_base64: base64Data,
          meal_type: mealType
        })
      });

      if (!response.ok) {
        throw new Error(`Quick log failed: ${response.statusText}`);
      }

      const data = await response.json();
      setAnalysis(data.meal_log);
      setQuickLogSuccess(true);

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to log meal');
    } finally {
      setLoading(false);
    }
  };

  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Eye className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            AI Nutrition Vision
          </h1>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Take a photo of your meal and get instant nutritional analysis with portion estimation, 
          calorie counting, and macro breakdown powered by AI vision technology.
        </p>
      </div>

      {/* Image Capture Section */}
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Camera className="w-5 h-5" />
          Capture Your Meal
        </h2>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          {/* File Upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors"
          >
            <Upload className="w-5 h-5" />
            Upload Photo
          </button>

          {/* Camera Capture */}
          <button
            onClick={isCameraActive ? capturePhoto : startCamera}
            className="flex items-center justify-center gap-2 p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Camera className="w-5 h-5" />
            {isCameraActive ? 'Capture Photo' : 'Use Camera'}
          </button>
        </div>

        {/* Camera View */}
        {isCameraActive && (
          <div className="mb-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full max-w-md mx-auto rounded-lg"
            />
            <button
              onClick={stopCamera}
              className="mt-2 text-sm text-gray-600 hover:text-gray-800"
            >
              Cancel Camera
            </button>
          </div>
        )}

        {/* Image Preview */}
        {image && (
          <div className="text-center mb-4">
            <img
              src={image}
              alt="Food to analyze"
              className="max-w-md mx-auto rounded-lg shadow-md"
            />
          </div>
        )}

        {/* Action Buttons */}
        {image && (
          <div className="flex justify-center gap-3">
            <button
              onClick={analyzeFood}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
              Analyze Nutrition
            </button>
            
            <button
              onClick={quickLogMeal}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              Quick Log Meal
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Success Message */}
      {quickLogSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">Meal logged successfully!</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-red-800">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Analysis Results */}
      {analysis && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Nutrition Analysis</h2>

          {/* Total Nutrition */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold mb-3">Total Nutrition</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{analysis.total_nutrition.calories}</div>
                <div className="text-sm text-gray-600">Calories</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{analysis.total_nutrition.protein}g</div>
                <div className="text-sm text-gray-600">Protein</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{analysis.total_nutrition.carbs}g</div>
                <div className="text-sm text-gray-600">Carbs</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{analysis.total_nutrition.fat}g</div>
                <div className="text-sm text-gray-600">Fat</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{analysis.total_nutrition.fiber}g</div>
                <div className="text-sm text-gray-600">Fiber</div>
              </div>
            </div>
          </div>

          {/* Individual Foods */}
          <div className="space-y-4 mb-6">
            <h3 className="font-semibold">Identified Foods</h3>
            {analysis.foods.map((food, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium capitalize">{food.name}</h4>
                  <span className={`text-sm font-medium ${getConfidenceColor(food.confidence)}`}>
                    {Math.round(food.confidence * 100)}% confident
                  </span>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">
                      <strong>Portion:</strong> {food.portion_estimate} ({food.portion_grams}g)
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>Database Match:</strong> {food.database_match ? '✅ Yes' : '❌ Estimated'}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <div className="font-medium">{food.nutrition.calories}</div>
                      <div className="text-gray-500">cal</div>
                    </div>
                    <div>
                      <div className="font-medium">{food.nutrition.protein}g</div>
                      <div className="text-gray-500">protein</div>
                    </div>
                    <div>
                      <div className="font-medium">{food.nutrition.carbs}g</div>
                      <div className="text-gray-500">carbs</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Suggestions */}
          {analysis.logging_suggestions && analysis.logging_suggestions.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="font-semibold text-yellow-800 mb-2">💡 Suggestions</h3>
              <ul className="list-disc list-inside space-y-1 text-yellow-700">
                {analysis.logging_suggestions.map((suggestion, index) => (
                  <li key={index} className="text-sm">{suggestion}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NutritionVision;
