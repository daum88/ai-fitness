// Quick Win Implementation: Workout Timer Component

import React, { useState, useEffect } from 'react';

const WorkoutTimer = ({ restDuration = 60, onTimerComplete }) => {
  const [timeLeft, setTimeLeft] = useState(restDuration);
  const [isActive, setIsActive] = useState(false);
  const [workoutPhase, setWorkoutPhase] = useState('ready'); // ready, working, resting

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(time => time - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      onTimerComplete();
      // Play notification sound
      new Audio('/sounds/timer-complete.mp3').play();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, onTimerComplete]);

  const startRest = () => {
    setTimeLeft(restDuration);
    setIsActive(true);
    setWorkoutPhase('resting');
  };

  const startWork = () => {
    setWorkoutPhase('working');
    setIsActive(false);
  };

  return (
    <div className="workout-timer">
      <div className={`timer-display ${workoutPhase}`}>
        <h2>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</h2>
        <p>{workoutPhase === 'resting' ? 'Rest Time' : 'Get Ready'}</p>
      </div>
      
      <div className="timer-controls">
        <button onClick={startWork} className="start-set-btn">
          Start Set
        </button>
        <button onClick={startRest} className="start-rest-btn">
          Start Rest
        </button>
        <button onClick={() => setIsActive(!isActive)} className="pause-btn">
          {isActive ? 'Pause' : 'Resume'}
        </button>
      </div>

      {/* Progress ring visual */}
      <div className="progress-ring">
        <svg width="120" height="120">
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="transparent"
            stroke="#e0e0e0"
            strokeWidth="8"
          />
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="transparent"
            stroke="#4CAF50"
            strokeWidth="8"
            strokeDasharray={314}
            strokeDashoffset={314 - (314 * (restDuration - timeLeft)) / restDuration}
            transform="rotate(-90 60 60)"
          />
        </svg>
      </div>
    </div>
  );
};

export default WorkoutTimer;
