import React, { useState } from 'react';
import { Droplets, AlertCircle, CheckCircle, Info } from 'lucide-react';

interface HydrationOptimizerProps {
  bodyWeight?: number;
  onOptimization?: (data: HydrationData) => void;
}

interface HydrationData {
  daily_fluid_goal: number;
  pre_exercise: number;
  during_exercise: number;
  post_exercise: number;
  electrolyte_needs: string;
  monitoring_tips: string[];
}

const HydrationOptimizer: React.FC<HydrationOptimizerProps> = ({
  bodyWeight: initialBodyWeight,
  onOptimization
}) => {
  const [formData, setFormData] = useState({
    bodyWeight: initialBodyWeight || 70,
    environmentTemp: 22,
    humidity: 60,
    workoutDuration: 60,
    sweatRate: 500
  });
  const [hydrationData, setHydrationData] = useState<HydrationData | null>(null);
  const [loading, setLoading] = useState(false);

  const handleOptimize = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/nutrition/hydration/optimize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setHydrationData(data);
        onOptimization?.(data);
      }
    } catch (error) {
      console.error('Error optimizing hydration:', error);
    } finally {
      setLoading(false);
    }
  };

  const getHydrationLevel = (amount: number) => {
    if (amount < 2000) return { level: 'Low', color: 'text-red-600', bg: 'bg-red-50' };
    if (amount < 3000) return { level: 'Moderate', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { level: 'High', color: 'text-green-600', bg: 'bg-green-50' };
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-6">
        <Droplets className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Hydration Optimizer</h3>
      </div>

      {/* Input Form */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Body Weight (kg)
          </label>
          <input
            type="number"
            value={formData.bodyWeight}
            onChange={(e) => setFormData({...formData, bodyWeight: Number(e.target.value)})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Environment Temp (°C)
          </label>
          <input
            type="number"
            value={formData.environmentTemp}
            onChange={(e) => setFormData({...formData, environmentTemp: Number(e.target.value)})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Humidity (%)
          </label>
          <input
            type="number"
            value={formData.humidity}
            onChange={(e) => setFormData({...formData, humidity: Number(e.target.value)})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Workout Duration (min)
          </label>
          <input
            type="number"
            value={formData.workoutDuration}
            onChange={(e) => setFormData({...formData, workoutDuration: Number(e.target.value)})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Estimated Sweat Rate (ml/hour)
          </label>
          <input
            type="number"
            value={formData.sweatRate}
            onChange={(e) => setFormData({...formData, sweatRate: Number(e.target.value)})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="500-1500 ml/hour typical range"
          />
        </div>
      </div>

      <button
        onClick={handleOptimize}
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Optimizing...' : 'Optimize Hydration'}
      </button>

      {/* Results */}
      {hydrationData && (
        <div className="mt-6 space-y-4">
          {/* Daily Goal */}
          <div className={`p-4 rounded-lg ${getHydrationLevel(hydrationData.daily_fluid_goal).bg}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-gray-900">Daily Fluid Goal</h4>
                <p className={`text-2xl font-bold ${getHydrationLevel(hydrationData.daily_fluid_goal).color}`}>
                  {hydrationData.daily_fluid_goal} ml
                </p>
                <p className="text-sm text-gray-600">
                  ~{Math.round(hydrationData.daily_fluid_goal / 250)} glasses of water
                </p>
              </div>
              <Droplets className={`w-8 h-8 ${getHydrationLevel(hydrationData.daily_fluid_goal).color}`} />
            </div>
          </div>

          {/* Exercise Hydration Schedule */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-green-50 p-4 rounded-lg">
              <h5 className="font-semibold text-green-800 mb-2">Pre-Exercise</h5>
              <p className="text-2xl font-bold text-green-600">{hydrationData.pre_exercise} ml</p>
              <p className="text-sm text-green-700">2-3 hours before</p>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg">
              <h5 className="font-semibold text-yellow-800 mb-2">During Exercise</h5>
              <p className="text-2xl font-bold text-yellow-600">{hydrationData.during_exercise} ml</p>
              <p className="text-sm text-yellow-700">Every 15 minutes</p>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg">
              <h5 className="font-semibold text-purple-800 mb-2">Post-Exercise</h5>
              <p className="text-2xl font-bold text-purple-600">{hydrationData.post_exercise} ml</p>
              <p className="text-sm text-purple-700">Within 2 hours</p>
            </div>
          </div>

          {/* Electrolyte Recommendation */}
          <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
            {hydrationData.electrolyte_needs === 'recommended' ? (
              <CheckCircle className="w-5 h-5 text-blue-600" />
            ) : (
              <Info className="w-5 h-5 text-gray-600" />
            )}
            <span className="font-medium">Electrolytes:</span>
            <span className={hydrationData.electrolyte_needs === 'recommended' ? 'text-blue-600' : 'text-gray-600'}>
              {hydrationData.electrolyte_needs === 'recommended' ? 'Recommended for this workout' : 'Optional for this workout'}
            </span>
          </div>

          {/* Monitoring Tips */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-gray-600" />
              <h5 className="font-semibold text-gray-800">Monitoring Tips</h5>
            </div>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              {hydrationData.monitoring_tips.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default HydrationOptimizer;
