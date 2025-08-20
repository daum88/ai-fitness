// Quick Win Implementation: Progress Photo Tracking

// Backend API endpoint for progress photos
app.post('/api/progress-photos', authenticateToken, upload.single('photo'), async (req, res) => {
  console.log('📸 Progress photo upload endpoint hit for user:', req.user.email);
  
  try {
    const { bodyPart, notes, measurementType } = req.body;
    const userId = req.user.id;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No photo uploaded' });
    }

    // Process the image (resize, compress)
    const processedImagePath = await processProgressPhoto(req.file.path);
    
    // Save to database
    const photoData = {
      user_id: userId,
      file_path: processedImagePath,
      body_part: bodyPart,
      notes: notes,
      measurement_type: measurementType,
      taken_at: new Date().toISOString()
    };

    const sql = `INSERT INTO progress_photos 
      (user_id, file_path, body_part, notes, measurement_type, taken_at)
      VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      photoData.user_id,
      photoData.file_path,
      photoData.body_part,
      photoData.notes,
      photoData.measurement_type,
      photoData.taken_at
    ], function(err) {
      if (err) {
        console.error('❌ Error saving progress photo:', err);
        return res.status(500).json({ error: 'Failed to save photo' });
      }

      console.log('✅ Progress photo saved with ID:', this.lastID);
      
      // Optional: Use AI to analyze body composition changes
      analyzeProgressPhoto(photoData).then(analysis => {
        res.json({
          success: true,
          photoId: this.lastID,
          analysis: analysis,
          message: 'Progress photo saved successfully'
        });
      });
    });

  } catch (error) {
    console.error('❌ Progress photo upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get progress photos timeline
app.get('/api/progress-photos', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { bodyPart, limit = 10 } = req.query;
  
  let sql = `SELECT * FROM progress_photos WHERE user_id = ?`;
  const params = [userId];
  
  if (bodyPart) {
    sql += ` AND body_part = ?`;
    params.push(bodyPart);
  }
  
  sql += ` ORDER BY taken_at DESC LIMIT ?`;
  params.push(parseInt(limit));
  
  db.all(sql, params, (err, photos) => {
    if (err) {
      console.error('❌ Error fetching progress photos:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    // Generate comparison insights
    const insights = generateProgressInsights(photos);
    
    res.json({
      photos: photos,
      insights: insights,
      totalCount: photos.length
    });
  });
});

// AI-powered progress analysis
async function analyzeProgressPhoto(photoData) {
  try {
    const imageBuffer = fs.readFileSync(photoData.file_path);
    const base64Image = imageBuffer.toString('base64');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this fitness progress photo for ${photoData.body_part}. 
              Provide insights on visible muscle definition, posture, and overall physique changes. 
              Be encouraging and constructive. Focus on: muscle definition, symmetry, posture, and visible improvements.`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 300
    });

    return {
      analysis: response.choices[0].message.content,
      confidence: 0.8,
      suggestions: [
        "Continue current routine",
        "Focus on progressive overload",
        "Consider adding variety to exercises"
      ]
    };
  } catch (error) {
    console.error('❌ AI analysis error:', error);
    return {
      analysis: "Photo saved successfully. Keep up the great work!",
      confidence: 0.0,
      suggestions: []
    };
  }
}
