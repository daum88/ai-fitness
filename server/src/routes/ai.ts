import express from 'express';
import OpenAI from 'openai';
import Database from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Configure OpenAI client for OpenRouter with MoonshotAI: Kimi K2
const openai = new OpenAI({
  apiKey: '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',
  baseURL: 'https://openrouter.ai/api/v1',
  defaultHeaders: {
    'HTTP-Referer': 'http://localhost:5175',
    'X-Title': 'FitLog Pro',
  }
});

// Generate workout plan using AI
router.post('/generate-plan', authenticateToken, async (req: AuthRequest, res) => {
  console.log('AI generate-plan endpoint called');
  try {
    const formData = req.body;
    console.log('Form data received:', formData);
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Save AI request to database
    const requestResult = await db.run(
      'INSERT INTO ai_requests (user_id, input_data) VALUES (?, ?)',
      [req.user!.id, JSON.stringify(formData)]
    );

    const systemPrompt = `You are an expert personal trainer and fitness coach. Generate a detailed workout plan based on the user's requirements. 

IMPORTANT: Your response must be a valid JSON object only. Do not include any markdown formatting, explanations, or additional text. Return only the JSON object.

The JSON structure must be:
{
  "name": "Plan Name",
  "description": "Brief description of the plan",
  "days": [
    {
      "day": "Day 1",
      "exercises": [
        {
          "name": "Exercise Name",
          "sets": 3,
          "reps": 10,
          "weight": 50,
          "rest_time": 90
        }
      ]
    }
  ]
}

Guidelines:
- Rest time should be in seconds
- Weight should be appropriate for the exercise and experience level (use 0 for bodyweight exercises)
- Include 4-8 exercises per day
- Ensure proper muscle group balance
- Consider the user's equipment and time constraints
- Adapt difficulty to experience level
- Use realistic exercise names that exist in fitness databases`;

    const userPrompt = `Create a ${formData.days_per_week} day per week workout plan with the following requirements:

- Goal: ${formData.goal}
- Training Style: ${formData.training_style}
- Target Muscle Groups: ${Array.isArray(formData.muscle_groups) ? formData.muscle_groups.join(', ') : 'General'}
- Available Equipment: ${Array.isArray(formData.equipment) ? formData.equipment.join(', ') : 'Bodyweight'}
- Session Duration: ${formData.session_duration} minutes
- Experience Level: ${formData.experience_level}
${formData.injuries ? `- Injuries/Limitations: ${formData.injuries}` : ''}
${formData.preferences ? `- Additional Preferences: ${formData.preferences}` : ''}

Please generate a comprehensive workout plan that meets these requirements.`;

    try {
      console.log('Making AI request with data:', formData);
      
      const completion = await openai.chat.completions.create({
        model: "deepseek/deepseek-chat",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      console.log('AI response received:', completion.choices[0]?.message?.content);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content received from AI');
      }

      // Parse JSON response
      let workoutPlan;
      try {
        workoutPlan = JSON.parse(content);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.log('Raw content:', content);
        
        // Try to extract JSON from the response if it's wrapped in markdown
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          workoutPlan = JSON.parse(jsonMatch[1]);
        } else {
          throw new Error('Could not parse JSON response');
        }
      }
      
      // Validate the structure
      if (!workoutPlan.name || !workoutPlan.days || !Array.isArray(workoutPlan.days)) {
        throw new Error('Invalid workout plan structure received');
      }

      // Update AI request with output
      await db.run(
        'UPDATE ai_requests SET output_data = ? WHERE id = ?',
        [JSON.stringify(workoutPlan), requestResult.lastID]
      );

      res.json(workoutPlan);
    } catch (aiError) {
      console.error('AI API error:', aiError);
      
      // Fallback plan if API fails
      const fallbackPlan = {
        name: `${formData.goal} Workout Plan`,
        description: `A ${formData.days_per_week} day workout plan focused on ${formData.goal.toLowerCase()}`,
        days: [
          {
            day: 'Day 1 - Upper Body',
            exercises: [
              { name: 'Push-ups', sets: 3, reps: 12, rest_time: 60 },
              { name: 'Pull-ups', sets: 3, reps: 8, rest_time: 90 },
              { name: 'Dumbbell Press', sets: 3, reps: 10, weight: 25, rest_time: 90 },
              { name: 'Dumbbell Rows', sets: 3, reps: 10, weight: 25, rest_time: 90 },
              { name: 'Plank', sets: 3, reps: 30, rest_time: 60 }
            ]
          },
          {
            day: 'Day 2 - Lower Body',
            exercises: [
              { name: 'Squats', sets: 3, reps: 15, rest_time: 90 },
              { name: 'Lunges', sets: 3, reps: 12, rest_time: 60 },
              { name: 'Deadlifts', sets: 3, reps: 10, weight: 45, rest_time: 120 },
              { name: 'Calf Raises', sets: 3, reps: 15, rest_time: 45 },
              { name: 'Wall Sit', sets: 3, reps: 30, rest_time: 60 }
            ]
          }
        ]
      };

      // Update AI request with fallback output
      await db.run(
        'UPDATE ai_requests SET output_data = ? WHERE id = ?',
        [JSON.stringify(fallbackPlan), requestResult.lastID]
      );

      res.json(fallbackPlan);
    }
  } catch (error) {
    console.error('Generate plan error:', error);
    res.status(500).json({ error: 'Failed to generate workout plan' });
  }
});

