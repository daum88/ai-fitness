import React, { useState, useEffect } from 'react';
import { Clock, Zap, Target, Droplet } from 'lucide-react';

interface NutritionTimingProps {
  workoutType: string;
  intensity: string;
  duration: number;
  goals: string;
}

interface TimingRecommendation {
  workout_type: string;
  intensity_level: string;
  duration_minutes: number;
  user_goals: string;
  pre_workout: {
    timing: string;
    carbs: string;
    protein: string;
    recommendations: string[];
    optimized_timing: string;
    hydration: string;
  };
  during_workout: {
    timing: string;
    hydration: string;
    carbs: string;
  };
  post_workout: {
    timing: string;
    carbs: string;
    protein: string;
    recommendations: string[];
    optimized_timing: string;
    hydration: string;
  };
  ai_recommendations: string[];
}

const NutritionTiming: React.FC<NutritionTimingProps> = ({
  workoutType,
  intensity,
  duration,
  goals
}) => {
  const [timing, setTiming] = useState<TimingRecommendation | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (workoutType && intensity && duration && goals) {
      fetchRecommendations();
    }
  }, [workoutType, intensity, duration, goals]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        intensity: intensity,
        duration: duration.toString(),
        goals: goals
      });
      
      const response = await fetch(`/api/nutrition/timing/${workoutType}?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTiming(data);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!timing) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Optimal Nutrition Timing</h3>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Pre-Workout */}
        <div className="border rounded-lg p-4 bg-green-50">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-green-600" />
            <h4 className="font-semibold text-green-800">Pre-Workout</h4>
          </div>
          
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">Timing:</span> {timing.pre_workout.optimized_timing}</p>
            <p><span className="font-medium">Carbs:</span> {timing.pre_workout.carbs}</p>
            <p><span className="font-medium">Protein:</span> {timing.pre_workout.protein}</p>
            
            <div className="mt-3">
              <p className="font-medium text-gray-700 mb-1">Recommendations:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                {timing.pre_workout.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
            
            <div className="flex items-center gap-1 mt-2 text-blue-600">
              <Droplet className="w-3 h-3" />
              <span className="text-xs">{timing.pre_workout.hydration}</span>
            </div>
          </div>
        </div>

        {/* During Workout */}
        <div className="border rounded-lg p-4 bg-yellow-50">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-yellow-600" />
            <h4 className="font-semibold text-yellow-800">During Workout</h4>
          </div>
          
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">Timing:</span> {timing.during_workout.timing}</p>
            <p><span className="font-medium">Carbs:</span> {timing.during_workout.carbs}</p>
            
            <div className="flex items-center gap-1 mt-2 text-blue-600">
              <Droplet className="w-3 h-3" />
              <span className="text-xs">{timing.during_workout.hydration}</span>
            </div>
          </div>
        </div>

        {/* Post-Workout */}
        <div className="border rounded-lg p-4 bg-purple-50">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-purple-600" />
            <h4 className="font-semibold text-purple-800">Post-Workout</h4>
          </div>
          
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">Timing:</span> {timing.post_workout.optimized_timing}</p>
            <p><span className="font-medium">Carbs:</span> {timing.post_workout.carbs}</p>
            <p><span className="font-medium">Protein:</span> {timing.post_workout.protein}</p>
            
            <div className="mt-3">
              <p className="font-medium text-gray-700 mb-1">Recommendations:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                {timing.post_workout.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
            
            <div className="flex items-center gap-1 mt-2 text-blue-600">
              <Droplet className="w-3 h-3" />
              <span className="text-xs">{timing.post_workout.hydration}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      {timing.ai_recommendations.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">🤖 AI Recommendations</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-blue-700">
            {timing.ai_recommendations.map((rec, index) => (
              <li key={index}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NutritionTiming;
