import sqlite3 from 'sqlite3';

const db = new sqlite3.Database('./fitlog.db');

const exercises = [
  {
    name: 'Push-ups',
    muscle_group: 'chest',
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/IODxDxX7oi4',
    description: 'A fundamental upper body exercise that targets chest, shoulders, and triceps',
    form_tips: 'Keep your body in a straight line, lower until chest nearly touches floor, push up explosively'
  },
  {
    name: 'Squats',
    muscle_group: 'legs',
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/YaXPRqUwItQ',
    description: 'King of all exercises, targets quads, glutes, and core',
    form_tips: 'Feet shoulder-width apart, sit back like sitting in a chair, knees track over toes'
  },
  {
    name: 'Pull-ups',
    muscle_group: 'back',
    equipment: 'pull-up bar',
    difficulty: 'intermediate',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/eGo4IYlbE5g',
    description: 'Ultimate upper body pulling exercise for back and biceps',
    form_tips: 'Hang with arms fully extended, pull up until chin clears bar, control the descent'
  },
  {
    name: 'Deadlifts',
    muscle_group: 'back',
    equipment: 'barbell',
    difficulty: 'intermediate',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/ytGaGIn3SjE',
    description: 'Powerful posterior chain exercise working hamstrings, glutes, and back',
    form_tips: 'Keep bar close to body, chest up, drive through heels, hips forward at top'
  },
  {
    name: 'Bench Press',
    muscle_group: 'chest',
    equipment: 'barbell',
    difficulty: 'intermediate',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/rT7DgCr-3pg',
    description: 'Classic chest building exercise',
    form_tips: 'Retract shoulder blades, lower bar to chest, press up explosively'
  },
  {
    name: 'Overhead Press',
    muscle_group: 'shoulders',
    equipment: 'barbell',
    difficulty: 'intermediate',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/2yjwXTZQDDI',
    description: 'Builds strong shoulders and core stability',
    form_tips: 'Core tight, press straight up, bar path over shoulders'
  },
  {
    name: 'Lunges',
    muscle_group: 'legs',
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/QOVaHwm-Q6U',
    description: 'Unilateral leg exercise for strength and balance',
    form_tips: 'Step forward, lower back knee toward ground, push off front heel'
  },
  {
    name: 'Plank',
    muscle_group: 'core',
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'isometric',
    video_url: 'https://www.youtube.com/embed/ASdvN_XEl_c',
    description: 'Core strengthening isometric hold',
    form_tips: 'Straight line from head to heels, engage core, breathe normally'
  },
  {
    name: 'Dumbbell Rows',
    muscle_group: 'back',
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'compound',
    video_url: 'https://www.youtube.com/embed/roCP6wCXPqo',
    description: 'Builds back strength and improves posture',
    form_tips: 'Hinge at hips, pull elbow back, squeeze shoulder blade'
  },
  {
    name: 'Burpees',
    muscle_group: 'full_body',
    equipment: 'bodyweight',
    difficulty: 'advanced',
    type: 'cardio',
    video_url: 'https://www.youtube.com/embed/TU8QYVW0gDU',
    description: 'Full body explosive movement for conditioning',
    form_tips: 'Smooth transition between movements, maintain good push-up form'
  }
];

console.log('Seeding exercise library...');

exercises.forEach((exercise, index) => {
  db.run(`
    INSERT OR IGNORE INTO exercise_library (name, muscle_group, equipment, difficulty, type, video_url, description, form_tips)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    exercise.name,
    exercise.muscle_group,
    exercise.equipment,
    exercise.difficulty,
    exercise.type,
    exercise.video_url,
    exercise.description,
    exercise.form_tips
  ], function(err) {
    if (err) {
      console.error(`Error inserting ${exercise.name}:`, err);
    } else {
      console.log(`✅ Inserted ${exercise.name}`);
    }
    
    if (index === exercises.length - 1) {
      console.log('🎉 Exercise library seeding complete!');
      db.close();
    }
  });
});