// Get AI request history
router.get('/history', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const db = new Database(process.env.DB_PATH || './fitlog.db');
    
    const requests = await db.all(
      'SELECT * FROM ai_requests WHERE user_id = ? ORDER BY created_at DESC',
      [req.user!.id]
    );

    res.json(requests);
  } catch (error) {
    console.error('Get AI history error:', error);
    res.status(500).json({ error: 'Failed to get AI request history' });
  }
});

// AI Chat endpoint
router.post('/chat', authenticateToken, async (req: AuthRequest, res) => {
  console.log('AI chat endpoint called');
  try {
    const { message, context } = req.body;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Get user's recent workout data for context
    const recentWorkouts = await db.all(
      `SELECT 
        wl.*,
        wp.name as plan_name
      FROM workout_logs wl
      LEFT JOIN workout_plans wp ON wl.plan_id = wp.id
      WHERE wl.user_id = ? 
      ORDER BY wl.created_at DESC
      LIMIT 10`,
      [req.user!.id]
    );

    // Get user's existing plans for context
    const existingPlans = await db.all(
      'SELECT name, description FROM workout_plans WHERE user_id = ?',
      [req.user!.id]
    );

    // Get user profile information
    const userProfile = await db.get(`
      SELECT 
        age, height, weight, gender, fitness_level, primary_goal, 
        available_equipment, workout_frequency, session_duration, 
        injuries_limitations, preferred_workout_time, activity_level
      FROM users WHERE id = ?
    `, [req.user!.id]);

    // Parse available_equipment JSON
    let availableEquipment = [];
    if (userProfile?.available_equipment) {
      try {
        availableEquipment = JSON.parse(userProfile.available_equipment);
      } catch (e) {
        availableEquipment = [];
      }
    }

    // Detect if user is asking for a plan or exercise with more comprehensive patterns
    const lowerMessage = message.toLowerCase();
    const planKeywords = ['plan', 'routine', 'program', 'workout', 'schedule', 'split', 'regimen', 'training'];
    const exerciseKeywords = ['exercise', 'movement', 'lift', 'stretch', 'activity', 'drill'];
    const createWords = ['create', 'make', 'build', 'design', 'generate', 'give me', 'suggest', 'recommend', 'show me', 'can you'];
    
    const isAskingForPlan = planKeywords.some(keyword => lowerMessage.includes(keyword)) && 
                           createWords.some(word => lowerMessage.includes(word));
    const isAskingForExercise = exerciseKeywords.some(keyword => lowerMessage.includes(keyword)) && 
                               createWords.some(word => lowerMessage.includes(word)) && 
                               !isAskingForPlan;

    let contextPrompt = `You are an expert personal trainer and fitness coach. Answer the user's question based on their profile and workout history, providing personalized, actionable advice.

User Profile:
- Age: ${userProfile?.age || 'Not specified'}
- Gender: ${userProfile?.gender || 'Not specified'}
- Height: ${userProfile?.height ? `${userProfile.height} cm` : 'Not specified'}
- Weight: ${userProfile?.weight ? `${userProfile.weight} kg` : 'Not specified'}
- Fitness Level: ${userProfile?.fitness_level || 'Not specified'}
- Primary Goal: ${userProfile?.primary_goal?.replace('_', ' ') || 'Not specified'}
- Available Equipment: ${availableEquipment.length > 0 ? availableEquipment.join(', ') : 'Not specified'}
- Workout Frequency: ${userProfile?.workout_frequency ? `${userProfile.workout_frequency} days/week` : 'Not specified'}
- Session Duration: ${userProfile?.session_duration ? `${userProfile.session_duration} minutes` : 'Not specified'}
- Preferred Time: ${userProfile?.preferred_workout_time || 'Not specified'}
- Activity Level: ${userProfile?.activity_level?.replace('_', ' ') || 'Not specified'}
- Injuries/Limitations: ${userProfile?.injuries_limitations || 'None specified'}

Recent Workouts:
${recentWorkouts.map(w => `- ${w.plan_name || 'Freestyle'} on ${w.date}`).join('\n')}

Existing Plans:
${existingPlans.map(p => `- ${p.name}: ${p.description}`).join('\n')}

User Question: ${message}

Important: Base your recommendations on the user's profile information. Consider their fitness level, available equipment, goals, limitations, and preferences when providing advice.`;

    if (isAskingForPlan) {
      contextPrompt += `

CRITICAL: The user is asking for a workout plan. You MUST provide detailed workout plans with separate days AND include the JSON format at the end. Each day will be created as a separate workout plan in their app.

YOUR RESPONSE MUST END WITH this EXACT JSON format (replace the examples with actual workout data):

\`\`\`json
{
  "workoutPlans": [
    {
      "name": "Day 1 - Upper Body Push",
      "description": "Focus on chest, shoulders, and triceps",
      "exercises": [
        {
          "name": "Bench Press",
          "sets": 4,
          "reps": 8,
          "weight": 60,
          "rest_time": 90
        },
        {
          "name": "Overhead Press", 
          "sets": 3,
          "reps": 10,
          "weight": 40,
          "rest_time": 60
        }
      ]
    },
    {
      "name": "Day 2 - Lower Body",
      "description": "Focus on legs and glutes",
      "exercises": [
        {
          "name": "Leg Press",
          "sets": 4,
          "reps": 10,
          "weight": 80,
          "rest_time": 90
        }
      ]
    }
  ]
}
\`\`\`

IMPORTANT CUSTOMIZATION REQUIREMENTS:
- Create ${userProfile?.workout_frequency || 3} separate workout plans (one for each training day)
- Each day should target different muscle groups for optimal recovery
- Fitness Level: Adjust difficulty for ${userProfile?.fitness_level || 'beginner'} level
- Available Equipment: Only use exercises that can be done with: ${availableEquipment.length > 0 ? availableEquipment.join(', ') : 'bodyweight only'}
- Primary Goal: Focus on exercises that support ${userProfile?.primary_goal?.replace('_', ' ') || 'general fitness'}
- Session Duration: Design each daily plan to fit within ${userProfile?.session_duration || 45} minutes
- Injuries/Limitations: ${userProfile?.injuries_limitations ? `AVOID exercises that may aggravate: ${userProfile.injuries_limitations}` : 'No specific limitations'}
- Make each workout day unique and complementary to the others

REMEMBER: You MUST end your response with the JSON format above containing actual workout data!

Make sure to:
1. Provide a complete, well-structured workout plan
2. Include 4-8 exercises that match their equipment and fitness level
3. Set appropriate rest times (60-120 seconds)
4. Use realistic exercise names
5. Include the JSON in a code block after your explanation
6. Consider their existing plans and workout history
7. Use weight: 0 for bodyweight exercises
8. Adapt exercise difficulty and volume to their fitness level`;
    }

    if (isAskingForExercise && !isAskingForPlan) {
      contextPrompt += `

The user is asking for specific exercises. Please provide detailed exercise suggestions in the following JSON format at the end of your response:

\`\`\`json
[
  {
    "name": "Exercise Name",
    "sets": 3,
    "reps": 10,
    "weight": 0,
    "rest_time": 60,
    "description": "Brief description of the exercise"
  }
]
\`\`\`

IMPORTANT CUSTOMIZATION REQUIREMENTS:
- Fitness Level: Adjust difficulty for ${userProfile?.fitness_level || 'beginner'} level
- Available Equipment: Only suggest exercises using: ${availableEquipment.length > 0 ? availableEquipment.join(', ') : 'bodyweight only'}
- Primary Goal: Focus on exercises that support ${userProfile?.primary_goal?.replace('_', ' ') || 'general fitness'}
- Injuries/Limitations: ${userProfile?.injuries_limitations ? `AVOID exercises that may aggravate: ${userProfile.injuries_limitations}` : 'No specific limitations'}

Make sure to:
1. Provide 3-5 specific exercises
2. Include proper form cues in descriptions
3. Set appropriate sets, reps, and rest times for their fitness level
4. Consider their available equipment and limitations
5. Use weight: 0 for bodyweight exercises
6. Adapt exercise difficulty to their experience level`;
    }

    contextPrompt += `

Please provide a helpful, encouraging response that's specific to their fitness journey. Use clear formatting:
- Use ## for main sections
- Use **bold** for important information
- Use bullet points (-) for lists
- Keep it conversational and actionable
- Structure information in easy-to-read sections`;

    try {
      const completion = await openai.chat.completions.create({
        model: "deepseek/deepseek-chat",
        messages: [
          { role: "system", content: "You are a knowledgeable and encouraging personal trainer. When asked for workout plans, you MUST provide the structured JSON format at the end of your response. Provide clear, well-structured fitness advice that's easy to read. Use these formatting guidelines: Start responses with a brief greeting, use ## for section headers, **bold** for key information, bullet points (-) for lists, include **Pro Tip:** callouts, keep paragraphs short, and end with actionable next steps. CRITICAL: When asked for plans or exercises, you MUST include the requested JSON format in code blocks." },
          { role: "user", content: contextPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2500
      });

      const response = completion.choices[0]?.message?.content || "I'm here to help with your fitness journey! Could you tell me more about what you're looking for?";
      
      console.log('Raw AI response:', response);
      console.log('Looking for workout plans...');
      
      // Enhanced JSON extraction with better error handling
      const extractWorkoutPlans = (text: string) => {
        console.log('🔍 Extracting workout plans from text length:', text.length);
        
        // First try to find JSON between ```json and ```
        const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonBlockMatch) {
          const jsonText = jsonBlockMatch[1].trim();
          console.log('📋 Found JSON block, length:', jsonText.length);
          console.log('📋 JSON content preview:', jsonText.substring(0, 200) + '...');
          
          try {
            const parsed = JSON.parse(jsonText);
            if (parsed.workoutPlans && Array.isArray(parsed.workoutPlans)) {
              console.log('✅ Successfully parsed JSON with', parsed.workoutPlans.length, 'workout plans');
              return parsed.workoutPlans;
            }
          } catch (parseError) {
            console.log('❌ JSON parse error:', parseError);
            console.log('🔧 Attempting to fix incomplete JSON...');
            
            // Try to detect if JSON was cut off and fix it
            const fixedJson = attemptToFixIncompleteJson(jsonText);
            if (fixedJson) {
              try {
                const parsed = JSON.parse(fixedJson);
                if (parsed.workoutPlans && Array.isArray(parsed.workoutPlans)) {
                  console.log('✅ Successfully parsed fixed JSON with', parsed.workoutPlans.length, 'workout plans');
                  return parsed.workoutPlans;
                }
              } catch (fixError) {
                console.log('❌ Still failed to parse fixed JSON:', fixError);
              }
            }
          }
        }
        
        // Fallback: try to find any JSON-like structure
        const workoutPlanMatch = text.match(/"workoutPlans"\s*:\s*\[([\s\S]*?)\]/);
        if (workoutPlanMatch) {
          console.log('🔍 Found workoutPlans array pattern');
          try {
            const fullJson = `{"workoutPlans":[${workoutPlanMatch[1]}]}`;
            const parsed = JSON.parse(fullJson);
            if (parsed.workoutPlans && Array.isArray(parsed.workoutPlans)) {
              console.log('✅ Successfully extracted from pattern with', parsed.workoutPlans.length, 'plans');
              return parsed.workoutPlans;
            }
          } catch (e) {
            console.log('❌ Pattern extraction failed:', e);
          }
        }
        
        console.log('❌ No valid workout plans found in response');
        return null;
      };
      
      // Helper function to attempt fixing incomplete JSON
      const attemptToFixIncompleteJson = (jsonText: string): string | null => {
        console.log('🔧 Attempting to fix incomplete JSON...');
        
        // Common patterns for incomplete JSON
        let fixed = jsonText;
        
        // If it ends abruptly without closing brackets
        if (!fixed.trim().endsWith('}')) {
          // Count opening vs closing braces and brackets
          const openBraces = (fixed.match(/\{/g) || []).length;
          const closeBraces = (fixed.match(/\}/g) || []).length;
          const openBrackets = (fixed.match(/\[/g) || []).length;
          const closeBrackets = (fixed.match(/\]/g) || []).length;
          
          // Add missing closing characters
          for (let i = 0; i < openBrackets - closeBrackets; i++) {
            fixed += ']';
          }
          for (let i = 0; i < openBraces - closeBraces; i++) {
            fixed += '}';
          }
          
          console.log('🔧 Added missing closing brackets/braces');
        }
        
        // Remove trailing commas before closing brackets/braces
        fixed = fixed.replace(/,(\s*[\]\}])/g, '$1');
        
        console.log('🔧 Fixed JSON preview:', fixed.substring(0, 200) + '...');
        return fixed;
      };

      // Extract workout plan or exercises from response
      let workoutPlan = null;
      let workoutPlans = null; // For multiple plans
      let exercises = null;
      
      if (isAskingForPlan) {
        console.log('User asked for workout plan, searching for JSON...');
        
        // Use enhanced extraction function
        workoutPlans = extractWorkoutPlans(response);
        
        // If no multiple plans found, try single plan format (backward compatibility)
        if (!workoutPlans) {
          let planMatch = response.match(/```json\s*(\{[\s\S]*?"name"[\s\S]*?"exercises"[\s\S]*?\})\s*```/);
          if (!planMatch) {
            planMatch = response.match(/(\{[\s\S]*?"name"[\s\S]*?"exercises"[\s\S]*?\})/);
          }
          
          if (planMatch) {
            try {
              const parsedPlan = JSON.parse(planMatch[1]);
              if (parsedPlan.exercises) {
                workoutPlan = parsedPlan;
                console.log('Successfully parsed single workout plan');
              }
            } catch (e) {
              console.error('Error parsing single workout plan JSON:', e);
            }
          }
        }
      }
      
      if (isAskingForExercise && !isAskingForPlan) {
        // Try multiple patterns for exercise extraction
        let exerciseMatch = response.match(/EXERCISE_SUGGESTIONS_JSON:\s*(\[[\s\S]*?\])/);
        if (!exerciseMatch) {
          // Try to extract from JSON code blocks
          exerciseMatch = response.match(/```json\s*(\[[\s\S]*?\])\s*```/);
        }
        if (!exerciseMatch) {
          // Try to extract plain JSON arrays
          exerciseMatch = response.match(/(\[[\s\S]*?"name"[\s\S]*?\])/);
        }
        
        if (exerciseMatch) {
          try {
            exercises = JSON.parse(exerciseMatch[1]);
          } catch (e) {
            console.error('Error parsing exercises JSON:', e);
          }
        }
      }

      res.json({ 
        response: formatAIResponse(response.replace(/```json[\s\S]*?```/g, '').trim()),
        workoutPlan,
        workoutPlans, // Include multiple plans
        exercises,
        canImport: !!(workoutPlan || workoutPlans || exercises)
      });
    } catch (aiError) {
      console.error('AI chat error:', aiError);
      
      // Fallback responses based on message content
      const lowerMessage = message.toLowerCase();
      let fallbackResponse = "I'm here to help with your fitness journey! What would you like to know?";
      let fallbackPlan = null;
      let fallbackPlans = null;
      let fallbackExercises = null;
      
      if (lowerMessage.includes('plan') || lowerMessage.includes('routine') || lowerMessage.includes('program')) {
        fallbackResponse = `## Complete Weekly Workout Plan

Based on your profile, here's a **comprehensive 3-day workout split** designed for optimal results:

**Each day targets different muscle groups** for proper recovery and maximum gains! 💪

**Pro Tip:** Rest 24-48 hours between workouts for optimal recovery and muscle growth.`;
        
        fallbackPlans = [
          {
            name: "Day 1 - Upper Body Push",
            description: "Focus on chest, shoulders, and triceps for upper body strength",
            exercises: [
              { name: "Push-ups", sets: 3, reps: 12, weight: 0, rest_time: 60 },
              { name: "Pike Push-ups", sets: 3, reps: 8, weight: 0, rest_time: 60 },
              { name: "Tricep Dips", sets: 3, reps: 10, weight: 0, rest_time: 60 },
              { name: "Diamond Push-ups", sets: 2, reps: 8, weight: 0, rest_time: 60 },
              { name: "Plank to Push-up", sets: 2, reps: 10, weight: 0, rest_time: 45 }
            ]
          },
          {
            name: "Day 2 - Lower Body Power",
            description: "Complete leg and glute workout for lower body strength",
            exercises: [
              { name: "Squats", sets: 3, reps: 15, weight: 0, rest_time: 60 },
              { name: "Lunges", sets: 3, reps: 12, weight: 0, rest_time: 60 },
              { name: "Single-leg Glute Bridges", sets: 3, reps: 10, weight: 0, rest_time: 45 },
              { name: "Wall Sit", sets: 3, reps: 30, weight: 0, rest_time: 60 },
              { name: "Calf Raises", sets: 3, reps: 20, weight: 0, rest_time: 45 }
            ]
          },
          {
            name: "Day 3 - Pull & Core",
            description: "Back, biceps, and core strengthening workout",
            exercises: [
              { name: "Pull-ups (or Inverted Rows)", sets: 3, reps: 8, weight: 0, rest_time: 90 },
              { name: "Superman", sets: 3, reps: 12, weight: 0, rest_time: 45 },
              { name: "Plank", sets: 3, reps: 45, weight: 0, rest_time: 60 },
              { name: "Reverse Plank", sets: 3, reps: 20, weight: 0, rest_time: 60 },
              { name: "Dead Bug", sets: 3, reps: 10, weight: 0, rest_time: 45 }
            ]
          }
        ];
      } else if (lowerMessage.includes('exercise') || lowerMessage.includes('movement')) {
        fallbackResponse = `## Recommended Exercises

Great question! Here are some **highly effective exercises** to add to your routine:

## Multi-Muscle Movements

**Focus:** These compound exercises work multiple muscle groups for maximum efficiency and results! 🎯

### Why These Work:
- **Burn more calories** than isolation exercises
- **Build functional strength** for daily activities
- **Save time** by working multiple muscles at once
- **Improve coordination** and stability

**Pro Tip:** Master the form first, then gradually increase intensity or add weight!`;
        fallbackExercises = [
          { name: "Burpees", sets: 3, reps: 8, weight: 0, rest_time: 90, description: "Full-body explosive movement for cardiovascular and strength benefits" },
          { name: "Deadlifts", sets: 3, reps: 8, weight: 40, rest_time: 120, description: "Compound movement targeting posterior chain muscles" },
          { name: "Pull-ups", sets: 3, reps: 5, weight: 0, rest_time: 90, description: "Upper body pulling exercise for back and biceps" },
          { name: "Dumbbell Rows", sets: 3, reps: 10, weight: 25, rest_time: 75, description: "Excellent for building back strength and posture" }
        ];
      } else if (lowerMessage.includes('core') || lowerMessage.includes('abs')) {
        fallbackResponse = `## Core Strength Essentials

**Core strength is the foundation** of all movement! Here are the most effective core exercises:

## Essential Core Moves

**Focus:** Building a strong, stable midsection for better posture and injury prevention! 🔥

### Core Benefits:
- **Better posture** throughout the day
- **Reduced back pain** and injury risk  
- **Improved athletic performance** in all activities
- **Enhanced stability** for daily movements

**Pro Tip:** Quality over quantity - focus on perfect form and controlled movements rather than speed!`;
        fallbackExercises = [
          { name: "Plank", sets: 3, reps: 45, weight: 0, rest_time: 60, description: "Static hold for core stability and endurance" },
          { name: "Russian Twists", sets: 3, reps: 15, weight: 0, rest_time: 45, description: "Rotational movement for obliques" },
          { name: "Dead Bug", sets: 3, reps: 10, weight: 0, rest_time: 45, description: "Core stability exercise with coordination element" }
        ];
      } else if (lowerMessage.includes('chest') || lowerMessage.includes('push')) {
        fallbackResponse = `## Chest & Push Workout

Let's work on your **pushing muscles!** Here are some excellent chest exercises:

**Focus:** Build upper body strength and definition! 💪`;
        fallbackExercises = [
          { name: "Push-ups", sets: 3, reps: 12, weight: 0, rest_time: 60, description: "Classic bodyweight chest exercise" },
          { name: "Incline Push-ups", sets: 3, reps: 10, weight: 0, rest_time: 60, description: "Easier variation using an elevated surface" },
          { name: "Chest Dips", sets: 3, reps: 8, weight: 0, rest_time: 75, description: "Advanced bodyweight exercise for chest and triceps" }
        ];
      } else if (lowerMessage.includes('back') || lowerMessage.includes('pull')) {
        fallbackResponse = `## Back & Pull Training

**Back strength is crucial for posture!** Here are some pulling exercises:

**Remember:** Strong back = better posture and reduced injury risk! 🎯`;
        fallbackExercises = [
          { name: "Pull-ups", sets: 3, reps: 5, weight: 0, rest_time: 90, description: "Ultimate upper body pulling exercise" },
          { name: "Inverted Rows", sets: 3, reps: 10, weight: 0, rest_time: 60, description: "Horizontal pulling movement using body weight" },
          { name: "Band Pull-aparts", sets: 3, reps: 15, weight: 0, rest_time: 45, description: "Great for rear deltoids and rhomboids" }
        ];
      } else if (lowerMessage.includes('legs') || lowerMessage.includes('lower body')) {
        fallbackResponse = `## Lower Body Power

**Strong legs are the foundation!** Here are some leg exercises:

**Pro Tip:** Don't skip leg day - your future self will thank you! 🦵`;
        fallbackExercises = [
          { name: "Squats", sets: 3, reps: 12, weight: 0, rest_time: 60, description: "Fundamental lower body compound movement" },
          { name: "Lunges", sets: 3, reps: 10, weight: 0, rest_time: 60, description: "Unilateral leg strengthening exercise" },
          { name: "Calf Raises", sets: 3, reps: 15, weight: 0, rest_time: 45, description: "Isolation exercise for calf muscles" }
        ];
      }
      
      res.json({ 
        response: formatAIResponse(fallbackResponse),
        workoutPlan: fallbackPlan,
        workoutPlans: fallbackPlans,
        exercises: fallbackExercises,
        canImport: !!(fallbackPlan || fallbackPlans || fallbackExercises)
      });
    }
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Advanced AI coaching endpoint
router.post('/advanced-coaching', authenticateToken, async (req: AuthRequest, res) => {
  console.log('Advanced AI coaching endpoint called');
  try {
    const { timeframe, workoutHistory, currentGoals } = req.body;
    const db = new Database(process.env.DB_PATH || './fitlog.db');

    // Get user's workout data
    const workoutLogs = await db.all(
      `SELECT 
        wl.*,
        wp.name as plan_name,
        wp.description as plan_description
      FROM workout_logs wl
      LEFT JOIN workout_plans wp ON wl.plan_id = wp.id
      WHERE wl.user_id = ? 
      ORDER BY wl.created_at DESC
      LIMIT 50`,
      [req.user!.id]
    );

    // Get user's workout plans
    const workoutPlans = await db.all(
      `SELECT 
        wp.*,
        COUNT(e.id) as exercise_count,
        AVG(e.sets) as avg_sets,
        AVG(e.reps) as avg_reps
      FROM workout_plans wp
      LEFT JOIN exercises e ON wp.id = e.plan_id
      WHERE wp.user_id = ?
      GROUP BY wp.id
      ORDER BY wp.updated_at DESC`,
      [req.user!.id]
    );

    // Create comprehensive analysis prompt
    const analysisPrompt = `As an expert AI fitness coach, analyze this user's workout data and provide advanced coaching insights.

User Data:
- Recent Workouts: ${workoutLogs.length} workouts
- Active Plans: ${workoutPlans.length} workout plans
- Timeframe: ${timeframe}

Workout History:
${workoutLogs.slice(0, 10).map(log => `- ${log.plan_name || 'Freestyle'} on ${log.date} (${log.notes})`).join('\n')}

Workout Plans:
${workoutPlans.map(plan => `- ${plan.name}: ${plan.exercise_count} exercises, avg ${plan.avg_sets} sets × ${plan.avg_reps} reps`).join('\n')}

Provide analysis in JSON format:
{
  "strengthAreas": ["area1", "area2"],
  "weaknessAreas": ["area1", "area2"],
  "progressInsights": "detailed analysis",
  "nextSteps": ["step1", "step2", "step3"],
  "workoutFrequencyAnalysis": "analysis",
  "muscleGroupBalance": "analysis",
  "recommendedFocus": "specific recommendation",
  "motivationalInsight": "personalized motivation"
}

Focus on:
1. Workout consistency and frequency patterns
2. Muscle group balance and potential imbalances
3. Progressive overload opportunities
4. Recovery and adaptation signs
5. Personalized recommendations based on their specific data`;

    try {
      const completion = await openai.chat.completions.create({
        model: "deepseek/deepseek-chat",
        messages: [
          { role: "system", content: "You are an expert fitness coach specializing in data-driven workout analysis and personalized coaching." },
          { role: "user", content: analysisPrompt }
        ],
        temperature: 0.7,
        max_tokens: 1500
      });

      console.log('AI coaching analysis received:', completion.choices[0]?.message?.content);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content received from AI');
      }

      // Parse JSON response
      let coachingAnalysis;
      try {
        coachingAnalysis = JSON.parse(content);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        
        // Try to extract JSON from the response if it's wrapped in markdown
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          coachingAnalysis = JSON.parse(jsonMatch[1]);
        } else {
          // Fallback analysis
          coachingAnalysis = {
            strengthAreas: ["Consistency", "Dedication"],
            weaknessAreas: ["Recovery tracking", "Progressive overload"],
            progressInsights: "You're showing good commitment to your fitness journey. Focus on consistent progression.",
            nextSteps: ["Track your weights more carefully", "Ensure adequate rest between sessions", "Consider periodization"],
            workoutFrequencyAnalysis: "Your workout frequency could benefit from more consistency",
            muscleGroupBalance: "Consider balancing push and pull movements",
            recommendedFocus: "Progressive overload in compound movements",
            motivationalInsight: "Every workout is a step toward your goals. Stay consistent!"
          };
        }
      }

      // Add metadata
      const enrichedAnalysis = {
        ...coachingAnalysis,
        analysisDate: new Date().toISOString(),
        dataPoints: workoutLogs.length,
        timeframe,
        userPlans: workoutPlans.length
      };

      res.json(enrichedAnalysis);
    } catch (aiError) {
      console.error('AI coaching analysis error:', aiError);
      
      // Fallback coaching analysis
      const fallbackAnalysis = {
        strengthAreas: ["Consistency", "Variety in workouts"],
        weaknessAreas: ["Tracking progression", "Rest periods"],
        progressInsights: `Based on your ${workoutLogs.length} recent workouts, you're showing good dedication to your fitness journey.`,
        nextSteps: ["Focus on progressive overload", "Track your rest periods", "Consider periodization"],
        workoutFrequencyAnalysis: "Your workout frequency shows dedication but could benefit from more structure",
        muscleGroupBalance: "Consider balancing different muscle groups throughout the week",
        recommendedFocus: "Progressive overload in compound movements",
        motivationalInsight: "You're building great habits! Keep pushing forward with consistency.",
        analysisDate: new Date().toISOString(),
        dataPoints: workoutLogs.length,
        timeframe,
        userPlans: workoutPlans.length
      };

      res.json(fallbackAnalysis);
    }
  } catch (error) {
    console.error('Advanced coaching error:', error);
    res.status(500).json({ error: 'Failed to generate advanced coaching analysis' });
  }
});

