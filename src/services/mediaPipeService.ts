import { PoseLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';

// MediaPipe pose landmarks (33 total landmarks)
export interface MediaPipeLandmark {
  x: number;  // Normalized coordinate [0, 1]
  y: number;  // Normalized coordinate [0, 1]
  z: number;  // Depth coordinate (optional)
  visibility?: number; // Visibility score [0, 1]
}

export interface MediaPoseLandmarks {
  landmarks: MediaPipeLandmark[][];
  worldLandmarks?: MediaPipeLandmark[][];
}

// Exercise-specific form analysis results
export interface FormAnalysisResult {
  formScore: number;           // Overall form score 0-100
  issues: string[];            // Specific problems identified
  corrections: string[];       // Actionable improvement tips
  safetyLevel: 'safe' | 'warning' | 'danger';
  phase: 'preparation' | 'execution' | 'recovery';
  confidence: number;          // Analysis confidence 0-1
  detectedExercise?: string;   // Auto-detected exercise type (optional)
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
  repDetection?: {
    isRep: boolean;
    phase: 'up' | 'down' | 'hold';
    confidence: number;
  };
}

// MediaPipe landmark indices for key body parts
const POSE_LANDMARKS = {
  // Head
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  
  // Upper Body
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  
  // Lower Body
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32
};

class MediaPipeService {
  private poseLandmarker: PoseLandmarker | null = null;
  private isInitialized = false;
  private isInitializing = false;
  private lastTimestamp = 0; // Track last timestamp to ensure monotonic increase

  async initialize(): Promise<void> {
    if (this.isInitialized || this.isInitializing) return;
    
    this.isInitializing = true;
    
    try {
      console.log('🤖 Initializing MediaPipe PoseLandmarker...');
      
      // Initialize MediaPipe
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
      );
      
      this.poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputSegmentationMasks: false
      });
      
      this.isInitialized = true;
      this.lastTimestamp = performance.now(); // Use performance.now() for initial timestamp
      console.log('✅ MediaPipe PoseLandmarker initialized successfully');
      
    } catch (error) {
      console.error('❌ Failed to initialize MediaPipe:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  // Reset timestamp tracking for new video analysis sessions
  resetTimestampTracking(): void {
    // Use performance.now() to get a high base timestamp that's always increasing
    this.lastTimestamp = performance.now();
    console.log(`🔄 MediaPipe timestamp tracking reset to ${this.lastTimestamp}`);
  }

  // Create a MediaPipe instance specifically for image/video frame analysis
  private async createImageAnalyzer(): Promise<PoseLandmarker | null> {
    try {
      console.log('�️ Creating MediaPipe instance for image analysis...');
      
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
      );
      
      const imageLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU'
        },
        runningMode: 'IMAGE', // Use IMAGE mode to avoid timestamp issues
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputSegmentationMasks: false
      });
      
      console.log('✅ Image analyzer created successfully');
      return imageLandmarker;
    } catch (error) {
      console.error('❌ Failed to create image analyzer:', error);
      return null;
    }
  }

  async detectPose(video: HTMLVideoElement, timestamp: number): Promise<MediaPoseLandmarks | null> {
    if (!this.isInitialized || !this.poseLandmarker) {
      console.warn('⚠️ MediaPipe not initialized');
      return null;
    }

    try {
      const results = this.poseLandmarker.detectForVideo(video, timestamp);
      
      if (results && results.landmarks && results.landmarks.length > 0) {
        return {
          landmarks: results.landmarks,
          worldLandmarks: results.worldLandmarks
        };
      }
      
      return null;
    } catch (error) {
      console.error('❌ Pose detection failed:', error);
      return null;
    }
  }

  // Special method for analyzing uploaded video frames using image mode
  async detectPoseFromVideoFrame(video: HTMLVideoElement): Promise<MediaPoseLandmarks | null> {
    if (!this.isInitialized) {
      console.warn('⚠️ MediaPipe not initialized');
      return null;
    }

    // Create an image analyzer to avoid timestamp conflicts
    const imageAnalyzer = await this.createImageAnalyzer();
    if (!imageAnalyzer) {
      console.error('❌ Failed to create image analyzer');
      return null;
    }

    try {
      console.log(`🖼️ Analyzing video frame using IMAGE mode`);
      
      // Use detectForImage instead of detectForVideo (no timestamp needed)
      const results = imageAnalyzer.detect(video);
      
      // Clean up the analyzer immediately after use
      imageAnalyzer.close();
      
      if (results && results.landmarks && results.landmarks.length > 0) {
        return {
          landmarks: results.landmarks,
          worldLandmarks: results.worldLandmarks
        };
      }
      
      return null;
    } catch (error) {
      console.error('❌ Video frame pose detection failed:', error);
      // Make sure to clean up even on error
      imageAnalyzer.close();
      return null;
    }
  }

  // Calculate angle between three points
  private calculateAngle(p1: MediaPipeLandmark, p2: MediaPipeLandmark, p3: MediaPipeLandmark): number {
    const radians = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    if (angle > 180.0) {
      angle = 360 - angle;
    }
    return angle;
  }

  // Calculate distance between two points
  private calculateDistance(p1: MediaPipeLandmark, p2: MediaPipeLandmark): number {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  }

  // Automatically detect exercise type from pose landmarks
  detectExerciseType(landmarks: MediaPipeLandmark[]): string {
    if (!landmarks || landmarks.length < 33) {
      return 'unknown';
    }

    const biomechanics = this.calculateBiomechanics(landmarks);
    
    // Get key positions and angles for analysis
    const leftWrist = landmarks[POSE_LANDMARKS.LEFT_WRIST];
    const rightWrist = landmarks[POSE_LANDMARKS.RIGHT_WRIST];
    const leftShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const rightShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    const leftHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const rightHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
    const leftKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
    const rightKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
    const leftAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rightAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
    const nose = landmarks[POSE_LANDMARKS.NOSE];

    // Calculate body positioning metrics
    const shoulderMidpoint = {
      x: (leftShoulder.x + rightShoulder.x) / 2,
      y: (leftShoulder.y + rightShoulder.y) / 2,
      z: 0
    };
    
    const hipMidpoint = {
      x: (leftHip.x + rightHip.x) / 2,
      y: (leftHip.y + rightHip.y) / 2,
      z: 0
    };

    const kneeMidpoint = {
      x: (leftKnee.x + rightKnee.x) / 2,
      y: (leftKnee.y + rightKnee.y) / 2,
      z: 0
    };

    // Body angle relative to ground (vertical = 0°, horizontal = 90°)
    const bodyAngle = Math.abs(Math.atan2(
      hipMidpoint.x - shoulderMidpoint.x,
      hipMidpoint.y - shoulderMidpoint.y
    ) * 180 / Math.PI);

    // Wrist height relative to shoulders
    const wristHeight = (leftWrist.y + rightWrist.y) / 2;
    const shoulderHeight = shoulderMidpoint.y;
    const wristBelowShoulder = wristHeight > shoulderHeight;
    
    // Hip height relative to knees
    const hipHeight = hipMidpoint.y;
    const kneeHeight = kneeMidpoint.y;
    const hipBelowKnee = hipHeight > kneeHeight;

    // Average knee angle
    const avgKneeAngle = (biomechanics.leftKneeAngle + biomechanics.rightKneeAngle) / 2;
    
    // Average elbow angle
    const avgElbowAngle = (biomechanics.leftElbowAngle + biomechanics.rightElbowAngle) / 2;

    console.log('🔍 Exercise Detection Analysis:', {
      bodyAngle: bodyAngle.toFixed(1),
      avgKneeAngle: avgKneeAngle.toFixed(1),
      avgElbowAngle: avgElbowAngle.toFixed(1),
      wristBelowShoulder,
      hipBelowKnee,
      wristHeight: wristHeight.toFixed(3),
      shoulderHeight: shoulderHeight.toFixed(3),
      hipHeight: hipHeight.toFixed(3),
      kneeHeight: kneeHeight.toFixed(3)
    });

    // Exercise detection logic based on pose characteristics
    
    // Push-ups: Body horizontal, wrists below shoulders, extended arms
    if (bodyAngle > 70 && bodyAngle < 110 && wristBelowShoulder && avgElbowAngle > 120) {
      console.log('✅ Detected: Push-ups (horizontal body, arms extended)');
      return 'push-ups';
    }

    // Planks: Body horizontal, arms extended, stable position
    if (bodyAngle > 75 && bodyAngle < 105 && wristBelowShoulder && avgElbowAngle > 140) {
      console.log('✅ Detected: Planks (horizontal body, stable arms)');
      return 'planks';
    }

    // Squats: Upright body, knees bent significantly
    if (bodyAngle < 30 && avgKneeAngle < 120 && !hipBelowKnee) {
      console.log('✅ Detected: Squats (upright body, bent knees)');
      return 'squats';
    }

    // Lunges: One knee forward, asymmetric stance
    const leftKneeAngle = biomechanics.leftKneeAngle;
    const rightKneeAngle = biomechanics.rightKneeAngle;
    const kneeAngleDiff = Math.abs(leftKneeAngle - rightKneeAngle);
    
    if (bodyAngle < 40 && kneeAngleDiff > 30 && (leftKneeAngle < 110 || rightKneeAngle < 110)) {
      console.log('✅ Detected: Lunges (asymmetric knee angles)');
      return 'lunges';
    }

    // Bicep curls: Upright body, elbows bent, wrists moving relative to elbows
    if (bodyAngle < 25 && avgElbowAngle < 120 && avgElbowAngle > 60) {
      console.log('✅ Detected: Bicep curls (upright, bent elbows)');
      return 'bicep-curls';
    }

    // Standing exercises (default for upright poses)
    if (bodyAngle < 30 && avgKneeAngle > 150) {
      console.log('✅ Detected: Standing exercise (upright, straight legs)');
      return 'standing-exercise';
    }

    // Ground exercises (default for horizontal poses)
    if (bodyAngle > 60) {
      console.log('✅ Detected: Ground exercise (horizontal body)');
      return 'ground-exercise';
    }

    console.log('⚠️ Could not detect specific exercise type');
    return 'unknown';
  }

  // Analyze form for specific exercises
  analyzeExerciseForm(landmarks: MediaPipeLandmark[], exerciseType: string): FormAnalysisResult {
    if (!landmarks || landmarks.length < 33) {
      return this.getDefaultAnalysis();
    }

    const biomechanics = this.calculateBiomechanics(landmarks);
    
    switch (exerciseType.toLowerCase()) {
      case 'push-ups':
      case 'pushups':
        return this.analyzePushUps(landmarks, biomechanics);
      case 'squats':
        return this.analyzeSquats(landmarks, biomechanics);
      case 'lunges':
        return this.analyzeLunges(landmarks, biomechanics);
      case 'planks':
        return this.analyzePlanks(landmarks, biomechanics);
      case 'bicep-curls':
      case 'bicep curls':
        return this.analyzeBicepCurls(landmarks, biomechanics);
      default:
        return this.analyzeGenericExercise(landmarks, biomechanics, exerciseType);
    }
  }

  private calculateBiomechanics(landmarks: MediaPipeLandmark[]) {
    // Calculate key joint angles
    const leftKneeAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.LEFT_HIP],
      landmarks[POSE_LANDMARKS.LEFT_KNEE],
      landmarks[POSE_LANDMARKS.LEFT_ANKLE]
    );

    const rightKneeAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.RIGHT_HIP],
      landmarks[POSE_LANDMARKS.RIGHT_KNEE],
      landmarks[POSE_LANDMARKS.RIGHT_ANKLE]
    );

    const leftElbowAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
      landmarks[POSE_LANDMARKS.LEFT_ELBOW],
      landmarks[POSE_LANDMARKS.LEFT_WRIST]
    );

    const rightElbowAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER],
      landmarks[POSE_LANDMARKS.RIGHT_ELBOW],
      landmarks[POSE_LANDMARKS.RIGHT_WRIST]
    );

    const leftShoulderAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.LEFT_ELBOW],
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
      landmarks[POSE_LANDMARKS.LEFT_HIP]
    );

    const rightShoulderAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.RIGHT_ELBOW],
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER],
      landmarks[POSE_LANDMARKS.RIGHT_HIP]
    );

    const leftHipAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
      landmarks[POSE_LANDMARKS.LEFT_HIP],
      landmarks[POSE_LANDMARKS.LEFT_KNEE]
    );

    const rightHipAngle = this.calculateAngle(
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER],
      landmarks[POSE_LANDMARKS.RIGHT_HIP],
      landmarks[POSE_LANDMARKS.RIGHT_KNEE]
    );

    // Calculate spine alignment (simplified)
    const spineAlignment = this.calculateAngle(
      landmarks[POSE_LANDMARKS.NOSE],
      { x: (landmarks[POSE_LANDMARKS.LEFT_SHOULDER].x + landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].x) / 2,
        y: (landmarks[POSE_LANDMARKS.LEFT_SHOULDER].y + landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].y) / 2,
        z: 0 },
      { x: (landmarks[POSE_LANDMARKS.LEFT_HIP].x + landmarks[POSE_LANDMARKS.RIGHT_HIP].x) / 2,
        y: (landmarks[POSE_LANDMARKS.LEFT_HIP].y + landmarks[POSE_LANDMARKS.RIGHT_HIP].y) / 2,
        z: 0 }
    );

    // Calculate symmetry
    const symmetry = 100 - Math.abs(leftKneeAngle - rightKneeAngle) - Math.abs(leftElbowAngle - rightElbowAngle);

    // Calculate stability (based on hip and shoulder level)
    const shoulderLevel = Math.abs(landmarks[POSE_LANDMARKS.LEFT_SHOULDER].y - landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].y);
    const hipLevel = Math.abs(landmarks[POSE_LANDMARKS.LEFT_HIP].y - landmarks[POSE_LANDMARKS.RIGHT_HIP].y);
    const stability = Math.max(0, 100 - (shoulderLevel + hipLevel) * 1000);

    return {
      leftKneeAngle,
      rightKneeAngle,
      leftElbowAngle,
      rightElbowAngle,
      leftShoulderAngle,
      rightShoulderAngle,
      leftHipAngle,
      rightHipAngle,
      spineAlignment,
      symmetry: Math.max(0, Math.min(100, symmetry)),
      stability: Math.max(0, Math.min(100, stability))
    };
  }

  private analyzePushUps(landmarks: MediaPipeLandmark[], biomechanics: any): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 100;

    // Check elbow angle for push-up depth
    const avgElbowAngle = (biomechanics.leftElbowAngle + biomechanics.rightElbowAngle) / 2;
    
    if (avgElbowAngle > 130) {
      issues.push('Not going low enough');
      corrections.push('Lower your chest closer to the ground');
      formScore -= 15;
    }

    // Check body alignment
    if (biomechanics.spineAlignment < 160 || biomechanics.spineAlignment > 180) {
      issues.push('Body not in straight line');
      corrections.push('Keep your body in a straight line from head to heels');
      formScore -= 20;
    }

    // Check symmetry
    if (biomechanics.symmetry < 80) {
      issues.push('Uneven form between left and right side');
      corrections.push('Focus on moving both arms equally');
      formScore -= 10;
    }

    const safetyLevel = formScore >= 70 ? 'safe' : formScore >= 50 ? 'warning' : 'danger';
    const phase = avgElbowAngle < 100 ? 'execution' : 'preparation';

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel,
      phase,
      confidence: 0.9,
      biomechanics,
      repDetection: {
        isRep: avgElbowAngle < 100,
        phase: avgElbowAngle < 100 ? 'down' : 'up',
        confidence: 0.85
      }
    };
  }

  private analyzeSquats(landmarks: MediaPipeLandmark[], biomechanics: any): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 100;

    // Check squat depth
    const avgKneeAngle = (biomechanics.leftKneeAngle + biomechanics.rightKneeAngle) / 2;
    
    if (avgKneeAngle > 120) {
      issues.push('Not squatting deep enough');
      corrections.push('Lower until thighs are parallel to ground');
      formScore -= 20;
    }

    // Check knee alignment
    const kneeSymmetry = Math.abs(biomechanics.leftKneeAngle - biomechanics.rightKneeAngle);
    if (kneeSymmetry > 15) {
      issues.push('Uneven knee bend');
      corrections.push('Keep both knees bending equally');
      formScore -= 15;
    }

    // Check spine alignment
    if (biomechanics.spineAlignment < 70 || biomechanics.spineAlignment > 110) {
      issues.push('Poor posture');
      corrections.push('Keep chest up and back straight');
      formScore -= 25;
    }

    const safetyLevel = formScore >= 70 ? 'safe' : formScore >= 50 ? 'warning' : 'danger';
    const phase = avgKneeAngle < 110 ? 'execution' : 'preparation';

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel,
      phase,
      confidence: 0.9,
      biomechanics,
      repDetection: {
        isRep: avgKneeAngle < 110,
        phase: avgKneeAngle < 100 ? 'down' : 'up',
        confidence: 0.85
      }
    };
  }

  private analyzeLunges(landmarks: MediaPipeLandmark[], biomechanics: any): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 100;

    // Determine front leg (assume left leg is forward for now)
    const frontKneeAngle = biomechanics.leftKneeAngle;
    const backKneeAngle = biomechanics.rightKneeAngle;

    // Check front knee angle
    if (frontKneeAngle < 80 || frontKneeAngle > 110) {
      issues.push('Front knee not at 90 degrees');
      corrections.push('Aim for 90-degree angle in front knee');
      formScore -= 20;
    }

    // Check torso alignment
    if (biomechanics.spineAlignment < 160) {
      issues.push('Leaning forward too much');
      corrections.push('Keep torso upright');
      formScore -= 15;
    }

    const safetyLevel = formScore >= 70 ? 'safe' : formScore >= 50 ? 'warning' : 'danger';
    const phase = frontKneeAngle < 100 ? 'execution' : 'preparation';

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel,
      phase,
      confidence: 0.85,
      biomechanics,
      repDetection: {
        isRep: frontKneeAngle < 100,
        phase: frontKneeAngle < 95 ? 'down' : 'up',
        confidence: 0.8
      }
    };
  }

  private analyzePlanks(landmarks: MediaPipeLandmark[], biomechanics: any): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 100;

    // Check body alignment for plank
    if (biomechanics.spineAlignment < 165 || biomechanics.spineAlignment > 185) {
      issues.push('Body not in straight line');
      corrections.push('Maintain straight line from head to heels');
      formScore -= 25;
    }

    // Check if hips are sagging or too high
    const hipHeight = (landmarks[POSE_LANDMARKS.LEFT_HIP].y + landmarks[POSE_LANDMARKS.RIGHT_HIP].y) / 2;
    const shoulderHeight = (landmarks[POSE_LANDMARKS.LEFT_SHOULDER].y + landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].y) / 2;
    
    if (Math.abs(hipHeight - shoulderHeight) > 0.1) {
      issues.push('Hip position incorrect');
      corrections.push('Keep hips level with shoulders');
      formScore -= 20;
    }

    const safetyLevel = formScore >= 70 ? 'safe' : formScore >= 50 ? 'warning' : 'danger';

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel,
      phase: 'execution',
      confidence: 0.9,
      biomechanics,
      repDetection: {
        isRep: false,
        phase: 'hold',
        confidence: 0.9
      }
    };
  }

  private analyzeBicepCurls(landmarks: MediaPipeLandmark[], biomechanics: any): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 100;

    const avgElbowAngle = (biomechanics.leftElbowAngle + biomechanics.rightElbowAngle) / 2;

    // Check range of motion
    if (avgElbowAngle > 150) {
      issues.push('Not enough range of motion');
      corrections.push('Curl weights higher');
      formScore -= 15;
    }

    // Check elbow stability
    const elbowSymmetry = Math.abs(biomechanics.leftElbowAngle - biomechanics.rightElbowAngle);
    if (elbowSymmetry > 20) {
      issues.push('Uneven arm movement');
      corrections.push('Keep both arms moving together');
      formScore -= 10;
    }

    const safetyLevel = formScore >= 70 ? 'safe' : formScore >= 50 ? 'warning' : 'danger';
    const phase = avgElbowAngle < 90 ? 'execution' : 'preparation';

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel,
      phase,
      confidence: 0.85,
      biomechanics,
      repDetection: {
        isRep: avgElbowAngle < 90,
        phase: avgElbowAngle < 80 ? 'up' : 'down',
        confidence: 0.8
      }
    };
  }

  private analyzeGenericExercise(landmarks: MediaPipeLandmark[], biomechanics: any, exerciseType: string): FormAnalysisResult {
    const issues: string[] = [];
    const corrections: string[] = [];
    let formScore = 85; // Start with good score for unknown exercises

    // Generic form checks
    if (biomechanics.symmetry < 75) {
      issues.push('Movement appears uneven');
      corrections.push('Focus on balanced, controlled movements');
      formScore -= 10;
    }

    if (biomechanics.stability < 70) {
      issues.push('Movement appears unstable');
      corrections.push('Engage your core for better stability');
      formScore -= 15;
    }

    return {
      formScore: Math.max(0, formScore),
      issues,
      corrections,
      safetyLevel: 'safe',
      phase: 'execution',
      confidence: 0.7, // Lower confidence for unknown exercises
      biomechanics
    };
  }

  private getDefaultAnalysis(): FormAnalysisResult {
    return {
      formScore: 0,
      issues: ['Unable to detect pose'],
      corrections: ['Ensure you are visible in the camera'],
      safetyLevel: 'warning',
      phase: 'preparation',
      confidence: 0,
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
      }
    };
  }

  // Cleanup
  dispose(): void {
    if (this.poseLandmarker) {
      this.poseLandmarker.close();
      this.poseLandmarker = null;
    }
    this.isInitialized = false;
    this.lastTimestamp = performance.now(); // Reset to current time instead of 0
    console.log('🗑️ MediaPipe PoseLandmarker disposed');
  }
}

// Export singleton instance
export const mediaPipeService = new MediaPipeService();
export default mediaPipeService;
