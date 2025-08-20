import React, { useState } from 'react';
import { Pill, TestTube, TrendingUp, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface SupplementAnalyzerProps {
  onAnalysis?: (data: SupplementAnalysis) => void;
}

interface BloodWork {
  vitaminD: number;
  b12: number;
  iron: number;
  testosterone?: number;
  cortisol?: number;
  crp?: number;
}

interface SupplementAnalysis {
  deficiencies: string[];
  recommendations: Array<{
    supplement: string;
    dosage: string;
    timing: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  interactions: string[];
  monitoring: string[];
  cost_estimate: string;
}

const SupplementAnalyzer: React.FC<SupplementAnalyzerProps> = ({ onAnalysis }) => {
  const [formData, setFormData] = useState({
    goal: 'muscle_gain',
    dietaryRestrictions: '',
    currentSupplements: '',
    bloodWork: {
      vitaminD: 30,
      b12: 400,
      iron: 80,
      testosterone: 500,
      cortisol: 15,
      crp: 1.5
    } as BloodWork
  });
  const [analysis, setAnalysis] = useState<SupplementAnalysis | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/nutrition/supplements/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysis(data);
        onAnalysis?.(data);
      }
    } catch (error) {
      console.error('Error analyzing supplements:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertTriangle className="w-4 h-4" />;
      case 'medium': return <Info className="w-4 h-4" />;
      case 'low': return <CheckCircle className="w-4 h-4" />;
      default: return <Info className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-6">
        <Pill className="w-5 h-5 text-purple-600" />
        <h3 className="text-lg font-semibold text-gray-900">Supplement Analyzer</h3>
      </div>

      {/* Input Form */}
      <div className="space-y-6 mb-6">
        {/* Goal Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Primary Goal
          </label>
          <select
            value={formData.goal}
            onChange={(e) => setFormData({...formData, goal: e.target.value})}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="muscle_gain">Muscle Gain</option>
            <option value="fat_loss">Fat Loss</option>
            <option value="endurance">Endurance</option>
            <option value="strength">Strength</option>
            <option value="general_health">General Health</option>
            <option value="recovery">Recovery</option>
          </select>
        </div>

        {/* Dietary Restrictions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Dietary Restrictions
          </label>
          <input
            type="text"
            value={formData.dietaryRestrictions}
            onChange={(e) => setFormData({...formData, dietaryRestrictions: e.target.value})}
            placeholder="e.g., vegetarian, lactose intolerant, gluten-free"
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Current Supplements */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Current Supplements
          </label>
          <textarea
            value={formData.currentSupplements}
            onChange={(e) => setFormData({...formData, currentSupplements: e.target.value})}
            placeholder="List your current supplements and dosages"
            rows={3}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Blood Work */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TestTube className="w-4 h-4 text-purple-600" />
            <h4 className="font-medium text-gray-900">Blood Work Values</h4>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-600">Vitamin D (ng/mL)</label>
              <input
                type="number"
                value={formData.bloodWork.vitaminD}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, vitaminD: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Normal: 30-100</span>
            </div>

            <div>
              <label className="block text-xs text-gray-600">B12 (pg/mL)</label>
              <input
                type="number"
                value={formData.bloodWork.b12}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, b12: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Normal: 300-900</span>
            </div>

            <div>
              <label className="block text-xs text-gray-600">Iron (μg/dL)</label>
              <input
                type="number"
                value={formData.bloodWork.iron}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, iron: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Normal: 60-170</span>
            </div>

            <div>
              <label className="block text-xs text-gray-600">Testosterone (ng/dL)</label>
              <input
                type="number"
                value={formData.bloodWork.testosterone}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, testosterone: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Normal: 300-1000</span>
            </div>

            <div>
              <label className="block text-xs text-gray-600">Cortisol (μg/dL)</label>
              <input
                type="number"
                value={formData.bloodWork.cortisol}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, cortisol: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Morning: 10-20</span>
            </div>

            <div>
              <label className="block text-xs text-gray-600">CRP (mg/L)</label>
              <input
                type="number"
                step="0.1"
                value={formData.bloodWork.crp}
                onChange={(e) => setFormData({
                  ...formData,
                  bloodWork: {...formData.bloodWork, crp: Number(e.target.value)}
                })}
                className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
              />
              <span className="text-xs text-gray-500">Low risk: &lt;1.0</span>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={handleAnalyze}
        disabled={loading}
        className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Analyzing...' : 'Analyze Supplements'}
      </button>

      {/* Results */}
      {analysis && (
        <div className="mt-6 space-y-6">
          {/* Deficiencies */}
          {analysis.deficiencies.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Detected Deficiencies
              </h4>
              <ul className="list-disc list-inside space-y-1 text-red-700">
                {analysis.deficiencies.map((deficiency, index) => (
                  <li key={index}>{deficiency}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Supplement Recommendations
            </h4>
            <div className="space-y-3">
              {analysis.recommendations.map((rec, index) => (
                <div key={index} className={`border rounded-lg p-4 ${getPriorityColor(rec.priority)}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {getPriorityIcon(rec.priority)}
                        <h5 className="font-medium">{rec.supplement}</h5>
                        <span className="text-xs px-2 py-1 rounded-full bg-white bg-opacity-50">
                          {rec.priority} priority
                        </span>
                      </div>
                      <p className="text-sm mb-1"><strong>Dosage:</strong> {rec.dosage}</p>
                      <p className="text-sm mb-1"><strong>Timing:</strong> {rec.timing}</p>
                      <p className="text-sm">{rec.reason}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactions */}
          {analysis.interactions.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Potential Interactions</h4>
              <ul className="list-disc list-inside space-y-1 text-yellow-700">
                {analysis.interactions.map((interaction, index) => (
                  <li key={index}>{interaction}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Monitoring */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">📊 Monitoring Recommendations</h4>
            <ul className="list-disc list-inside space-y-1 text-blue-700">
              {analysis.monitoring.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Cost Estimate */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-2">💰 Estimated Monthly Cost</h4>
            <p className="text-gray-700">{analysis.cost_estimate}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplementAnalyzer;
