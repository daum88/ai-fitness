import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Square, RotateCcw, Eye, AlertTriangle, CheckCircle, Target, Activity, Zap, Upload, Play, Film } from 'lucide-react';
import { theme } from '../../config/theme';
import { mediaPipeService, FormAnalysisResult } from '../../services/mediaPipeService';

// Simulated pose detection interfaces (for backward compatibility)
interface PoseKeypoint {
  x: number;
  y: number;
  score: number;
  name: string;
}

interface Pose {
  keypoints: PoseKeypoint[];
  score: number;
}

interface RepCount {
  count: number;
  phase: 'up' | 'down' | 'hold';
  isValid: boolean;
  confidence: number;
}

interface FormFeedback {
  overall: 'excellent' | 'good' | 'needs_improvement' | 'poor';
  score: number;
  issues: string[];
  suggestions: string[];
  biomechanics: {
    leftKneeAngle: number;
    rightKneeAngle: number;
    leftElbowAngle: number;
    rightElbowAngle: number;
    leftShoulderAngle: number;
    rightShoulderAngle: number;
    leftHipAngle: number;
    rightHipAngle: number;
    spineAlignment: number;
    symmetry: number;
    stability: number;
  };
}

interface ExerciseConfig {
  name: string;
  type: 'upper_body' | 'lower_body' | 'full_body' | 'core';
  description: string;
  instructions: string[];
  formCues: string[];
  targetMuscles: string[];
  repDetection: {
    primaryJoint: string;
    thresholds: { up: number; down: number };
    direction: 'flexion' | 'extension';
  };
}

// Comprehensive exercise configurations
const EXERCISE_CONFIGS: Record<string, ExerciseConfig> = {
  'push-ups': {
    name: 'Push-ups',
    type: 'upper_body',
    description: 'A classic compound exercise targeting chest, shoulders, and triceps',
    instructions: [
      'Start in plank position with hands slightly wider than shoulders',
      'Keep body in straight line from head to heels',
      'Lower chest to just above ground',
      'Push back up to starting position',
      'Maintain tight core throughout movement'
    ],
    formCues: [
      'Engage core to prevent sagging hips',
      'Keep elbows at 45-degree angle to body',
      'Full range of motion - chest to ground',
      'Control the descent as much as the ascent'
    ],
    targetMuscles: ['Chest', 'Shoulders', 'Triceps', 'Core'],
    repDetection: {
      primaryJoint: 'elbow',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    }
  },
  'squats': {
    name: 'Squats',
    type: 'lower_body',
    description: 'The king of lower body exercises targeting quads, glutes, and hamstrings',
    instructions: [
      'Stand with feet shoulder-width apart',
      'Toes slightly pointed outward',
      'Initiate movement by pushing hips back',
      'Lower until thighs parallel to ground',
      'Drive through heels to return to start'
    ],
    formCues: [
      'Chest up, core braced throughout',
      'Knees track over toes, don\'t cave inward',
      'Weight distributed evenly across feet',
      'Full hip and knee extension at top'
    ],
    targetMuscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Calves'],
    repDetection: {
      primaryJoint: 'knee',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    }
  },
  'lunges': {
    name: 'Lunges',
    type: 'lower_body',
    description: 'Unilateral lower body exercise for strength and stability',
    instructions: [
      'Start standing with feet hip-width apart',
      'Step forward with one leg',
      'Lower until both knees at 90 degrees',
      'Front knee stays over ankle',
      'Push back to starting position'
    ],
    formCues: [
      'Keep torso upright throughout movement',
      'Front knee doesn\'t go past toes',
      'Lower back knee toward ground',
      'Equal weight distribution between legs'
    ],
    targetMuscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Calves'],
    repDetection: {
      primaryJoint: 'front_knee',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    }
  },
  'planks': {
    name: 'Planks',
    type: 'core',
    description: 'Isometric core exercise for stability and strength',
    instructions: [
      'Start in push-up position on forearms',
      'Forearms parallel, elbows under shoulders',
      'Keep body in straight line',
      'Engage core and glutes',
      'Breathe normally while holding'
    ],
    formCues: [
      'No sagging or piking at hips',
      'Neutral spine throughout hold',
      'Engage entire core, not just abs',
      'Keep shoulders away from ears'
    ],
    targetMuscles: ['Core', 'Shoulders', 'Glutes', 'Back'],
    repDetection: {
      primaryJoint: 'hold_time',
      thresholds: { up: 0, down: 0 },
      direction: 'extension'
    }
  },
  'burpees': {
    name: 'Burpees',
    type: 'full_body',
    description: 'High-intensity full-body exercise combining strength and cardio',
    instructions: [
      'Start standing with feet shoulder-width apart',
      'Drop into squat, place hands on ground',
      'Jump feet back into plank position',
      'Perform push-up (optional)',
      'Jump feet back to squat, then jump up'
    ],
    formCues: [
      'Maintain form even when fatigued',
      'Land softly from jumps',
      'Keep core engaged throughout',
      'Full extension on jump up'
    ],
    targetMuscles: ['Full Body', 'Cardiovascular'],
    repDetection: {
      primaryJoint: 'body_position',
      thresholds: { up: 180, down: 45 },
      direction: 'extension'
    }
  },
  'bicep-curls': {
    name: 'Bicep Curls',
    type: 'upper_body',
    description: 'Isolation exercise targeting the biceps muscles',
    instructions: [
      'Stand with feet hip-width apart',
      'Hold weights with arms extended',
      'Keep elbows close to body',
      'Curl weights up to shoulders',
      'Lower with control'
    ],
    formCues: [
      'No swinging or momentum',
      'Elbows stay stationary',
      'Full range of motion',
      'Squeeze at the top'
    ],
    targetMuscles: ['Biceps', 'Forearms'],
    repDetection: {
      primaryJoint: 'elbow',
      thresholds: { up: 45, down: 160 },
      direction: 'flexion'
    }
  }
};

