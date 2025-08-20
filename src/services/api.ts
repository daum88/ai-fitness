// API Service for AI Fitness App
import { auth } from '../config/firebase';

class APIService {
  private baseURL = 'http://localhost:3001/api';

  constructor() {
    // Token is retrieved dynamically in requests
  }

  private async getFirebaseToken(): Promise<string | null> {
    try {
      // First check if we have a Firebase user
      const currentUser = auth.currentUser;
      if (!currentUser) {
        console.log('⚠️ No Firebase user logged in');
        const jwtToken = localStorage.getItem('authToken');
        console.log('🔑 Using fallback JWT token:', jwtToken ? 'Token exists' : 'No token found');
        return jwtToken; // Fall back to stored JWT token
      }
      
      // Get ID token from Firebase
      console.log('🔄 Getting fresh Firebase ID token...');
      const token = await currentUser.getIdToken(true);
      console.log('🔑 Firebase ID token retrieved:', token.substring(0, 10) + '...');
      return token;
    } catch (error) {
      console.error('⚠️ Failed to get Firebase token:', error);
      const jwtToken = localStorage.getItem('authToken');
      console.log('🔑 Using fallback JWT token after error:', jwtToken ? 'Token exists' : 'No token found');
      return jwtToken; // Fall back to stored JWT token
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const token = await this.getFirebaseToken();
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      ...options,
    };

    try {
      console.log(`🔄 API Request: ${options.method || 'GET'} ${endpoint}`);
      const response = await fetch(url, config);
      
      if (!response.ok) {
        // Try to get more detailed error information
        let errorBody: any = {};
        try {
          errorBody = await response.json();
        } catch (e) {
          // Ignore if we can't parse the error body
        }
        
        const errorMessage = errorBody?.error || `Server returned ${response.status}`;
        console.error(`❌ API Error (${response.status}):`, errorMessage);
        
        throw new Error(`API Error: ${response.status} - ${errorMessage}`);
      }

      return response.json();
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.error('❌ Network error - server might be down or unreachable');
        throw new Error('Network error. Please check your connection or try again later.');
      }
      throw error;
    }
  }

  // Auth methods
  async login(email: string, password: string) {
    const response = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('authToken', response.token);
    return response;
  }

  async getUserProfile() {
    return this.request<any>('/auth/me');
  }

  async updateProfile(data: any) {
    return this.request<any>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Registration
  async register(data: any) {
    const response = await this.request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    localStorage.setItem('authToken', response.token);
    return response;
  }

  // Social login
  async socialLogin(provider: 'google' | 'facebook', token: string) {
    const response = await this.request<{ token: string; user: any }>('/auth/social-login', {
      method: 'POST',
      body: JSON.stringify({ provider, token }),
    });
    localStorage.setItem('authToken', response.token);
    return response;
  }

  // Stats and data
  async getStats() {
    return this.request<any>('/stats');
  }

  async getUserStats() {
    return this.request<any>('/user/stats');
  }

  async getRecentWorkouts() {
    return this.request<any[]>('/user/recent-workouts');
  }

  async getWorkoutLogs() {
    return this.request<any[]>('/workout-logs');
  }

  async saveWorkoutLog(workoutData: any) {
    console.log('📤 API: Sending workout log data:', workoutData);
    const result = await this.request<any>('/workout-logs', {
      method: 'POST',
      body: JSON.stringify(workoutData),
    });
    console.log('📥 API: Received workout log response:', result);
    return result;
  }

  async getWorkoutPlans() {
    return this.request<any[]>('/workout-plans');
  }

  // AI Coach methods
  async generateWorkoutPlan(formData: any) {
    return this.request<any>('/ai/generate-workout-plan', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
  }

  async saveAIWorkoutPlan(planData: any) {
    return this.request<any>('/workout-plans', {
      method: 'POST',
      body: JSON.stringify({ ...planData, is_ai_generated: true }),
    });
  }

  async createWorkoutPlan(planData: any) {
    return this.request<any>('/workout-plans', {
      method: 'POST',
      body: JSON.stringify(planData),
    });
  }

  async deleteWorkoutPlan(planId: string | number) {
    return this.request<any>(`/workout-plans/${planId}`, {
      method: 'DELETE',
    });
  }

  // Exercise library
  async getExerciseLibrary() {
    return this.request<any[]>('/exercise-library/exercises');
  }

  // Chat functionality
  async sendChatMessage(message: string, user: any) {
    const response = await this.request<{ message: string; detectedExercises?: any[]; detectedWorkouts?: any[] }>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, user }),
    });
    return response;
  }

  // Favorites functionality
  async addExerciseToFavorites(exerciseId: string, exerciseName: string) {
    return this.request<{ success: boolean; message: string }>('/user/favorites/add', {
      method: 'POST',
      body: JSON.stringify({ exerciseId, exerciseName }),
    });
  }

  async getUserFavorites() {
    return this.request<{ favorites: any[] }>('/user/favorites');
  }

  // Workouts functionality
  async importWorkout(workout: any) {
    return this.request<{ success: boolean; message: string; workout: any }>('/user/workouts/import', {
      method: 'POST',
      body: JSON.stringify({ workout }),
    });
  }

  // Wellness functionality
  async getSleepEntries() {
    return this.request<any[]>('/wellness/sleep');
  }

  async createSleepEntry(sleepData: any) {
    return this.request<any>('/wellness/sleep', {
      method: 'POST',
      body: JSON.stringify(sleepData),
    });
  }

  async saveSleepEntry(sleepData: any) {
    return this.request<any>('/wellness/sleep', {
      method: 'POST',
      body: JSON.stringify(sleepData),
    });
  }

  async getDiaryEntries() {
    return this.request<any[]>('/wellness/diary');
  }

  async createDiaryEntry(diaryData: any) {
    return this.request<any>('/wellness/diary', {
      method: 'POST',
      body: JSON.stringify(diaryData),
    });
  }

  async saveDiaryEntry(diaryData: any) {
    return this.request<any>('/wellness/diary', {
      method: 'POST',
      body: JSON.stringify(diaryData),
    });
  }

  async getWellnessStats() {
    return this.request<any>('/wellness/stats');
  }

  // Meal Plans functionality
  async getMealPlans(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseURL}/nutrition/meal-plans`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch meal plans: ${response.statusText}`);
      }

      const data = await response.json();
      return data.mealPlans || [];
    } catch (error) {
      console.error('Error fetching meal plans:', error);
      throw error;
    }
  }

  async saveMealPlan(planData: any) {
    return this.request<any>('/nutrition/save-meal-plan', {
      method: 'POST',
      body: JSON.stringify(planData),
    });
  }

  async generateMealPlan(preferences: any) {
    return this.request<any>('/nutrition/generate-meal-plan', {
      method: 'POST',
      body: JSON.stringify(preferences),
    });
  }

  async deleteMealPlan(planId: string) {
    return this.request<any>(`/nutrition/meal-plans/${planId}`, {
      method: 'DELETE',
    });
  }

  // AI Form Analysis methods
  async analyzeForm(imageData: string, exerciseType: string, analysisType: string = 'live') {
    return this.request<any>('/vision/analyze-form', {
      method: 'POST',
      body: JSON.stringify({
        image: imageData,
        exerciseType,
        analysisType
      }),
    });
  }

  async analyzeVideo(videoData: string, exerciseType: string, fileName: string) {
    return this.request<any>('/vision/analyze-video', {
      method: 'POST',
      body: JSON.stringify({
        videoData,
        exerciseType,
        fileName
      }),
    });
  }
}

export const apiService = new APIService();