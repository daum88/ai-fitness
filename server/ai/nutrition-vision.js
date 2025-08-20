/**
 * AI Nutrition Vision Module
 * 
 * Provides food recognition, portion estimation, and nutritional analysis
 * from photos using OpenAI Vision API and nutritional databases.
 */

const OpenAI = require('openai');

class NutritionVision {
    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        
        // Comprehensive nutritional database (simplified for demo)
        this.nutritionDB = this.loadNutritionDatabase();
    }

    /**
     * Load comprehensive nutrition database
     */
    loadNutritionDatabase() {
        return {
            // Proteins
            "chicken breast": { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, serving_size: "100g" },
            "salmon": { calories: 208, protein: 25, carbs: 0, fat: 12, fiber: 0, serving_size: "100g" },
            "eggs": { calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, serving_size: "100g" },
            "greek yogurt": { calories: 59, protein: 10, carbs: 3.6, fat: 0.4, fiber: 0, serving_size: "100g" },
            "tofu": { calories: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3, serving_size: "100g" },
            
            // Carbohydrates
            "white rice": { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, serving_size: "100g" },
            "brown rice": { calories: 112, protein: 2.6, carbs: 23, fat: 0.9, fiber: 1.8, serving_size: "100g" },
            "quinoa": { calories: 120, protein: 4.4, carbs: 22, fat: 1.9, fiber: 2.8, serving_size: "100g" },
            "oats": { calories: 389, protein: 16.9, carbs: 66, fat: 6.9, fiber: 10.6, serving_size: "100g" },
            "sweet potato": { calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fiber: 3, serving_size: "100g" },
            "banana": { calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, serving_size: "100g" },
            
            // Vegetables
            "broccoli": { calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, serving_size: "100g" },
            "spinach": { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, serving_size: "100g" },
            "bell pepper": { calories: 31, protein: 1, carbs: 7, fat: 0.3, fiber: 2.5, serving_size: "100g" },
            "tomato": { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, serving_size: "100g" },
            
            // Fats
            "avocado": { calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7, serving_size: "100g" },
            "almonds": { calories: 579, protein: 21, carbs: 22, fat: 50, fiber: 12, serving_size: "100g" },
            "olive oil": { calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, serving_size: "100g" },
            
            // Common meals
            "pizza slice": { calories: 285, protein: 12, carbs: 36, fat: 10, fiber: 2, serving_size: "1 slice" },
            "hamburger": { calories: 540, protein: 25, carbs: 40, fat: 31, fiber: 3, serving_size: "1 burger" },
            "caesar salad": { calories: 470, protein: 37, carbs: 7, fat: 40, fiber: 3, serving_size: "1 serving" }
        };
    }

    /**
     * Analyze food from image using OpenAI Vision
     */
    async analyzeFoodImage(imageBase64, userContext = {}) {
        try {
            console.log('🍎 Starting food image analysis...');
            
            // Validate image base64
            if (!imageBase64 || imageBase64.length < 100) {
                throw new Error('Invalid or too small image data');
            }
            
            const prompt = this.buildAnalysisPrompt(userContext);
            
            console.log('📤 Sending request to OpenAI Vision API...');
            const response = await Promise.race([
                this.openai.chat.completions.create({
                    model: "gpt-4o",
                    messages: [
                        {
                            role: "user",
                            content: [
                                {
                                    type: "text",
                                    text: prompt
                                },
                                {
                                    type: "image_url",
                                    image_url: {
                                        url: `data:image/jpeg;base64,${imageBase64}`
                                    }
                                }
                            ]
                        }
                    ],
                    max_tokens: 1000,
                    temperature: 0.3
                }),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('OpenAI API timeout after 30 seconds')), 30000)
                )
            ]);
            
            console.log('📥 Received response from OpenAI Vision API');
            
            // Extract and parse the JSON response, handling markdown code blocks
            let responseContent = response.choices[0].message.content;
            console.log('📄 Raw response content:', responseContent.substring(0, 200) + '...');
            
            // Remove markdown code blocks if present
            if (responseContent.includes('```json')) {
                responseContent = responseContent.replace(/```json\s*/g, '').replace(/```\s*/g, '');
            } else if (responseContent.includes('```')) {
                responseContent = responseContent.replace(/```\s*/g, '');
            }
            
            // Clean up any extra whitespace
            responseContent = responseContent.trim();
            
            console.log('🔄 Parsing cleaned JSON response...');
            const analysis = JSON.parse(responseContent);
            console.log('✅ Successfully parsed nutrition analysis');
            
            return this.enhanceAnalysisWithDatabase(analysis);

        } catch (error) {
            console.error('❌ Error in analyzeFoodImage:', error.message);
            console.error('📊 Error details:', {
                name: error.name,
                stack: error.stack?.substring(0, 500)
            });
            
            // Return a fallback response for better UX
            return {
                foods: [
                    {
                        name: "Unknown Food",
                        portion: "1 serving",
                        calories: 0,
                        protein: 0,
                        carbs: 0,
                        fat: 0,
                        fiber: 0,
                        confidence: 0.1
                    }
                ],
                totalCalories: 0,
                suggestions: ["Unable to analyze image. Please try again with a clearer photo."],
                error: error.message
            };
        }
    }

    /**
     * Build analysis prompt for food recognition
     */
    buildAnalysisPrompt(userContext) {
        return `Analyze this food image and return ONLY a valid JSON response (no markdown, no code blocks, no extra text) with the following structure:

{
  "food_items": [
    {
      "name": "food_name",
      "portion_estimate": "estimated_serving_size",
      "confidence": 0.95,
      "nutrition": {
        "calories": 250,
        "protein": 20,
        "carbs": 30,
        "fat": 10,
        "fiber": 5
      }
    }
  ],
  "total_nutrition": {
    "calories": 250,
    "protein": 20,
    "carbs": 30,
    "fat": 10,
    "fiber": 5
  },
  "analysis_confidence": 0.9,
  "recommendations": ["recommendation1", "recommendation2"]
}

IMPORTANT: Return ONLY the JSON object above, no markdown formatting, no \`\`\`json blocks, no explanatory text.

${userContext.dietary_restrictions ? `User dietary restrictions: ${userContext.dietary_restrictions.join(', ')}` : ''}
${userContext.fitness_goals ? `User fitness goals: ${userContext.fitness_goals.join(', ')}` : ''}
${userContext.meal_timing ? `Meal timing context: ${userContext.meal_timing}` : ''}`;
    }

    /**
     * Enhance AI analysis with nutritional database lookups
     */
    enhanceAnalysisWithDatabase(analysis) {
        console.log('🔍 Enhancing analysis with database...');
        
        // If the analysis already has the correct food_items structure, return it as-is
        if (analysis.food_items && analysis.total_nutrition) {
            console.log('✅ Analysis already in correct format, returning as-is');
            return analysis;
        }
        
        // Handle legacy format if needed
        const foodItems = analysis.foods || analysis.food_items || [];
        
        if (foodItems.length === 0) {
            console.log('⚠️ No food items found in analysis');
            return {
                food_items: [],
                total_nutrition: {
                    calories: 0,
                    protein: 0,
                    carbs: 0,
                    fat: 0,
                    fiber: 0
                },
                analysis_confidence: 0,
                recommendations: ['No food detected in image']
            };
        }
        
        // Transform legacy format to new format if needed
        const transformedFoodItems = foodItems.map(item => {
            if (item.nutrition) {
                // Already in correct format
                return item;
            } else {
                // Transform legacy format
                return {
                    name: item.name || 'Unknown Food',
                    portion_estimate: item.portion || '1 serving',
                    confidence: item.confidence || 0.5,
                    nutrition: {
                        calories: item.calories || 0,
                        protein: item.protein || 0,
                        carbs: item.carbs || 0,
                        fat: item.fat || 0,
                        fiber: item.fiber || 0
                    }
                };
            }
        });
        
        // Calculate total nutrition
        const totalNutritionStats = transformedFoodItems.reduce((total, item) => ({
            calories: total.calories + (item.nutrition.calories || 0),
            protein: total.protein + (item.nutrition.protein || 0),
            carbs: total.carbs + (item.nutrition.carbs || 0),
            fat: total.fat + (item.nutrition.fat || 0),
            fiber: total.fiber + (item.nutrition.fiber || 0)
        }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
        
        const result = {
            food_items: transformedFoodItems,
            total_nutrition: totalNutritionStats,
            analysis_confidence: analysis.analysis_confidence || Math.max(...transformedFoodItems.map(f => f.confidence)),
            recommendations: analysis.recommendations || ['Nutritional analysis complete']
        };
        
        console.log('✅ Enhanced analysis result:', JSON.stringify(result, null, 2));
        return result;
        const enhancedFoods = foodItems.map(food => {
            const nutritionData = this.findNutritionData(food.name);
            const scaledNutrition = this.scaleNutritionToPortion(nutritionData, food.portion_grams || 100);
            
            return {
                name: food.name,
                portion_estimate: food.portion_estimate,
                confidence: food.confidence || 0.8,
                nutrition: scaledNutrition || {
                    calories: 100,
                    protein: 5,
                    carbs: 15,
                    fat: 3,
                    fiber: 2
                }
            };
        });

        const totalNutrition = this.calculateTotalNutrition(enhancedFoods);

        return {
            food_items: enhancedFoods,
            total_nutrition: totalNutrition,
            analysis_confidence: analysis.analysis_confidence || 0.8,
            recommendations: analysis.recommendations || ["Meal analyzed successfully"],
            analysis_timestamp: new Date().toISOString()
        };
    }

    /**
     * Find nutrition data for a food item
     */
    findNutritionData(foodName) {
        const normalizedName = foodName.toLowerCase().trim();
        
        // Direct match
        if (this.nutritionDB[normalizedName]) {
            return this.nutritionDB[normalizedName];
        }

        // Fuzzy matching
        const matches = Object.keys(this.nutritionDB).filter(key => 
            key.includes(normalizedName) || normalizedName.includes(key)
        );

        if (matches.length > 0) {
            return this.nutritionDB[matches[0]];
        }

        // Return estimated values for unknown foods
        return this.estimateNutritionForUnknownFood(foodName);
    }

    /**
     * Estimate nutrition for unknown foods
     */
    estimateNutritionForUnknownFood(foodName) {
        // Basic estimation based on food type
        const name = foodName.toLowerCase();
        
        if (name.includes('meat') || name.includes('chicken') || name.includes('beef')) {
            return { calories: 200, protein: 25, carbs: 0, fat: 10, fiber: 0, serving_size: "100g", estimated: true };
        } else if (name.includes('vegetable') || name.includes('salad')) {
            return { calories: 25, protein: 2, carbs: 5, fat: 0, fiber: 2, serving_size: "100g", estimated: true };
        } else if (name.includes('fruit')) {
            return { calories: 60, protein: 1, carbs: 15, fat: 0, fiber: 3, serving_size: "100g", estimated: true };
        } else {
            return { calories: 150, protein: 5, carbs: 20, fat: 5, fiber: 2, serving_size: "100g", estimated: true };
        }
    }

    /**
     * Scale nutrition data to actual portion size
     */
    scaleNutritionToPortion(nutritionData, portionGrams) {
        if (!nutritionData) return null;

        const baseGrams = 100; // Most nutrition data is per 100g
        const scaleFactor = portionGrams / baseGrams;

        return {
            calories: Math.round(nutritionData.calories * scaleFactor),
            protein: Math.round(nutritionData.protein * scaleFactor * 10) / 10,
            carbs: Math.round(nutritionData.carbs * scaleFactor * 10) / 10,
            fat: Math.round(nutritionData.fat * scaleFactor * 10) / 10,
            fiber: Math.round(nutritionData.fiber * scaleFactor * 10) / 10,
            portion_size: `${portionGrams}g`,
            estimated: nutritionData.estimated || false
        };
    }

    /**
     * Calculate total nutrition for all foods
     */
    calculateTotalNutrition(foods) {
        return foods.reduce((total, food) => {
            if (!food.nutrition) return total;
            
            return {
                calories: total.calories + food.nutrition.calories,
                protein: Math.round((total.protein + food.nutrition.protein) * 10) / 10,
                carbs: Math.round((total.carbs + food.nutrition.carbs) * 10) / 10,
                fat: Math.round((total.fat + food.nutrition.fat) * 10) / 10,
                fiber: Math.round((total.fiber + food.nutrition.fiber) * 10) / 10
            };
        }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
    }

    /**
     * Find similar foods for alternatives
     */
    findSimilarFoods(foodName) {
        const name = foodName.toLowerCase();
        const similar = [];

        Object.keys(this.nutritionDB).forEach(key => {
            if (key !== name && (key.includes(name.split(' ')[0]) || name.includes(key.split(' ')[0]))) {
                similar.push(key);
            }
        });

        return similar.slice(0, 3); // Return top 3 similar foods
    }

    /**
     * Generate logging suggestions
     */
    generateLoggingSuggestions(foods) {
        const suggestions = [];

        foods.forEach(food => {
            if (food.confidence < 0.7) {
                suggestions.push(`Low confidence on ${food.name} - consider manual verification`);
            }
            
            if (food.nutrition?.estimated) {
                suggestions.push(`${food.name} nutrition estimated - check database for exact values`);
            }
        });

        return suggestions;
    }

    /**
     * Quick meal logging from image
     */
    async quickLogMeal(imageBase64, userId, mealType = 'meal') {
        const analysis = await this.analyzeFoodImage(imageBase64);
        
        const mealLog = {
            user_id: userId,
            timestamp: new Date().toISOString(),
            meal_type: mealType,
            foods: analysis.foods,
            total_nutrition: analysis.total_nutrition,
            image_analysis: true,
            confidence_score: this.calculateOverallConfidence(analysis.foods),
            suggestions: analysis.logging_suggestions
        };

        return mealLog;
    }

    /**
     * Calculate overall confidence score
     */
    calculateOverallConfidence(foods) {
        if (!foods.length) return 0;
        const avgConfidence = foods.reduce((sum, food) => sum + food.confidence, 0) / foods.length;
        return Math.round(avgConfidence * 100) / 100;
    }

    /**
     * Batch process multiple food images
     */
    async batchAnalyzeImages(imageDataArray, userContext = {}) {
        const results = [];
        
        for (const imageData of imageDataArray) {
            try {
                const analysis = await this.analyzeFoodImage(imageData.base64, userContext);
                results.push({
                    image_id: imageData.id,
                    analysis,
                    status: 'success'
                });
            } catch (error) {
                results.push({
                    image_id: imageData.id,
                    error: error.message,
                    status: 'failed'
                });
            }
        }

        return results;
    }
}

module.exports = NutritionVision;
