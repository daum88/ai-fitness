import express from 'express';

const router = express.Router();

// Dynamic import for OpenAI to avoid module issues
let openai: any = null;

// Initialize OpenAI client
const initOpenAI = async () => {
  if (!openai) {
    try {
      const { OpenAI } = await import('openai');
      openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here'
      });
    } catch (error) {
      console.error('Failed to initialize OpenAI:', error);
    }
  }
  return openai;
};

// 🎯 ANALYZE EXERCISE FORM WITH AI VISION
router.post('/analyze-form', async (req, res) => {
  try {
    console.log('🎯 AI Vision API endpoint called!');
    const { imageData, exerciseName } = req.body;
    console.log('📊 Request data:', { 
      hasImageData: !!imageData, 
      exerciseName,
      imageDataLength: imageData ? imageData.length : 0
    });

    if (!imageData || !exerciseName) {
      return res.status(400).json({ 
        error: 'Missing imageData or exerciseName' 
      });
    }

    // Initialize OpenAI client
    const openaiClient = await initOpenAI();
    
    if (!openaiClient) {
      throw new Error('OpenAI client not available');
    }

    // Create specialized prompt for exercise form analysis
    const prompt = getExercisePrompt(exerciseName);

    const response = await openaiClient.chat.completions.create({
      model: "gpt-4o-mini", // Use the more affordable model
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
                url: imageData,
                detail: "low" // Use low detail for faster processing
              }
            }
          ]
        }
      ],
      max_tokens: 500,
      temperature: 0.3
    });

    const analysis = response.choices[0]?.message?.content;
    
    if (!analysis) {
      throw new Error('No analysis received from AI');
    }

    // Parse AI response into structured data
    const structuredAnalysis = parseAIResponse(analysis, exerciseName);

    res.json({
      success: true,
      analysis: structuredAnalysis,
      rawResponse: analysis
    });

  } catch (error) {
    console.error('AI Vision analysis failed:', error);
    res.status(500).json({ 
      error: 'AI analysis failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// 📋 EXERCISE-SPECIFIC PROMPTS
function getExercisePrompt(exerciseName: string): string {
  const basePrompt = `You are an expert fitness coach analyzing exercise form. Analyze this image for a ${exerciseName} exercise.

Provide a detailed form analysis including:
1. Form Score (0-100%)
2. Safety Level (safe/warning/danger)
3. Specific Issues (list 2-3 main problems)
4. Corrections (actionable advice)
5. Exercise Phase (e.g., standing, descending, bottom, ascending)
6. Rep Quality (good/poor)

Focus on biomechanics, joint alignment, and injury prevention.`;

  const exerciseSpecific = {
    'squat': `
Key checkpoints for squats:
- Knee tracking (should track over toes, not cave inward)
- Hip hinge depth (thighs parallel to ground)
- Spine neutrality (no excessive forward lean)
- Ankle mobility and stability
- Weight distribution on feet`,

    'push-up': `
Key checkpoints for push-ups:
- Body alignment (straight line from head to heels)
- Elbow positioning (45° angle from body)
- Core engagement (no sagging or piking)
- Shoulder stability
- Range of motion (chest to floor)`,

    'deadlift': `
Key checkpoints for deadlifts:
- Spine neutrality (no rounding)
- Hip hinge pattern (hips back, not knee dominant)
- Bar path (close to body)
- Shoulder positioning (over bar)
- Foot positioning and weight distribution`
  };

  const specific = exerciseSpecific[exerciseName.toLowerCase() as keyof typeof exerciseSpecific] || '';
  
  return basePrompt + specific + `

Format your response as JSON:
{
  "formScore": number,
  "safetyLevel": "safe"|"warning"|"danger",
  "issues": ["issue1", "issue2"],
  "corrections": ["correction1", "correction2"],
  "phase": "phase_name",
  "repQuality": "good"|"poor",
  "biomechanics": {
    "kneeAngle": number,
    "hipAngle": number,
    "spineAlignment": number
  }
}`;
}

// 🧠 PARSE AI RESPONSE INTO STRUCTURED DATA
function parseAIResponse(response: string, exerciseName: string) {
  try {
    // Try to extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        formScore: parsed.formScore || 85,
        safetyLevel: parsed.safetyLevel || 'safe',
        issues: parsed.issues || [],
        corrections: parsed.corrections || [],
        phase: parsed.phase || 'neutral',
        repQuality: parsed.repQuality || 'good',
        biomechanics: parsed.biomechanics || {
          kneeAngle: 120,
          hipAngle: 135,
          spineAlignment: 10
        },
        confidence: 0.85
      };
    }
  } catch (error) {
    console.error('Failed to parse AI response:', error);
  }

  // Fallback: Extract key information with regex
  const formScoreMatch = response.match(/form score:?\s*(\d+)/i);
  const safetyMatch = response.match(/safety:?\s*(safe|warning|danger)/i);
  
  return {
    formScore: formScoreMatch ? parseInt(formScoreMatch[1]) : 85,
    safetyLevel: (safetyMatch?.[1] || 'safe') as 'safe' | 'warning' | 'danger',
    issues: extractListItems(response, ['issue', 'problem', 'error']),
    corrections: extractListItems(response, ['correction', 'fix', 'improve']),
    phase: 'neutral',
    repQuality: 'good',
    biomechanics: {
      kneeAngle: 120,
      hipAngle: 135,
      spineAlignment: 10
    },
    confidence: 0.75
  };
}

// 🔍 EXTRACT LIST ITEMS FROM TEXT
function extractListItems(text: string, keywords: string[]): string[] {
  const items: string[] = [];
  
  for (const keyword of keywords) {
    const regex = new RegExp(`${keyword}[s]?:?\\s*([^\\n]+)`, 'gi');
    const matches = text.matchAll(regex);
    
    for (const match of matches) {
      if (match[1]) {
        items.push(match[1].trim());
      }
    }
  }
  
  return items.slice(0, 3); // Limit to 3 items
}

export default router;