const AIFormCoachAdvanced: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string>('push-ups');
  const [customExercise, setCustomExercise] = useState<string>('');
  const [analysisMode, setAnalysisMode] = useState<'live' | 'upload'>('live');
  const [uploadedVideo, setUploadedVideo] = useState<File | null>(null);
  const [videoAnalysisResults, setVideoAnalysisResults] = useState<FormAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [repCount, setRepCount] = useState<RepCount>({
    count: 0,
    phase: 'up',
    isValid: true,
    confidence: 0
  });
  const [currentFeedback, setCurrentFeedback] = useState<FormFeedback | null>(null);
  const [sessionStats, setSessionStats] = useState({
    totalReps: 0,
    goodReps: 0,
    averageScore: 0,
    duration: 0,
    bestScore: 0,
    caloriesBurned: 0
  });
  const [startTime, setStartTime] = useState<number | null>(null);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<number>(0);

  // Helper function to get the current exercise name
  const getCurrentExercise = useCallback(() => {
    if (selectedExercise === 'custom') {
      const result = customExercise.trim() || 'general exercise';
      console.log(`🔍 Custom exercise selected: "${result}"`);
      return result;
    }
    console.log(`🔍 Predefined exercise selected: "${selectedExercise}"`);
    return selectedExercise;
  }, [selectedExercise, customExercise]);

  // Initialize MediaPipe on component mount
  useEffect(() => {
    const initializeMediaPipe = async () => {
      setIsInitializing(true);
      try {
        await mediaPipeService.initialize();
        console.log('✅ MediaPipe initialized successfully');
      } catch (error) {
        console.error('❌ MediaPipe initialization failed:', error);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeMediaPipe();

    // Cleanup on unmount
    return () => {
      mediaPipeService.dispose();
    };
  }, []);

  // MediaPipe pose analysis
  const analyzeWithMediaPipe = useCallback(async () => {
    if (!videoRef.current || isInitializing) return;

    try {
      const video = videoRef.current;
      const timestamp = performance.now();
      
      // Detect pose using MediaPipe
      const poseResults = await mediaPipeService.detectPose(video, timestamp);
      
      if (poseResults && poseResults.landmarks && poseResults.landmarks.length > 0) {
        const landmarks = poseResults.landmarks[0]; // Get first person's landmarks
        const currentExercise = getCurrentExercise();
        
        // Analyze form using MediaPipe
        const analysisResult = mediaPipeService.analyzeExerciseForm(landmarks, currentExercise);
        
        // Convert to FormFeedback format
        const feedback: FormFeedback = {
          overall: analysisResult.formScore >= 90 ? 'excellent' :
                  analysisResult.formScore >= 75 ? 'good' :
                  analysisResult.formScore >= 60 ? 'needs_improvement' : 'poor',
          score: analysisResult.formScore,
          issues: analysisResult.issues,
          suggestions: analysisResult.corrections,
          biomechanics: analysisResult.biomechanics
        };

        setCurrentFeedback(feedback);

        // Handle rep counting
        if (analysisResult.repDetection && analysisResult.repDetection.isRep && selectedExercise !== 'planks') {
          setRepCount(prev => {
            const newCount = prev.count + 1;
            const isGoodRep = analysisResult.formScore >= 75;
            
            setSessionStats(prevStats => ({
              ...prevStats,
              totalReps: newCount,
              goodReps: isGoodRep ? prevStats.goodReps + 1 : prevStats.goodReps,
              caloriesBurned: Math.round(newCount * 0.5)
            }));
            
            return {
              count: newCount,
              phase: analysisResult.repDetection?.phase === 'up' ? 'up' : 'down',
              confidence: analysisResult.repDetection?.confidence || 0,
              isValid: isGoodRep
            };
          });
        }

        // Update session stats
        setSessionStats(prev => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, analysisResult.formScore),
          averageScore: prev.totalReps > 0 ? 
            (prev.averageScore * prev.totalReps + analysisResult.formScore) / (prev.totalReps + 1) :
            analysisResult.formScore
        }));

        console.log(`✅ MediaPipe Analysis - Score: ${analysisResult.formScore}%`);
      }

    } catch (error) {
      console.error('❌ MediaPipe analysis failed:', error);
    }
  }, [getCurrentExercise, selectedExercise, isInitializing]);

  // Real-time MediaPipe analysis loop
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRecording && analysisMode === 'live') {
      setIsAnalyzing(true);
      
      interval = setInterval(async () => {
        const now = Date.now();
        
        // Throttle analysis to every 1 second for smooth performance
        if (now - lastAnalysisTime > 1000) {
          setLastAnalysisTime(now);
          await analyzeWithMediaPipe();
        }
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
      setIsAnalyzing(false);
    };
  }, [isRecording, analysisMode, analyzeWithMediaPipe, lastAnalysisTime]);

  // Handle video upload
  const handleVideoUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      alert('Please select a video file');
      return;
    }

    setUploadedVideo(file);
    setVideoAnalysisResults(null);
    console.log('📁 Video file selected:', file.name);
  }, []);

  // Analyze uploaded video with MediaPipe
  const analyzeUploadedVideo = useCallback(async () => {
    if (!uploadedVideo) return;

    setIsAnalyzing(true);
    
    try {
      console.log('🎬 Starting automatic exercise detection and analysis...');
      
      // Reset MediaPipe timestamp tracking for new video analysis
      mediaPipeService.resetTimestampTracking();
      
      // Create video element for analysis
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }
      
      video.src = URL.createObjectURL(uploadedVideo);
      video.muted = true;
      video.crossOrigin = 'anonymous';
      
      // Wait for video to load
      await new Promise((resolve, reject) => {
        video.addEventListener('loadedmetadata', resolve);
        video.addEventListener('error', reject);
        video.load();
      });

      console.log(`📹 Video loaded: ${video.duration}s duration, ${video.videoWidth}x${video.videoHeight}`);
      
      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // First pass: Detect exercise type from multiple frames
      const detectionFrames = Math.min(5, Math.floor(video.duration * 1)); // Sample 1 frame per second, max 5
      const detectedExercises: string[] = [];
      
      console.log('🔍 Phase 1: Detecting exercise type...');
      
      for (let i = 0; i < detectionFrames; i++) {
        try {
          // Seek to specific time for detection
          const time = (video.duration / (detectionFrames - 1)) * i;
          video.currentTime = time;
          
          // Wait for seek to complete
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Seek timeout')), 2000);
            
            const onSeeked = () => {
              clearTimeout(timeout);
              video.removeEventListener('seeked', onSeeked);
              video.removeEventListener('error', onError);
              resolve(undefined);
            };
            
            const onError = () => {
              clearTimeout(timeout);
              video.removeEventListener('seeked', onSeeked);
              video.removeEventListener('error', onError);
              reject(new Error('Seek failed'));
            };
            
            video.addEventListener('seeked', onSeeked);
            video.addEventListener('error', onError);
          });
          
          const timestamp = time * 1000;
          const poseResults = await mediaPipeService.detectPoseFromVideoFrame(video);
          
          if (poseResults && poseResults.landmarks && poseResults.landmarks.length > 0) {
            const landmarks = poseResults.landmarks[0];
            const detectedExercise = mediaPipeService.detectExerciseType(landmarks);
            if (detectedExercise !== 'unknown') {
              detectedExercises.push(detectedExercise);
              console.log(`🎯 Frame ${i + 1}: Detected ${detectedExercise}`);
            }
          }
          
          // Small delay between frame analyses to help MediaPipe
          await new Promise(resolve => setTimeout(resolve, 50));
          
        } catch (frameError) {
          console.warn(`⚠️ Failed to analyze detection frame ${i + 1}:`, frameError);
        }
      }
      
      // Determine the most commonly detected exercise
      let autoDetectedExercise = 'unknown';
      if (detectedExercises.length > 0) {
        const exerciseCounts = detectedExercises.reduce((acc, exercise) => {
          acc[exercise] = (acc[exercise] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        autoDetectedExercise = Object.entries(exerciseCounts)
          .sort(([,a], [,b]) => b - a)[0][0];
        
        console.log(`🎯 AUTO-DETECTED EXERCISE: ${autoDetectedExercise.toUpperCase()}`);
        console.log('🔍 Detection votes:', exerciseCounts);
      } else {
        console.log('⚠️ Could not auto-detect exercise type');
      }

      // Second pass: Analyze video with detected exercise type
      const analysisPoints = Math.min(8, Math.floor(video.duration * 2)); // 2 frames per second, max 8
      const results: FormAnalysisResult[] = [];
      
      console.log(`📊 Phase 2: Analyzing ${analysisPoints} frames for ${autoDetectedExercise}...`);
      
      for (let i = 0; i < analysisPoints; i++) {
        try {
          // Seek to specific time
          const time = (video.duration / (analysisPoints - 1)) * i;
          video.currentTime = time;
          
          // Wait for seek to complete
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Seek timeout')), 2000);
            
            const onSeeked = () => {
              clearTimeout(timeout);
              video.removeEventListener('seeked', onSeeked);
              video.removeEventListener('error', onError);
              resolve(undefined);
            };
            
            const onError = () => {
              clearTimeout(timeout);
              video.removeEventListener('seeked', onSeeked);
              video.removeEventListener('error', onError);
              reject(new Error('Seek failed'));
            };
            
            video.addEventListener('seeked', onSeeked);
            video.addEventListener('error', onError);
          });
          
          // Draw current frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Create a temporary video element from the canvas frame
          const frameBlob = await new Promise<Blob>((resolve) => {
            canvas.toBlob((blob) => {
              if (blob) resolve(blob);
            }, 'image/jpeg', 0.8);
          });
          
          // Create temporary image element for MediaPipe
          const img = new Image();
          img.src = URL.createObjectURL(frameBlob);
          
          await new Promise((resolve) => {
            img.onload = resolve;
          });
          
          const timestamp = time * 1000;
          const poseResults = await mediaPipeService.detectPoseFromVideoFrame(video);
          
          if (poseResults && poseResults.landmarks && poseResults.landmarks.length > 0) {
            const landmarks = poseResults.landmarks[0];
            const analysisResult = mediaPipeService.analyzeExerciseForm(landmarks, autoDetectedExercise);
            results.push(analysisResult);
            console.log(`✅ Frame ${i + 1}/${analysisPoints}: Score ${analysisResult.formScore}%`);
          } else {
            console.log(`⚠️ Frame ${i + 1}/${analysisPoints}: No pose detected`);
          }
          
          // Clean up
          URL.revokeObjectURL(img.src);
          
          // Small delay between frame analyses to help MediaPipe
          await new Promise(resolve => setTimeout(resolve, 50));
          
        } catch (frameError) {
          console.warn(`⚠️ Failed to analyze frame ${i + 1}:`, frameError);
        }
      }
      
      // Process results
      if (results.length > 0) {
        console.log(`📊 Analysis complete: ${results.length} frames analyzed for ${autoDetectedExercise}`);
        
        // Calculate aggregated results
        const avgScore = results.reduce((sum, r) => sum + r.formScore, 0) / results.length;
        const allIssues = [...new Set(results.flatMap(r => r.issues))];
        const allCorrections = [...new Set(results.flatMap(r => r.corrections))];
        
        // Determine overall safety level
        const avgSafetyScore = results.reduce((sum, r) => {
          return sum + (r.safetyLevel === 'safe' ? 100 : r.safetyLevel === 'warning' ? 70 : 30);
        }, 0) / results.length;
        
        const overallSafety = avgSafetyScore >= 90 ? 'safe' : avgSafetyScore >= 60 ? 'warning' : 'danger';
        
        // Get the most recent biomechanics data
        const latestBiomechanics = results[results.length - 1]?.biomechanics || {
          leftKneeAngle: 0,
          rightKneeAngle: 0,
          leftElbowAngle: 0,
          rightElbowAngle: 0,
          leftShoulderAngle: 0,
          rightShoulderAngle: 0,
          leftHipAngle: 0,
          rightHipAngle: 0,
          spineAlignment: 0,
          symmetry: 0,
          stability: 0
        };
        
        setVideoAnalysisResults({
          formScore: Math.round(avgScore),
          issues: allIssues,
          corrections: allCorrections,
          confidence: Math.min(0.9, results.length / analysisPoints), // Higher confidence with more successful analyses
          safetyLevel: overallSafety,
          phase: 'execution',
          biomechanics: latestBiomechanics,
          detectedExercise: autoDetectedExercise // Add detected exercise to results
        });
        
        console.log(`🎯 Final Analysis: ${autoDetectedExercise.toUpperCase()} - ${Math.round(avgScore)}% average score, ${allIssues.length} issues, ${allCorrections.length} corrections`);
      } else {
        // No pose detected in any frame
        setVideoAnalysisResults({
          formScore: 0,
          issues: ['No pose detected in video'],
          corrections: ['Ensure you are clearly visible in the video', 'Check lighting and camera angle', 'Make sure the exercise is being performed'],
          confidence: 0,
          safetyLevel: 'warning',
          phase: 'preparation',
          biomechanics: {
            leftKneeAngle: 0,
            rightKneeAngle: 0,
            leftElbowAngle: 0,
            rightElbowAngle: 0,
            leftShoulderAngle: 0,
            rightShoulderAngle: 0,
            leftHipAngle: 0,
            rightHipAngle: 0,
            spineAlignment: 0,
            symmetry: 0,
            stability: 0
          },
          detectedExercise: 'unknown'
        });
        
        console.log('⚠️ No pose detected in any video frame');
      }
      
      // Cleanup
      URL.revokeObjectURL(video.src);
      console.log('✅ Automatic exercise detection and analysis completed');
      
    } catch (error) {
      console.error('❌ Video analysis failed:', error);
      
      // Show user-friendly error
      setVideoAnalysisResults({
        formScore: 0,
        issues: ['Video analysis failed'],
        corrections: ['Try a different video format', 'Ensure video is not corrupted', 'Check that you are visible in the video'],
        confidence: 0,
        safetyLevel: 'warning',
        phase: 'preparation',
        biomechanics: {
          leftKneeAngle: 0,
          rightKneeAngle: 0,
          leftElbowAngle: 0,
          rightElbowAngle: 0,
          leftShoulderAngle: 0,
          rightShoulderAngle: 0,
          leftHipAngle: 0,
          rightHipAngle: 0,
          spineAlignment: 0,
          symmetry: 0,
          stability: 0
        },
        detectedExercise: 'unknown'
      });
      
      alert('Video analysis failed. Please try again with a different video.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [uploadedVideo]); // Removed getCurrentExercise dependency  // Start camera and MediaPipe analysis
  const startAnalysis = useCallback(async () => {
    try {
      console.log('🤖 Starting MediaPipe Form Analysis...');
      
      // Clear any previous feedback
      setCurrentFeedback(null);
      
      // Try to get camera
      console.log('📹 Requesting camera access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280, min: 640 }, 
          height: { ideal: 720, min: 480 }, 
          facingMode: 'user' 
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        // Wait for video to be ready
        videoRef.current.onloadedmetadata = () => {
          console.log('✅ Camera stream ready');
          setIsRecording(true);
          setStartTime(Date.now());
          console.log('🔴 Real-time MediaPipe analysis started');
        };
      }
      
    } catch (err) {
      console.error('📹 Camera access failed:', err);
      
      const error = err as any;
      
      // Show user-friendly error message
      if (error.name === 'NotAllowedError') {
        alert('🚫 Camera access denied. Please allow camera permissions to use real-time analysis.\n\nYou can still upload videos for analysis!');
      } else if (error.name === 'NotFoundError') {
        alert('📹 No camera found. You can still upload videos for analysis!');
      } else {
        alert('❌ Camera setup failed. You can still upload videos for analysis!');
      }
      
      console.log('ℹ️ Real-time analysis unavailable - user can upload videos instead');
    }
  }, []);

  // Stop analysis
  const stopAnalysis = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsRecording(false);
    setStartTime(null);
    setIsAnalyzing(false);
    console.log('🛑 AI Analysis stopped');
  }, []);

  // Update session duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRecording && startTime) {
      interval = setInterval(() => {
        setSessionStats(prev => ({
          ...prev,
          duration: (Date.now() - startTime) / 1000
        }));
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, startTime]);

  // Reset session
  const resetSession = () => {
    setRepCount({ count: 0, phase: 'up', isValid: true, confidence: 0 });
    setSessionStats({ 
      totalReps: 0, 
      goodReps: 0, 
      averageScore: 0, 
      duration: 0,
      bestScore: 0,
      caloriesBurned: 0
    });
    setCurrentFeedback(null);
  };

  const exerciseConfig = EXERCISE_CONFIGS[selectedExercise];

  return (
    <div style={{
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      minHeight: '100vh',
      color: '#ffffff',
      padding: '20px',
      paddingBottom: '100px'
    }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '32px',
          marginBottom: '32px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{
                fontSize: '36px',
                fontWeight: '800',
                background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: '0 0 16px 0'
              }}>
                🤖 MediaPipe Form Coach
              </h1>
              <p style={{ color: '#bbb', margin: 0, fontSize: '18px' }}>
                Real-time pose detection with Google MediaPipe • Zero API costs • On-device processing
              </p>
            </div>
            
            {(isAnalyzing || isInitializing) && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                background: isInitializing ? 
                  'linear-gradient(135deg, #ff9500 0%, #ff7675 100%)' :
                  'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)',
                borderRadius: '20px',
                color: '#000',
                fontWeight: '600'
              }}>
                <Zap size={20} />
                {isInitializing ? 'Loading MediaPipe...' : 'MediaPipe Analyzing...'}
              </div>
            )}
          </div>
          
          {isInitializing && (
            <div style={{
              marginTop: '16px',
              padding: '12px 20px',
              background: 'rgba(255, 165, 0, 0.2)',
              border: '1px solid rgba(255, 165, 0, 0.3)',
              borderRadius: '16px',
              fontSize: '16px',
              color: '#ffaa00',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Activity size={20} />
              Initializing MediaPipe AI Model...
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '32px' }}>
          {/* Main Analysis Area */}
          <div>
            {/* Exercise Selection - Only for Live Analysis */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '20px', alignItems: 'end' }}>
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '12px',
                    fontSize: '18px',
                    fontWeight: '600',
                    color: theme.accent
                  }}>
                    Exercise Selection (Live Camera Only)
                  </label>
                  <p style={{
                    color: '#888',
                    fontSize: '14px',
                    marginBottom: '16px',
                    lineHeight: '1.4'
                  }}>
                    For video uploads, the AI will automatically detect the exercise type
                  </p>
                  {/* Custom exercise input or predefined selection */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <select
                      value={selectedExercise}
                      onChange={(e) => setSelectedExercise(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '16px',
                        background: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 215, 0, 0.3)',
                        borderRadius: '12px',
                        color: '#ffffff',
                        fontSize: '16px',
                        fontWeight: '600'
                      }}
                    >
                      <option value="custom" style={{ background: '#1a1a1a' }}>
                        Custom Exercise (type below)
                      </option>
                      {Object.entries(EXERCISE_CONFIGS).map(([key, config]) => (
                        <option key={key} value={key} style={{ background: '#1a1a1a' }}>
                          {config.name} ({config.type.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {selectedExercise === 'custom' && (
                    <input
                      type="text"
                      placeholder="Enter any exercise (e.g., burpees, mountain climbers, yoga poses...)"
                      value={customExercise}
                      onChange={(e) => setCustomExercise(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '16px',
                        background: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 215, 0, 0.3)',
                        borderRadius: '12px',
                        color: '#ffffff',
                        fontSize: '16px',
                        fontWeight: '600',
                        marginTop: '12px'
                      }}
                    />
                  )}
                </div>
                
                <div style={{
                  padding: '12px 16px',
                  background: `linear-gradient(135deg, ${
                    exerciseConfig.type === 'upper_body' ? '#ff6b6b, #ff4757' :
                    exerciseConfig.type === 'lower_body' ? '#4ecdc4, #00cec9' :
                    exerciseConfig.type === 'core' ? '#ff9f43, #ff7675' :
                    '#6c5ce7, #a29bfe'
                  })`,
                  borderRadius: '12px',
                  color: '#fff',
                  fontWeight: '600',
                  textAlign: 'center',
                  minWidth: '120px'
                }}>
                  {exerciseConfig.type.replace('_', ' ').toUpperCase()}
                </div>
              </div>
            </div>

            {/* Video/Analysis Container */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{
                position: 'relative',
                borderRadius: '16px',
                overflow: 'hidden',
                marginBottom: '32px',
                background: '#000',
                aspectRatio: '16/9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
                
                <canvas
                  ref={canvasRef}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    display: 'none' // Hidden canvas for frame capture
                  }}
                />
                
                {!isRecording && (
                  <div style={{
                    position: 'absolute',
                    textAlign: 'center',
                    color: '#bbb'
                  }}>
                    <Activity size={64} style={{ 
                      marginBottom: '20px', 
                      color: theme.accent,
                      filter: isAnalyzing ? 'drop-shadow(0 0 20px #FFD700)' : 'none',
                      animation: isAnalyzing ? 'pulse 2s infinite' : 'none'
                    }} />
                    <div style={{ fontSize: '24px', fontWeight: '600', marginBottom: '12px' }}>
                      MediaPipe AI Form Analysis {isInitializing ? 'Initializing...' : 'Ready'}
                    </div>
                    <div style={{ fontSize: '16px' }}>
                      {isInitializing ? 
                        'Loading AI models...' : 
                        'Click Start Analysis to begin your workout'
                      }
                    </div>
                  </div>
                )}
                
                {/* Performance Overlay */}
                {isRecording && (
                  <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    display: 'flex',
                    gap: '16px'
                  }}>
                    {/* Rep Counter */}
                    <div style={{
                      background: 'rgba(0, 0, 0, 0.9)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '16px',
                      padding: '16px 20px',
                      border: '1px solid rgba(255, 215, 0, 0.3)'
                    }}>
                      <div style={{
                        fontSize: '32px',
                        fontWeight: '800',
                        color: theme.accent,
                        marginBottom: '4px'
                      }}>
                        {selectedExercise === 'planks' ? 
                          `${Math.floor(sessionStats.duration)}s` : 
                          `${repCount.count}`
                        }
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#bbb',
                        textTransform: 'uppercase',
                        fontWeight: '600'
                      }}>
                        {selectedExercise === 'planks' ? 'Hold Time' : 'Reps'}
                      </div>
                    </div>

                    {/* Live Score */}
                    {currentFeedback && (
                      <div style={{
                        background: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '16px',
                        padding: '16px 20px',
                        border: `1px solid ${
                          currentFeedback.overall === 'excellent' ? '#00ff88' :
                          currentFeedback.overall === 'good' ? '#FFD700' :
                          currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                        }`
                      }}>
                        <div style={{
                          fontSize: '32px',
                          fontWeight: '800',
                          color: currentFeedback.overall === 'excellent' ? '#00ff88' :
                                 currentFeedback.overall === 'good' ? '#FFD700' :
                                 currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444',
                          marginBottom: '4px'
                        }}>
                          {Math.round(currentFeedback.score)}%
                        </div>
                        <div style={{
                          fontSize: '12px',
                          color: '#bbb',
                          textTransform: 'uppercase',
                          fontWeight: '600'
                        }}>
                          Form Score
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Controls */}
              <div style={{
                display: 'flex',
                gap: '16px',
                justifyContent: 'center'
              }}>
                {!isRecording ? (
                  <button
                    onClick={startAnalysis}
                    disabled={isInitializing}
                    style={{
                      background: isInitializing ? 
                        'linear-gradient(135deg, #666 0%, #444 100%)' :
                        'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)',
                      color: isInitializing ? '#999' : '#000',
                      border: 'none',
                      padding: '16px 32px',
                      borderRadius: '30px',
                      cursor: isInitializing ? 'not-allowed' : 'pointer',
                      fontWeight: '700',
                      fontSize: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      boxShadow: isInitializing ? 'none' : '0 8px 24px rgba(0, 255, 136, 0.3)'
                    }}
                  >
                    <Camera size={24} />
                    {isInitializing ? 'Initializing MediaPipe...' : 'Start MediaPipe Analysis'}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={stopAnalysis}
                      style={{
                        background: 'linear-gradient(135deg, #ff4444 0%, #cc0000 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '16px 32px',
                        borderRadius: '30px',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        boxShadow: '0 8px 24px rgba(255, 68, 68, 0.3)'
                      }}
                    >
                      <Square size={24} />
                      Stop Analysis
                    </button>
                    <button
                      onClick={resetSession}
                      style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        color: '#ffffff',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        padding: '16px 32px',
                        borderRadius: '30px',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}
                    >
                      <RotateCcw size={24} />
                      Reset Session
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Side Panel - Analytics & Feedback */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Exercise Information */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                color: theme.accent,
                fontSize: '20px',
                fontWeight: '700',
                marginBottom: '16px',
                margin: 0
              }}>
                📋 {exerciseConfig.name}
              </h3>
              
              <p style={{
                color: '#bbb',
                fontSize: '14px',
                marginBottom: '16px',
                lineHeight: '1.5'
              }}>
                {exerciseConfig.description}
              </p>

              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ color: '#00ff88', fontSize: '14px', margin: '0 0 8px 0' }}>
                  Target Muscles:
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {exerciseConfig.targetMuscles.map((muscle, index) => (
                    <span key={index} style={{
                      padding: '4px 8px',
                      background: 'rgba(0, 255, 136, 0.2)',
                      border: '1px solid rgba(0, 255, 136, 0.3)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#00ff88'
                    }}>
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ color: '#FFD700', fontSize: '14px', margin: '0 0 8px 0' }}>
                  Form Cues:
                </h4>
                {exerciseConfig.formCues.slice(0, 3).map((cue, index) => (
                  <div key={index} style={{
                    fontSize: '12px',
                    color: '#ccc',
                    marginBottom: '4px',
                    paddingLeft: '16px',
                    position: 'relative'
                  }}>
                    <span style={{
                      position: 'absolute',
                      left: 0,
                      color: '#FFD700'
                    }}>•</span>
                    {cue}
                  </div>
                ))}
              </div>
            </div>

            {/* Real-time Feedback */}
            {currentFeedback && isRecording && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: `2px solid ${
                  currentFeedback.overall === 'excellent' ? '#00ff88' :
                  currentFeedback.overall === 'good' ? '#FFD700' :
                  currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                }`,
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '20px'
                }}>
                  {currentFeedback.overall === 'excellent' ? (
                    <CheckCircle size={24} color="#00ff88" />
                  ) : currentFeedback.overall === 'good' ? (
                    <Target size={24} color="#FFD700" />
                  ) : (
                    <AlertTriangle size={24} color="#ff9500" />
                  )}
                  <div>
                    <h3 style={{
                      margin: 0,
                      fontSize: '20px',
                      fontWeight: '700',
                      color: currentFeedback.overall === 'excellent' ? '#00ff88' :
                             currentFeedback.overall === 'good' ? '#FFD700' :
                             currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                    }}>
                      {Math.round(currentFeedback.score)}% Form Score
                    </h3>
                    <div style={{
                      fontSize: '14px',
                      color: '#bbb',
                      textTransform: 'capitalize'
                    }}>
                      {currentFeedback.overall.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                {currentFeedback.issues.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ color: '#ff9500', fontSize: '14px', margin: '0 0 8px 0' }}>
                      ⚠️ Issues Detected:
                    </h4>
                    {currentFeedback.issues.map((issue, index) => (
                      <div key={index} style={{
                        fontSize: '13px',
                        color: '#ffaa88',
                        marginBottom: '6px',
                        paddingLeft: '16px',
                        position: 'relative'
                      }}>
                        <span style={{
                          position: 'absolute',
                          left: 0,
                          color: '#ff9500'
                        }}>•</span>
                        {issue}
                      </div>
                    ))}
                  </div>
                )}

                {currentFeedback.suggestions.length > 0 && (
                  <div>
                    <h4 style={{ color: '#00ff88', fontSize: '14px', margin: '0 0 8px 0' }}>
                      💡 Suggestions:
                    </h4>
                    {currentFeedback.suggestions.map((suggestion, index) => (
                      <div key={index} style={{
                        fontSize: '13px',
                        color: '#88ffaa',
                        marginBottom: '6px',
                        paddingLeft: '16px',
                        position: 'relative'
                      }}>
                        <span style={{
                          position: 'absolute',
                          left: 0,
                          color: '#00ff88'
                        }}>•</span>
                        {suggestion}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Session Analytics */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                color: theme.accent,
                fontSize: '18px',
                fontWeight: '700',
                marginBottom: '20px',
                margin: 0
              }}>
                📊 Session Analytics
              </h3>
              
              <div style={{ display: 'grid', gap: '16px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>
                    {selectedExercise === 'planks' ? 'Hold Time:' : 'Total Reps:'}
                  </span>
                  <span style={{ color: '#fff', fontWeight: '700', fontSize: '16px' }}>
                    {selectedExercise === 'planks' ? 
                      `${Math.floor(sessionStats.duration)}s` : 
                      sessionStats.totalReps
                    }
                  </span>
                </div>
                
                {selectedExercise !== 'planks' && (
                  <>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '8px'
                    }}>
                      <span style={{ color: '#bbb', fontSize: '14px' }}>Good Form:</span>
                      <span style={{ color: '#00ff88', fontWeight: '700', fontSize: '16px' }}>
                        {sessionStats.goodReps}
                      </span>
                    </div>
                    
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '8px'
                    }}>
                      <span style={{ color: '#bbb', fontSize: '14px' }}>Accuracy:</span>
                      <span style={{ color: theme.accent, fontWeight: '700', fontSize: '16px' }}>
                        {sessionStats.totalReps > 0 ? 
                          Math.round((sessionStats.goodReps / sessionStats.totalReps) * 100) : 0}%
                      </span>
                    </div>
                  </>
                )}
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Best Score:</span>
                  <span style={{ color: '#FFD700', fontWeight: '700', fontSize: '16px' }}>
                    {Math.round(sessionStats.bestScore)}%
                  </span>
                </div>
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Duration:</span>
                  <span style={{ color: '#fff', fontWeight: '700', fontSize: '16px' }}>
                    {Math.floor(sessionStats.duration / 60)}:{String(Math.floor(sessionStats.duration % 60)).padStart(2, '0')}
                  </span>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Calories:</span>
                  <span style={{ color: '#ff6b6b', fontWeight: '700', fontSize: '16px' }}>
                    {sessionStats.caloriesBurned}
                  </span>
                </div>
              </div>
            </div>

            {/* Biomechanics Data */}
            {currentFeedback && isRecording && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
              }}>
                <h3 style={{
                  color: theme.accent,
                  fontSize: '18px',
                  fontWeight: '700',
                  marginBottom: '20px',
                  margin: 0
                }}>
                  ⚙️ Biomechanics
                </h3>
                
                <div style={{ display: 'grid', gap: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Symmetry:</span>
                    <span style={{ 
                      color: currentFeedback.biomechanics.symmetry > 85 ? '#00ff88' : '#ff9500',
                      fontWeight: '600'
                    }}>
                      {Math.round(currentFeedback.biomechanics.symmetry)}%
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Spine Alignment:</span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>
                      {Math.round(currentFeedback.biomechanics.spineAlignment)}°
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Left Knee:</span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>
                      {Math.round(currentFeedback.biomechanics.leftKneeAngle)}°
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Right Knee:</span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>
                      {Math.round(currentFeedback.biomechanics.rightKneeAngle)}°
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Left Elbow:</span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>
                      {Math.round(currentFeedback.biomechanics.leftElbowAngle)}°
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Right Elbow:</span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>
                      {Math.round(currentFeedback.biomechanics.rightElbowAngle)}°
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Stability:</span>
                    <span style={{ 
                      color: currentFeedback.biomechanics.stability > 80 ? '#00ff88' : '#ff9500',
                      fontWeight: '600'
                    }}>
                      {Math.round(currentFeedback.biomechanics.stability)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Video Upload Section */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '20px',
          padding: '24px',
          marginTop: '24px'
        }}>
          <h3 style={{
            margin: '0 0 20px 0',
            fontSize: '20px',
            fontWeight: '700',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <Upload size={24} color="#667eea" />
            🤖 Smart Video Analysis
            <span style={{
              fontSize: '14px',
              color: '#00ff88',
              fontWeight: '500',
              background: 'rgba(0, 255, 136, 0.2)',
              padding: '4px 8px',
              borderRadius: '8px',
              border: '1px solid rgba(0, 255, 136, 0.3)'
            }}>
              Auto-Detection
            </span>
          </h3>
          
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                style={{
                  position: 'absolute',
                  opacity: 0,
                  width: '100%',
                  height: '100%',
                  cursor: 'pointer'
                }}
              />
              <button style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 20px',
                color: 'white',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                pointerEvents: 'none'
              }}>
                <Film size={18} />
                Choose Video File
              </button>
            </div>
            
            {uploadedVideo && (
              <button
                onClick={analyzeUploadedVideo}
                disabled={isAnalyzing}
                style={{
                  background: isAnalyzing ? '#666' : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  color: 'white',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Play size={18} />
                {isAnalyzing ? 'Auto-Detecting & Analyzing...' : 'Auto-Detect & Analyze Exercise'}
              </button>
            )}
          </div>

          {uploadedVideo && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              fontSize: '14px',
              color: '#bbb'
            }}>
              📁 Selected: {uploadedVideo.name}<br/>
              🤖 AI will automatically detect the exercise type<br/>
              📏 Size: {(uploadedVideo.size / 1024 / 1024).toFixed(1)} MB
            </div>
          )}

          {videoAnalysisResults && (
            <div style={{
              marginTop: '20px',
              padding: '20px',
              background: 'rgba(0, 0, 0, 0.3)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h4 style={{
                margin: '0 0 16px 0',
                color: '#fff',
                fontSize: '16px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                🎬 Video Analysis Results
                {videoAnalysisResults.detectedExercise && videoAnalysisResults.detectedExercise !== 'unknown' && (
                  <span style={{
                    fontSize: '14px',
                    color: '#00ff88',
                    fontWeight: '700',
                    background: 'rgba(0, 255, 136, 0.2)',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    border: '1px solid rgba(0, 255, 136, 0.3)',
                    textTransform: 'capitalize'
                  }}>
                    🎯 {videoAnalysisResults.detectedExercise.replace('-', ' ')}
                  </span>
                )}
                {videoAnalysisResults.detectedExercise === 'unknown' && (
                  <span style={{
                    fontSize: '12px',
                    color: '#ff9500',
                    fontWeight: '400',
                    background: 'rgba(255, 149, 0, 0.2)',
                    padding: '4px 8px',
                    borderRadius: '8px'
                  }}>
                    ⚠️ Exercise not detected
                  </span>
                )}
              </h4>
              
              <div style={{
                display: 'grid',
                gap: '12px',
                fontSize: '14px'
              }}>
                {videoAnalysisResults.detectedExercise && videoAnalysisResults.detectedExercise !== 'unknown' && (
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'rgba(0, 255, 136, 0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(0, 255, 136, 0.2)'
                  }}>
                    <span style={{ color: '#00ff88', fontWeight: '600' }}>🎯 Detected Exercise:</span>
                    <span style={{ 
                      color: '#00ff88',
                      fontWeight: '600',
                      textTransform: 'capitalize'
                    }}>
                      {videoAnalysisResults.detectedExercise.replace('-', ' ')}
                    </span>
                  </div>
                )}
                
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#bbb' }}>Overall Score:</span>
                  <span style={{ 
                    color: videoAnalysisResults.formScore >= 80 ? '#00ff88' : 
                           videoAnalysisResults.formScore >= 60 ? '#FFD700' : '#ff4444',
                    fontWeight: '600'
                  }}>
                    {videoAnalysisResults.formScore}%
                  </span>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#bbb' }}>Confidence:</span>
                  <span style={{ 
                    color: videoAnalysisResults.confidence >= 0.8 ? '#00ff88' : 
                           videoAnalysisResults.confidence >= 0.6 ? '#FFD700' : '#ff9500',
                    fontWeight: '600'
                  }}>
                    {Math.round(videoAnalysisResults.confidence * 100)}%
                  </span>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#bbb' }}>Safety Level:</span>
                  <span style={{ 
                    color: videoAnalysisResults.safetyLevel === 'safe' ? '#00ff88' : 
                           videoAnalysisResults.safetyLevel === 'warning' ? '#FFD700' : '#ff4444',
                    fontWeight: '600',
                    textTransform: 'capitalize'
                  }}>
                    {videoAnalysisResults.safetyLevel}
                  </span>
                </div>
                
                {videoAnalysisResults.issues && videoAnalysisResults.issues.length > 0 && (
                  <div>
                    <span style={{ color: '#ff9500', fontWeight: '600' }}>Issues Found:</span>
                    <ul style={{ margin: '8px 0', paddingLeft: '20px', color: '#bbb' }}>
                      {videoAnalysisResults.issues.map((issue: string, idx: number) => (
                        <li key={idx} style={{ marginBottom: '4px' }}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {videoAnalysisResults.corrections && videoAnalysisResults.corrections.length > 0 && (
                  <div>
                    <span style={{ color: '#00ff88', fontWeight: '600' }}>Recommendations:</span>
                    <ul style={{ margin: '8px 0', paddingLeft: '20px', color: '#bbb' }}>
                      {videoAnalysisResults.corrections.map((correction: string, idx: number) => (
                        <li key={idx} style={{ marginBottom: '4px' }}>{correction}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {/* Biomechanics for video analysis */}
                {videoAnalysisResults.biomechanics && (
                  <div style={{
                    marginTop: '16px',
                    padding: '16px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '8px'
                  }}>
                    <h5 style={{ 
                      margin: '0 0 12px 0', 
                      color: theme.accent, 
                      fontSize: '14px',
                      fontWeight: '600' 
                    }}>
                      📊 Biomechanics Analysis
                    </h5>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                      {videoAnalysisResults.biomechanics.leftKneeAngle > 0 && (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#bbb' }}>Left Knee:</span>
                            <span style={{ color: '#fff', fontWeight: '600' }}>
                              {Math.round(videoAnalysisResults.biomechanics.leftKneeAngle)}°
                            </span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#bbb' }}>Right Knee:</span>
                            <span style={{ color: '#fff', fontWeight: '600' }}>
                              {Math.round(videoAnalysisResults.biomechanics.rightKneeAngle)}°
                            </span>
                          </div>
                        </>
                      )}
                      {videoAnalysisResults.biomechanics.symmetry > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#bbb' }}>Symmetry:</span>
                          <span style={{ 
                            color: videoAnalysisResults.biomechanics.symmetry > 85 ? '#00ff88' : '#ff9500',
                            fontWeight: '600'
                          }}>
                            {Math.round(videoAnalysisResults.biomechanics.symmetry)}%
                          </span>
                        </div>
                      )}
                      {videoAnalysisResults.biomechanics.stability > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#bbb' }}>Stability:</span>
                          <span style={{ 
                            color: videoAnalysisResults.biomechanics.stability > 80 ? '#00ff88' : '#ff9500',
                            fontWeight: '600'
                          }}>
                            {Math.round(videoAnalysisResults.biomechanics.stability)}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIFormCoachAdvanced;
