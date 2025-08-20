import React, { useState } from 'react';
import { Calendar, Clock, Target, ChefHat, Utensils, Plus } from 'lucide-react';

interface MealPlannerProps {
  onPlanGenerated?: (data: MealPlan) => void;
}

interface MealPlan {
  daily_calories: number;
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };
  meal_schedule: Array<{
    meal: string;
    time: string;
    calories: number;
    foods: Array<{
      food: string;
      amount: string;
      calories: number;
      protein: number;
      carbs: number;
      fats: number;
    }>;
    pre_workout?: boolean;
    post_workout?: boolean;
  }>;
  weekly_plan: Array<{
    day: string;
    training_day: boolean;
    adjustments: string;
    total_calories: number;
  }>;
  shopping_list: string[];
  meal_prep_tips: string[];
}

const MealPlanner: React.FC<MealPlannerProps> = ({ onPlanGenerated }) => {
  const [formData, setFormData] = useState({
    goal: 'muscle_gain',
    bodyWeight: 70,
    activityLevel: 'moderate',
    dietaryRestrictions: '',
    trainingSchedule: {
      monday: false,
      tuesday: true,
      wednesday: false,
      thursday: true,
      friday: true,
      saturday: false,
      sunday: false
    },
    mealsPerDay: 4,
    cookingTime: 'moderate',
    budget: 'medium'
  });
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/nutrition/meal-plan/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setMealPlan(data);
        onPlanGenerated?.(data);
      }
    } catch (error) {
      console.error('Error generating meal plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTrainingDayToggle = (day: string) => {
    setFormData({
      ...formData,
      trainingSchedule: {
        ...formData.trainingSchedule,
        [day]: !formData.trainingSchedule[day as keyof typeof formData.trainingSchedule]
      }
    });
  };

  const getMealTypeColor = (meal: string, isPreWorkout?: boolean, isPostWorkout?: boolean) => {
    if (isPreWorkout) return 'bg-green-50 border-green-200 text-green-800';
    if (isPostWorkout) return 'bg-blue-50 border-blue-200 text-blue-800';
    if (meal.toLowerCase().includes('breakfast')) return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    if (meal.toLowerCase().includes('lunch')) return 'bg-orange-50 border-orange-200 text-orange-800';
    if (meal.toLowerCase().includes('dinner')) return 'bg-purple-50 border-purple-200 text-purple-800';
    return 'bg-gray-50 border-gray-200 text-gray-800';
  };

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-6">
        <ChefHat className="w-5 h-5 text-green-600" />
        <h3 className="text-lg font-semibold text-gray-900">AI Meal Planner</h3>
      </div>

      {/* Input Form */}
      <div className="space-y-6 mb-6">
        {/* Basic Info */}
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Goal</label>
            <select
              value={formData.goal}
              onChange={(e) => setFormData({...formData, goal: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="muscle_gain">Muscle Gain</option>
              <option value="fat_loss">Fat Loss</option>
              <option value="maintenance">Maintenance</option>
              <option value="endurance">Endurance</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Body Weight (kg)</label>
            <input
              type="number"
              value={formData.bodyWeight}
              onChange={(e) => setFormData({...formData, bodyWeight: Number(e.target.value)})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Activity Level</label>
            <select
              value={formData.activityLevel}
              onChange={(e) => setFormData({...formData, activityLevel: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="sedentary">Sedentary</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
              <option value="very_active">Very Active</option>
            </select>
          </div>
        </div>

        {/* Training Schedule */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Training Days</label>
          <div className="grid grid-cols-7 gap-2">
            {days.map(day => (
              <button
                key={day}
                type="button"
                onClick={() => handleTrainingDayToggle(day)}
                className={`p-2 text-xs rounded border transition-colors ${
                  formData.trainingSchedule[day as keyof typeof formData.trainingSchedule]
                    ? 'bg-green-100 border-green-300 text-green-800'
                    : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {day.slice(0, 3).toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Preferences */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dietary Restrictions</label>
            <input
              type="text"
              value={formData.dietaryRestrictions}
              onChange={(e) => setFormData({...formData, dietaryRestrictions: e.target.value})}
              placeholder="e.g., vegetarian, gluten-free, dairy-free"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Meals per Day</label>
            <select
              value={formData.mealsPerDay}
              onChange={(e) => setFormData({...formData, mealsPerDay: Number(e.target.value)})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="3">3 Meals</option>
              <option value="4">4 Meals</option>
              <option value="5">5 Meals</option>
              <option value="6">6 Meals</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cooking Time Available</label>
            <select
              value={formData.cookingTime}
              onChange={(e) => setFormData({...formData, cookingTime: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="minimal">Minimal (15 min)</option>
              <option value="moderate">Moderate (30 min)</option>
              <option value="extensive">Extensive (60+ min)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
            <select
              value={formData.budget}
              onChange={(e) => setFormData({...formData, budget: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="low">Budget-Friendly</option>
              <option value="medium">Moderate</option>
              <option value="high">Premium</option>
            </select>
          </div>
        </div>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading}
        className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Generating Meal Plan...' : 'Generate Meal Plan'}
      </button>

      {/* Results */}
      {mealPlan && (
        <div className="mt-6 space-y-6">
          {/* Daily Targets */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-semibold text-green-800 mb-3">Daily Targets</h4>
            <div className="grid md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-green-700">{mealPlan.daily_calories}</div>
                <div className="text-sm text-green-600">Calories</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-700">{mealPlan.macros.protein}g</div>
                <div className="text-sm text-green-600">Protein</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-700">{mealPlan.macros.carbs}g</div>
                <div className="text-sm text-green-600">Carbs</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-700">{mealPlan.macros.fats}g</div>
                <div className="text-sm text-green-600">Fats</div>
              </div>
            </div>
          </div>

          {/* Sample Day Meal Schedule */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Utensils className="w-4 h-4 text-green-600" />
              <h5 className="font-semibold text-gray-900">Sample Day Meal Schedule</h5>
            </div>
            <div className="space-y-3">
              {mealPlan.meal_schedule.map((meal, index) => (
                <div key={index} className={`border rounded-lg p-4 ${getMealTypeColor(meal.meal, meal.pre_workout, meal.post_workout)}`}>
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-2">
                      <h6 className="font-medium">{meal.meal}</h6>
                      {meal.pre_workout && <span className="text-xs px-2 py-1 bg-green-200 rounded">Pre-Workout</span>}
                      {meal.post_workout && <span className="text-xs px-2 py-1 bg-blue-200 rounded">Post-Workout</span>}
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{meal.calories} cal</div>
                      <div className="text-sm flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {meal.time}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    {meal.foods.map((food, foodIndex) => (
                      <div key={foodIndex} className="flex justify-between items-center bg-white bg-opacity-50 rounded p-2">
                        <div>
                          <div className="font-medium">{food.food}</div>
                          <div className="text-sm opacity-75">{food.amount}</div>
                        </div>
                        <div className="text-right text-sm">
                          <div>{food.calories} cal</div>
                          <div className="text-xs">P:{food.protein}g C:{food.carbs}g F:{food.fats}g</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Overview */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-green-600" />
              <h5 className="font-semibold text-gray-900">Weekly Overview</h5>
            </div>
            <div className="grid gap-2">
              {mealPlan.weekly_plan.map((day, index) => (
                <div key={index} className={`flex justify-between items-center p-3 rounded border ${
                  day.training_day ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-2">
                    <span className="font-medium capitalize">{day.day}</span>
                    {day.training_day && (
                      <Target className="w-4 h-4 text-blue-600" />
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{day.total_calories} cal</div>
                    <div className="text-sm text-gray-600">{day.adjustments}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shopping List */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h5 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Shopping List
            </h5>
            <div className="grid md:grid-cols-3 gap-2">
              {mealPlan.shopping_list.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input type="checkbox" className="rounded" />
                  <span className="text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Meal Prep Tips */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h5 className="font-semibold text-yellow-800 mb-3">🍳 Meal Prep Tips</h5>
            <ul className="list-disc list-inside space-y-1 text-yellow-700">
              {mealPlan.meal_prep_tips.map((tip, index) => (
                <li key={index} className="text-sm">{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default MealPlanner;
