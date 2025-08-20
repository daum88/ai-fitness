import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Square, Play, Pause, RotateCcw, Eye, AlertTriangle, CheckCircle, Target } from 'lucide-react';
import { theme } from '../../config/theme';
import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@tensorflow-models/pose-detection';
import { apiService } from '../../services/api';

interface PoseKeypoint {
  x: number;
  y: number;
  score?: number;
  name?: string;
}

interface Pose {
  keypoints: PoseKeypoint[];
  score?: number;
}

interface RepCount {
  count: number;
  phase: 'up' | 'down' | 'hold';
  lastAngle: number;
  isValid: boolean;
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
    spineAlignment: number;
    hipAngle: number;
    shoulderAlignment: number;
    symmetry: number;
  };
}

interface ExerciseConfig {
  name: string;
  type: 'upper_body' | 'lower_body' | 'full_body' | 'core';
  keyJoints: string[];
  repDetection: {
    primaryAngle: string;
    thresholds: {
      up: number;
      down: number;
    };
    direction: 'flexion' | 'extension';
  };
  formCriteria: {
    angles: Array<{
      joint: string;
      range: [number, number];
      importance: 'critical' | 'important' | 'minor';
    }>;
    alignment: Array<{
      points: string[];
      type: 'straight' | 'parallel' | 'perpendicular';
      tolerance: number;
    }>;
  };
}

const EXERCISE_CONFIGS: Record<string, ExerciseConfig> = {
  'push-ups': {
    name: 'Push-ups',
    type: 'upper_body',
    keyJoints: ['left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    repDetection: {
      primaryAngle: 'elbow',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    },
    formCriteria: {
      angles: [
        { joint: 'elbow', range: [80, 170], importance: 'critical' },
        { joint: 'hip', range: [160, 180], importance: 'important' },
        { joint: 'knee', range: [170, 180], importance: 'important' }
      ],
      alignment: [
        { points: ['shoulder', 'hip', 'ankle'], type: 'straight', tolerance: 15 },
        { points: ['left_shoulder', 'right_shoulder'], type: 'parallel', tolerance: 10 }
      ]
    }
  },
  'squats': {
    name: 'Squats',
    type: 'lower_body',
    keyJoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    repDetection: {
      primaryAngle: 'knee',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    },
    formCriteria: {
      angles: [
        { joint: 'knee', range: [80, 175], importance: 'critical' },
        { joint: 'hip', range: [60, 180], importance: 'critical' },
        { joint: 'ankle', range: [70, 110], importance: 'important' }
      ],
      alignment: [
        { points: ['knee', 'ankle'], type: 'perpendicular', tolerance: 20 },
        { points: ['left_knee', 'right_knee'], type: 'parallel', tolerance: 15 }
      ]
    }
  },
  'lunges': {
    name: 'Lunges',
    type: 'lower_body',
    keyJoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    repDetection: {
      primaryAngle: 'front_knee',
      thresholds: { up: 160, down: 90 },
      direction: 'flexion'
    },
    formCriteria: {
      angles: [
        { joint: 'front_knee', range: [80, 175], importance: 'critical' },
        { joint: 'back_knee', range: [80, 175], importance: 'important' },
        { joint: 'hip', range: [160, 180], importance: 'important' }
      ],
      alignment: [
        { points: ['front_knee', 'front_ankle'], type: 'perpendicular', tolerance: 15 },
        { points: ['hip', 'back_knee'], type: 'straight', tolerance: 20 }
      ]
    }
  },
  'bicep-curls': {
    name: 'Bicep Curls',
    type: 'upper_body',
    keyJoints: ['left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    repDetection: {
      primaryAngle: 'elbow',
      thresholds: { up: 45, down: 160 },
      direction: 'flexion'
    },
    formCriteria: {
      angles: [
        { joint: 'elbow', range: [30, 170], importance: 'critical' },
        { joint: 'shoulder', range: [170, 180], importance: 'important' }
      ],
      alignment: [
        { points: ['shoulder', 'elbow'], type: 'perpendicular', tolerance: 15 },
        { points: ['left_shoulder', 'right_shoulder'], type: 'parallel', tolerance: 10 }
      ]
    }
  },
  'shoulder-press': {
    name: 'Shoulder Press',
    type: 'upper_body',
    keyJoints: ['left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    repDetection: {
      primaryAngle: 'shoulder',
      thresholds: { up: 160, down: 90 },
      direction: 'extension'
    },
    formCriteria: {
      angles: [
        { joint: 'shoulder', range: [80, 180], importance: 'critical' },
        { joint: 'elbow', range: [80, 180], importance: 'important' }
      ],
      alignment: [
        { points: ['shoulder', 'elbow', 'wrist'], type: 'straight', tolerance: 15 },
        { points: ['left_shoulder', 'right_shoulder'], type: 'parallel', tolerance: 10 }
      ]
    }
  },
  'planks': {
    name: 'Planks',
    type: 'core',
    keyJoints: ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip', 'left_ankle', 'right_ankle'],
    repDetection: {
      primaryAngle: 'hold_time',
      thresholds: { up: 0, down: 0 },
      direction: 'extension'
    },
    formCriteria: {
      angles: [
        { joint: 'hip', range: [170, 180], importance: 'critical' },
        { joint: 'knee', range: [170, 180], importance: 'critical' },
        { joint: 'shoulder', range: [80, 100], importance: 'important' }
      ],
      alignment: [
        { points: ['shoulder', 'hip', 'ankle'], type: 'straight', tolerance: 10 },
        { points: ['left_shoulder', 'right_shoulder'], type: 'parallel', tolerance: 10 }
      ]
    }
  }
};

