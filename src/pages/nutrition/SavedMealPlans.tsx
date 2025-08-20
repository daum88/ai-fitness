import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, User, Trash2, Eye, ChefHat } from 'lucide-react';
import { apiService } from '../../services/api';

interface MealPlan {
  id: string;
  user_id: string;
  plan_name: string;
  meal_plan_data: {
    id: string;
    name: string;
    userId: string;
    data: {
      overview: {
        goal: string;
        duration_days: number;
      };
      days: Array<{
        day: number;
        meals: Array<{
          meal_type: string;
          name: string;
        }>;
      }>;
      meals: Record<string, any>;
    };
    createdAt: string;
    startDate: string;
    status: string;
    preferences: any;
    nutritionalSummary: any;
  };
  preferences: any;
  nutritional_summary: any;
  shopping_list: any[];
  start_date: string;
  end_date: string | null;
  calendar_events: any[];
  firebase_synced: boolean;
  created_at: string;
  updated_at: string;
  timestamp: number;
}

const SavedMealPlans: React.FC = () => {
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);

  useEffect(() => {
    loadMealPlans();
  }, []);

    const loadMealPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const plans = await apiService.getMealPlans();
      setMealPlans(plans);
    } catch (err) {
      console.error('Failed to load meal plans:', err);
      setError('Failed to load meal plans. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDurationText = (durationDays: number) => {
    if (durationDays === 1) return '1 day';
    if (durationDays === 7) return '1 week';
    if (durationDays === 14) return '2 weeks';
    if (durationDays === 30) return '1 month';
    return `${durationDays} days`;
  };

  const getMealCount = (plan: MealPlan) => {
    if (plan.meal_plan_data?.data?.meals) {
      return Object.values(plan.meal_plan_data.data.meals).reduce((count, dayMeals) => {
        if (Array.isArray(dayMeals)) {
          return count + dayMeals.length;
        }
        return count + Object.keys(dayMeals).length;
      }, 0);
    }
    return 0;
  };

  if (loading) {
    return (
      <div className="p-6 bg-gray-900 min-h-screen">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-white">Loading meal plans...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-900 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link 
            to="/nutrition" 
            className="flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center">
              <ChefHat className="w-8 h-8 text-blue-500 mr-3" />
              My Meal Plans
            </h1>
            <p className="text-gray-400 mt-1">View and manage your saved meal plans</p>
          </div>
        </div>
        <Link
          to="/nutrition/meal-planner"
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
        >
          Create New Plan
        </Link>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-500 rounded-lg p-4 mb-6">
          <p className="text-red-200">{error}</p>
          <button 
            onClick={loadMealPlans}
            className="mt-2 text-blue-400 hover:text-blue-300 text-sm"
          >
            Try again
          </button>
        </div>
      )}

      {mealPlans.length === 0 && !loading ? (
        <div className="text-center py-20">
          <ChefHat className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No meal plans yet</h3>
          <p className="text-gray-500 mb-6">Create your first meal plan to get started</p>
          <Link
            to="/nutrition/meal-planner"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors inline-flex items-center"
          >
            <ChefHat className="w-5 h-5 mr-2" />
            Create Meal Plan
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          {mealPlans.map((plan) => (
            <div key={plan.id} className="bg-gray-800 rounded-lg p-6 hover:bg-gray-750 transition-colors">
              {/* Plan Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white mb-1">
                    {plan.plan_name}
                  </h3>
                  <p className="text-gray-400 text-sm capitalize">
                    Goal: {plan.meal_plan_data?.data?.overview?.goal?.replace('_', ' ') || 'Not specified'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setSelectedPlan(plan)}
                    className="p-2 text-gray-400 hover:text-blue-400 transition-colors"
                    title="View details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                    title="Delete plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Plan Stats */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-gray-700 rounded-lg">
                  <Calendar className="w-5 h-5 text-blue-400 mx-auto mb-1" />
                  <p className="text-sm text-gray-300">Duration</p>
                  <p className="text-white font-semibold">
                    {getDurationText(plan.meal_plan_data?.data?.overview?.duration_days || 1)}
                  </p>
                </div>
                <div className="text-center p-3 bg-gray-700 rounded-lg">
                  <ChefHat className="w-5 h-5 text-green-400 mx-auto mb-1" />
                  <p className="text-sm text-gray-300">Meals</p>
                  <p className="text-white font-semibold">{getMealCount(plan)}</p>
                </div>
              </div>

              {/* Plan Details */}
              <div className="text-sm text-gray-400 space-y-1 mb-4">
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  Created: {formatDate(plan.created_at)}
                </div>
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Start Date: {formatDate(plan.start_date)}
                </div>
                <div className="flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  Status: <span className="ml-1 capitalize text-green-400">
                    {plan.meal_plan_data?.status || 'active'}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => setSelectedPlan(plan)}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm transition-colors"
                >
                  View Plan
                </button>
                <button className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-sm transition-colors">
                  Add to Calendar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Plan Detail Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">{selectedPlan.plan_name}</h2>
                <button
                  onClick={() => setSelectedPlan(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>

              {selectedPlan.meal_plan_data?.data?.meals && (
                <div className="space-y-6">
                  {Object.entries(selectedPlan.meal_plan_data.data.meals).map(([date, dayMeals]) => (
                    <div key={date} className="bg-gray-700 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-white mb-3">
                        {formatDate(date)}
                      </h3>
                      <div className="space-y-2">
                        {Array.isArray(dayMeals) ? 
                          dayMeals.map((meal, index) => (
                            <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-600 rounded">
                              <span className="text-white">{meal.name}</span>
                              <span className="text-gray-400 text-sm capitalize">{meal.meal_type}</span>
                            </div>
                          )) :
                          Object.entries(dayMeals).map(([mealType, meal]: [string, any]) => (
                            <div key={mealType} className="flex items-center justify-between py-2 px-3 bg-gray-600 rounded">
                              <span className="text-white">{meal?.name || 'Unnamed meal'}</span>
                              <span className="text-gray-400 text-sm capitalize">{mealType}</span>
                            </div>
                          ))
                        }
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SavedMealPlans;