// Function to format AI responses for better readability
function formatAIResponse(response: string): string {
  let formatted = response;
  
  // First, split into lines for better processing
  const lines = formatted.split('\n');
  const processedLines: string[] = [];
  let inList = false;
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    
    // Skip empty lines initially
    if (!line) {
      processedLines.push('');
      continue;
    }
    
    // Format headers (### becomes h3, ## becomes h2, etc.)
    if (line.startsWith('### ')) {
      processedLines.push(`<h3>${line.substring(4)}</h3>`);
      inList = false;
    } else if (line.startsWith('## ')) {
      processedLines.push(`<h2>${line.substring(3)}</h2>`);
      inList = false;
    } else if (line.startsWith('# ')) {
      processedLines.push(`<h1>${line.substring(2)}</h1>`);
      inList = false;
    }
    // Format bullet points
    else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) {
        processedLines.push('<ul>');
        inList = true;
      }
      processedLines.push(`<li>${line.substring(2)}</li>`);
    }
    // Format numbered lists
    else if (/^\d+\.\s/.test(line)) {
      if (!inList) {
        processedLines.push('<ol>');
        inList = true;
      }
      processedLines.push(`<li>${line.replace(/^\d+\.\s/, '')}</li>`);
    }
    // Regular paragraph
    else {
      if (inList) {
        processedLines.push('</ul>');
        inList = false;
      }
      processedLines.push(`<p>${line}</p>`);
    }
  }
  
  // Close any open lists
  if (inList) {
    processedLines.push('</ul>');
  }
  
  formatted = processedLines.join('\n');
  
  // Format bold text (**text** becomes <strong>text</strong>)
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Format italic text (*text* becomes <em>text</em>)
  formatted = formatted.replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em>$1</em>');
  
  // Format exercise names and sets/reps
  formatted = formatted.replace(/(\d+[\s]*sets?)[\s]*(?:of|x)[\s]*(\d+[\s]*reps?)/gi, '<span class="sets-reps">$1 × $2</span>');
  
  // Format statistics and numbers with units
  formatted = formatted.replace(/(\d+(?:\.\d+)?)\s*(kg|lbs|cm|ft|minutes?|hours?|days?|weeks?|calories?|%)/gi, '<span class="stat">$1$2</span>');
  
  // Format tips and pro tips
  formatted = formatted.replace(/\*\*Pro Tip:\*\*(.*?)(?=<\/p>|$)/gi, '<div class="tip"><strong>💡 Pro Tip:</strong>$1</div>');
  formatted = formatted.replace(/\*\*Tip:\*\*(.*?)(?=<\/p>|$)/gi, '<div class="tip"><strong>💡 Tip:</strong>$1</div>');
  formatted = formatted.replace(/<p>\*\*Pro Tip:\*\*(.*?)<\/p>/gi, '<div class="tip"><strong>💡 Pro Tip:</strong>$1</div>');
  formatted = formatted.replace(/<p>\*\*Tip:\*\*(.*?)<\/p>/gi, '<div class="tip"><strong>💡 Tip:</strong>$1</div>');
  
  // Format achievements and successes
  formatted = formatted.replace(/✅(.*?)(?=<\/p>|$)/gi, '<div class="achievement">✅$1</div>');
  formatted = formatted.replace(/🎉(.*?)(?=<\/p>|$)/gi, '<div class="achievement">🎉$1</div>');
  formatted = formatted.replace(/<p>✅(.*?)<\/p>/gi, '<div class="achievement">✅$1</div>');
  formatted = formatted.replace(/<p>🎉(.*?)<\/p>/gi, '<div class="achievement">🎉$1</div>');
  
  // Format warnings and cautions
  formatted = formatted.replace(/⚠️(.*?)(?=<\/p>|$)/gi, '<div class="warning">⚠️$1</div>');
  formatted = formatted.replace(/\*\*Warning:\*\*(.*?)(?=<\/p>|$)/gi, '<div class="warning"><strong>⚠️ Warning:</strong>$1</div>');
  formatted = formatted.replace(/<p>⚠️(.*?)<\/p>/gi, '<div class="warning">⚠️$1</div>');
  formatted = formatted.replace(/<p>\*\*Warning:\*\*(.*?)<\/p>/gi, '<div class="warning"><strong>⚠️ Warning:</strong>$1</div>');
  
  // Format focus areas and highlights
  formatted = formatted.replace(/\*\*Focus:\*\*(.*?)(?=<\/p>|$)/gi, '<div class="highlight"><strong>🎯 Focus:</strong>$1</div>');
  formatted = formatted.replace(/<p>\*\*Focus:\*\*(.*?)<\/p>/gi, '<div class="highlight"><strong>🎯 Focus:</strong>$1</div>');
  
  // Format remember/note sections
  formatted = formatted.replace(/\*\*Remember:\*\*(.*?)(?=<\/p>|$)/gi, '<div class="tip"><strong>📝 Remember:</strong>$1</div>');
  formatted = formatted.replace(/<p>\*\*Remember:\*\*(.*?)<\/p>/gi, '<div class="tip"><strong>📝 Remember:</strong>$1</div>');
  
  // Clean up empty paragraphs and fix spacing
  formatted = formatted.replace(/<p><\/p>/g, '');
  formatted = formatted.replace(/<p>\s*<\/p>/g, '');
  formatted = formatted.replace(/\n\s*\n/g, '\n');
  
  return formatted;
}

export default router;