const AIFormCoach: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string>('push-ups');
  const [detector, setDetector] = useState<poseDetection.PoseDetector | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [repCount, setRepCount] = useState<RepCount>({
    count: 0,
    phase: 'up',
    lastAngle: 0,
    isValid: true
  });
  const [currentFeedback, setCurrentFeedback] = useState<FormFeedback | null>(null);
  const [sessionStats, setSessionStats] = useState({
    totalReps: 0,
    goodReps: 0,
    averageScore: 0,
    duration: 0
  });
  const [startTime, setStartTime] = useState<number | null>(null);

  // Initialize TensorFlow and pose detection
  useEffect(() => {
    const initializePoseDetection = async () => {
      setIsLoading(true);
      try {
        console.log('🤖 Initializing TensorFlow and pose detection...');
        
        // Initialize TensorFlow
        await tf.ready();
        console.log('✅ TensorFlow initialized');
        
        // Create pose detector
        const detectorConfig = {
          runtime: 'tfjs' as const,
          enableSmoothing: true,
          modelType: 'lite' as const
        };
        
        const poseDetector = await poseDetection.createDetector(
          poseDetection.SupportedModels.MoveNet,
          detectorConfig
        );
        
        setDetector(poseDetector);
        console.log('✅ Pose detector initialized');
      } catch (error) {
        console.error('❌ Error initializing pose detection:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializePoseDetection();
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      console.log('📹 Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
      
      setIsRecording(true);
      setStartTime(Date.now());
      console.log('✅ Camera started');
    } catch (error) {
      console.error('❌ Error starting camera:', error);
    }
  }, []);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsRecording(false);
    setStartTime(null);
    console.log('📹 Camera stopped');
  }, []);

  // Calculate angle between three points
  const calculateAngle = (point1: any, point2: any, point3: any): number => {
    const radians = Math.atan2(point3.y - point2.y, point3.x - point2.x) - 
                   Math.atan2(point1.y - point2.y, point1.x - point2.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    if (angle > 180.0) {
      angle = 360 - angle;
    }
    return angle;
  };

  // Get joint angles from pose
  const getJointAngles = (pose: Pose) => {
    const keypoints = pose.keypoints;
    
    // Mapping function that handles different keypoint naming conventions
    const getPoint = (name: string) => {
      const variants = [
        name,
        name.toLowerCase(),
        name.replace('_', ' '),
        name.replace(' ', '_')
      ];
      
      for (const variant of variants) {
        const point = keypoints.find(kp => 
          kp.name === variant && (kp.score || 0) > 0.3
        );
        if (point) return point;
      }
      
      // Fallback: search by index if names don't match
      const indexMap: Record<string, number> = {
        'left_shoulder': 5,
        'right_shoulder': 6,
        'left_elbow': 7,
        'right_elbow': 8,
        'left_wrist': 9,
        'right_wrist': 10,
        'left_hip': 11,
        'right_hip': 12,
        'left_knee': 13,
        'right_knee': 14,
        'left_ankle': 15,
        'right_ankle': 16
      };
      
      const index = indexMap[name];
      if (index !== undefined && keypoints[index] && (keypoints[index].score || 0) > 0.3) {
        return keypoints[index];
      }
      
      return null;
    };
    
    const angles = {
      leftElbow: 0,
      rightElbow: 0,
      leftKnee: 0,
      rightKnee: 0,
      leftShoulder: 0,
      rightShoulder: 0,
      leftHip: 0,
      rightHip: 0
    };

    // Calculate elbow angles
    const leftShoulder = getPoint('left_shoulder');
    const leftElbow = getPoint('left_elbow');
    const leftWrist = getPoint('left_wrist');
    if (leftShoulder && leftElbow && leftWrist) {
      angles.leftElbow = calculateAngle(leftShoulder, leftElbow, leftWrist);
    }

    const rightShoulder = getPoint('right_shoulder');
    const rightElbow = getPoint('right_elbow');
    const rightWrist = getPoint('right_wrist');
    if (rightShoulder && rightElbow && rightWrist) {
      angles.rightElbow = calculateAngle(rightShoulder, rightElbow, rightWrist);
    }

    // Calculate knee angles
    const leftHip = getPoint('left_hip');
    const leftKnee = getPoint('left_knee');
    const leftAnkle = getPoint('left_ankle');
    if (leftHip && leftKnee && leftAnkle) {
      angles.leftKnee = calculateAngle(leftHip, leftKnee, leftAnkle);
    }

    const rightHip = getPoint('right_hip');
    const rightKnee = getPoint('right_knee');
    const rightAnkle = getPoint('right_ankle');
    if (rightHip && rightKnee && rightAnkle) {
      angles.rightKnee = calculateAngle(rightHip, rightKnee, rightAnkle);
    }

    // Calculate shoulder angles
    if (leftShoulder && leftElbow && leftHip) {
      angles.leftShoulder = calculateAngle(leftElbow, leftShoulder, leftHip);
    }
    if (rightShoulder && rightElbow && rightHip) {
      angles.rightShoulder = calculateAngle(rightElbow, rightShoulder, rightHip);
    }

    // Calculate hip angles
    if (leftHip && leftKnee && leftShoulder) {
      angles.leftHip = calculateAngle(leftKnee, leftHip, leftShoulder);
    }
    if (rightHip && rightKnee && rightShoulder) {
      angles.rightHip = calculateAngle(rightKnee, rightHip, rightShoulder);
    }

    return angles;
  };

  // Analyze form based on exercise type
  const analyzeForm = (pose: Pose, exerciseConfig: ExerciseConfig): FormFeedback => {
    const angles = getJointAngles(pose);
    const issues: string[] = [];
    const suggestions: string[] = [];
    let score = 100;

    // Check angle criteria
    exerciseConfig.formCriteria.angles.forEach(criteria => {
      let currentAngle = 0;
      
      switch (criteria.joint) {
        case 'elbow':
          currentAngle = Math.min(angles.leftElbow, angles.rightElbow);
          break;
        case 'knee':
          currentAngle = Math.min(angles.leftKnee, angles.rightKnee);
          break;
        case 'hip':
          currentAngle = (angles.leftHip + angles.rightHip) / 2;
          break;
        case 'shoulder':
          currentAngle = (angles.leftShoulder + angles.rightShoulder) / 2;
          break;
      }

      if (currentAngle < criteria.range[0] || currentAngle > criteria.range[1]) {
        const penalty = criteria.importance === 'critical' ? 20 : criteria.importance === 'important' ? 10 : 5;
        score -= penalty;
        
        if (criteria.joint === 'elbow' && currentAngle < criteria.range[0]) {
          issues.push('Elbow angle too shallow - go deeper');
          suggestions.push('Lower your body more to achieve full range of motion');
        } else if (criteria.joint === 'knee' && currentAngle < criteria.range[0]) {
          issues.push('Not squatting deep enough');
          suggestions.push('Lower your hips until thighs are parallel to ground');
        } else if (criteria.joint === 'hip') {
          issues.push('Hip alignment needs adjustment');
          suggestions.push('Keep your core engaged and maintain neutral spine');
        }
      }
    });

    // Calculate symmetry
    const leftRightDiff = Math.abs(angles.leftElbow - angles.rightElbow) + 
                         Math.abs(angles.leftKnee - angles.rightKnee);
    const symmetry = Math.max(0, 100 - leftRightDiff * 2);
    
    if (symmetry < 80) {
      score -= 10;
      issues.push('Asymmetric movement detected');
      suggestions.push('Focus on moving both sides equally');
    }

    // Determine overall rating
    let overall: FormFeedback['overall'];
    if (score >= 90) overall = 'excellent';
    else if (score >= 75) overall = 'good';
    else if (score >= 60) overall = 'needs_improvement';
    else overall = 'poor';

    return {
      overall,
      score: Math.max(0, score),
      issues,
      suggestions,
      biomechanics: {
        leftKneeAngle: angles.leftKnee,
        rightKneeAngle: angles.rightKnee,
        leftElbowAngle: angles.leftElbow,
        rightElbowAngle: angles.rightElbow,
        spineAlignment: (angles.leftHip + angles.rightHip) / 2,
        hipAngle: (angles.leftHip + angles.rightHip) / 2,
        shoulderAlignment: (angles.leftShoulder + angles.rightShoulder) / 2,
        symmetry
      }
    };
  };

  // Count reps based on exercise type
  const countReps = (pose: Pose, exerciseConfig: ExerciseConfig, currentRepCount: RepCount): RepCount => {
    const angles = getJointAngles(pose);
    let primaryAngle = 0;

    // Get primary angle for rep counting
    switch (exerciseConfig.repDetection.primaryAngle) {
      case 'elbow':
        primaryAngle = Math.min(angles.leftElbow, angles.rightElbow);
        break;
      case 'knee':
        primaryAngle = Math.min(angles.leftKnee, angles.rightKnee);
        break;
      case 'shoulder':
        primaryAngle = (angles.leftShoulder + angles.rightShoulder) / 2;
        break;
    }

    const { thresholds } = exerciseConfig.repDetection;
    let newRepCount = { ...currentRepCount };

    // State machine for rep counting
    if (currentRepCount.phase === 'up' && primaryAngle <= thresholds.down) {
      newRepCount.phase = 'down';
    } else if (currentRepCount.phase === 'down' && primaryAngle >= thresholds.up) {
      newRepCount.phase = 'up';
      newRepCount.count += 1;
      
      // Update session stats
      setSessionStats(prev => ({
        ...prev,
        totalReps: prev.totalReps + 1,
        goodReps: currentFeedback?.score && currentFeedback.score >= 75 ? prev.goodReps + 1 : prev.goodReps
      }));
    }

    newRepCount.lastAngle = primaryAngle;
    return newRepCount;
  };

  // Main pose detection loop
  const detectPoses = useCallback(async () => {
    if (!videoRef.current || !detector || !isRecording) return;

    try {
      const poses = await detector.estimatePoses(videoRef.current);
      
      if (poses.length > 0) {
        const pose = poses[0];
        const exerciseConfig = EXERCISE_CONFIGS[selectedExercise];
        
        // Analyze form
        const feedback = analyzeForm(pose, exerciseConfig);
        setCurrentFeedback(feedback);
        
        // Count reps (except for planks)
        if (selectedExercise !== 'planks') {
          setRepCount(prev => countReps(pose, exerciseConfig, prev));
        }
        
        // Draw pose on canvas
        drawPose(pose);
      }
    } catch (error) {
      console.error('❌ Error in pose detection:', error);
    }
  }, [detector, isRecording, selectedExercise, currentFeedback]);

  // Draw pose visualization
  const drawPose = (pose: Pose) => {
    if (!canvasRef.current || !videoRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw keypoints
    pose.keypoints.forEach(keypoint => {
      if ((keypoint.score || 0) > 0.3) {
        ctx.beginPath();
        ctx.arc(keypoint.x, keypoint.y, 5, 0, 2 * Math.PI);
        ctx.fillStyle = currentFeedback?.overall === 'excellent' ? '#00ff88' : 
                       currentFeedback?.overall === 'good' ? '#FFD700' : 
                       currentFeedback?.overall === 'needs_improvement' ? '#ff9500' : '#ff4444';
        ctx.fill();
      }
    });
    
    // Draw connections between keypoints
    const connections = [
      [5, 6], // left_shoulder to right_shoulder
      [5, 7], // left_shoulder to left_elbow
      [7, 9], // left_elbow to left_wrist
      [6, 8], // right_shoulder to right_elbow
      [8, 10], // right_elbow to right_wrist
      [11, 12], // left_hip to right_hip
      [11, 13], // left_hip to left_knee
      [13, 15], // left_knee to left_ankle
      [12, 14], // right_hip to right_knee
      [14, 16], // right_knee to right_ankle
      [5, 11], // left_shoulder to left_hip
      [6, 12] // right_shoulder to right_hip
    ];
    
    connections.forEach(([indexA, indexB]) => {
      const keypointA = pose.keypoints[indexA];
      const keypointB = pose.keypoints[indexB];
      
      if (keypointA && keypointB && 
          (keypointA.score || 0) > 0.3 && (keypointB.score || 0) > 0.3) {
        ctx.beginPath();
        ctx.moveTo(keypointA.x, keypointA.y);
        ctx.lineTo(keypointB.x, keypointB.y);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.stroke();
      }
    });
  };

  // Animation loop
  useEffect(() => {
    let animationId: number;
    
    if (isRecording && detector) {
      const animate = () => {
        detectPoses();
        animationId = requestAnimationFrame(animate);
      };
      animate();
    }
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [detectPoses, isRecording, detector]);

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
    setRepCount({ count: 0, phase: 'up', lastAngle: 0, isValid: true });
    setSessionStats({ totalReps: 0, goodReps: 0, averageScore: 0, duration: 0 });
    setCurrentFeedback(null);
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)',
      minHeight: '100vh',
      color: '#ffffff',
      padding: '20px'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 215, 0, 0.2)',
          borderRadius: '24px',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 16px 64px rgba(0, 0, 0, 0.5)'
        }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '800',
            background: 'linear-gradient(135deg, #FFD700 0%, #ffffff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 16px 0'
          }}>
            🤖 AI Form Coach
          </h1>
          <p style={{ color: '#bbb', margin: 0 }}>
            Real-time form analysis and rep counting with AI-powered feedback
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px' }}>
          {/* Main Video Area */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            borderRadius: '20px',
            padding: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Exercise Selection */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                marginBottom: '12px',
                fontSize: '16px',
                fontWeight: '600',
                color: theme.accent
              }}>
                Select Exercise
              </label>
              <select
                value={selectedExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                  borderRadius: '12px',
                  color: '#ffffff',
                  fontSize: '14px'
                }}
              >
                {Object.entries(EXERCISE_CONFIGS).map(([key, config]) => (
                  <option key={key} value={key} style={{ background: '#1a1a1a' }}>
                    {config.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Video Container */}
            <div style={{
              position: 'relative',
              borderRadius: '16px',
              overflow: 'hidden',
              marginBottom: '24px',
              background: '#000',
              aspectRatio: '4/3'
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
                  height: '100%'
                }}
              />
              
              {/* Overlay with rep count */}
              <div style={{
                position: 'absolute',
                top: '16px',
                left: '16px',
                background: 'rgba(0, 0, 0, 0.8)',
                backdropFilter: 'blur(10px)',
                borderRadius: '12px',
                padding: '12px 16px',
                border: '1px solid rgba(255, 215, 0, 0.3)'
              }}>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '800',
                  color: theme.accent,
                  marginBottom: '4px'
                }}>
                  {selectedExercise === 'planks' ? 
                    `${Math.floor(sessionStats.duration)}s` : 
                    `${repCount.count} reps`
                  }
                </div>
                <div style={{
                  fontSize: '12px',
                  color: '#bbb',
                  textTransform: 'uppercase'
                }}>
                  {repCount.phase}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center'
            }}>
              {!isRecording ? (
                <button
                  onClick={startCamera}
                  disabled={isLoading}
                  style={{
                    background: 'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)',
                    color: '#000',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '25px',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    opacity: isLoading ? 0.6 : 1
                  }}
                >
                  <Camera size={20} />
                  {isLoading ? 'Loading AI...' : 'Start Analysis'}
                </button>
              ) : (
                <>
                  <button
                    onClick={stopCamera}
                    style={{
                      background: 'linear-gradient(135deg, #ff4444 0%, #cc0000 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '25px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Square size={20} />
                    Stop
                  </button>
                  <button
                    onClick={resetSession}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      padding: '12px 24px',
                      borderRadius: '25px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <RotateCcw size={20} />
                    Reset
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Side Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Real-time Feedback */}
            {currentFeedback && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${
                  currentFeedback.overall === 'excellent' ? '#00ff88' :
                  currentFeedback.overall === 'good' ? '#FFD700' :
                  currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                }`,
                borderRadius: '16px',
                padding: '20px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px'
                }}>
                  {currentFeedback.overall === 'excellent' ? (
                    <CheckCircle size={20} color="#00ff88" />
                  ) : currentFeedback.overall === 'good' ? (
                    <Target size={20} color="#FFD700" />
                  ) : (
                    <AlertTriangle size={20} color="#ff9500" />
                  )}
                  <h3 style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: '700',
                    color: currentFeedback.overall === 'excellent' ? '#00ff88' :
                           currentFeedback.overall === 'good' ? '#FFD700' :
                           currentFeedback.overall === 'needs_improvement' ? '#ff9500' : '#ff4444'
                  }}>
                    Form Score: {Math.round(currentFeedback.score)}%
                  </h3>
                </div>

                {currentFeedback.issues.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ color: '#ff9500', fontSize: '14px', margin: '0 0 8px 0' }}>
                      Issues Detected:
                    </h4>
                    {currentFeedback.issues.map((issue, index) => (
                      <div key={index} style={{
                        fontSize: '12px',
                        color: '#ffaa88',
                        marginBottom: '4px',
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
                      Suggestions:
                    </h4>
                    {currentFeedback.suggestions.map((suggestion, index) => (
                      <div key={index} style={{
                        fontSize: '12px',
                        color: '#88ffaa',
                        marginBottom: '4px',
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

            {/* Session Stats */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 215, 0, 0.2)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
            }}>
              <h3 style={{
                color: theme.accent,
                fontSize: '16px',
                fontWeight: '700',
                marginBottom: '16px',
                margin: 0
              }}>
                📊 Session Stats
              </h3>
              
              <div style={{ display: 'grid', gap: '12px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Total Reps:</span>
                  <span style={{ color: '#fff', fontWeight: '600' }}>{sessionStats.totalReps}</span>
                </div>
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Good Reps:</span>
                  <span style={{ color: '#00ff88', fontWeight: '600' }}>{sessionStats.goodReps}</span>
                </div>
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Accuracy:</span>
                  <span style={{ color: theme.accent, fontWeight: '600' }}>
                    {sessionStats.totalReps > 0 ? 
                      Math.round((sessionStats.goodReps / sessionStats.totalReps) * 100) : 0}%
                  </span>
                </div>
                
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ color: '#bbb', fontSize: '14px' }}>Duration:</span>
                  <span style={{ color: '#fff', fontWeight: '600' }}>
                    {Math.floor(sessionStats.duration / 60)}:{String(Math.floor(sessionStats.duration % 60)).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>

            {/* Biomechanics Data */}
            {currentFeedback && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 215, 0, 0.2)',
                borderRadius: '16px',
                padding: '20px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
              }}>
                <h3 style={{
                  color: theme.accent,
                  fontSize: '16px',
                  fontWeight: '700',
                  marginBottom: '16px',
                  margin: 0
                }}>
                  ⚙️ Biomechanics
                </h3>
                
                <div style={{ display: 'grid', gap: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Left Knee:</span>
                    <span style={{ color: '#fff' }}>{Math.round(currentFeedback.biomechanics.leftKneeAngle)}°</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Right Knee:</span>
                    <span style={{ color: '#fff' }}>{Math.round(currentFeedback.biomechanics.rightKneeAngle)}°</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Left Elbow:</span>
                    <span style={{ color: '#fff' }}>{Math.round(currentFeedback.biomechanics.leftElbowAngle)}°</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Right Elbow:</span>
                    <span style={{ color: '#fff' }}>{Math.round(currentFeedback.biomechanics.rightElbowAngle)}°</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#bbb' }}>Symmetry:</span>
                    <span style={{ 
                      color: currentFeedback.biomechanics.symmetry > 80 ? '#00ff88' : '#ff9500' 
                    }}>
                      {Math.round(currentFeedback.biomechanics.symmetry)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIFormCoach;
