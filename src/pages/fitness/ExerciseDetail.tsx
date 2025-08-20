import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { theme } from '../../config/theme';
import ExerciseGif from '../../components/ui/ExerciseGif';

const ExerciseDetail: React.FC = () => {
  const { id } = useParams();
  const [exercise, setExercise] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/exercises')
      .then(res => res.json())
      .then(data => {
        const exercises = data.exercises || [];
        const found = exercises.find((ex: any) => String(ex.id) === String(id) || String(ex.exerciseId) === String(id));
        setExercise(found || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div style={{ color: '#fff', textAlign: 'center', marginTop: 80 }}>Loading...</div>;
  }

  if (!exercise) {
    return <div style={{ color: '#fff', textAlign: 'center', marginTop: 80 }}>Exercise not found.</div>;
  }

  return (
    <div style={{ background: theme.bg, minHeight: '100vh', color: '#fff' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '20px', borderBottom: theme.inputBorder }}>
        <Link to="/exercise-library" style={{ background: 'none', border: 'none', padding: '4px', textDecoration: 'none' }}>
          <ArrowLeft size={24} />
        </Link>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: theme.accent, margin: 0 }}>{exercise.name}</h1>
      </div>
      <div style={{ maxWidth: 600, margin: '32px auto', background: '#111', borderRadius: 16, boxShadow: theme.shadow, padding: 24 }}>
        <div style={{ marginBottom: 24, textAlign: 'center' }}>
          {/* Enhanced Exercise GIF Component */}
          <ExerciseGif 
            exercise={exercise}
            height="300px"
            showControls={true}
            autoPlay={true}
          />
          
          {/* YouTube Video if available */}
          {exercise.youtubeUrl ? (
            <iframe
              width="100%"
              height="340"
              src={`https://www.youtube.com/embed/${extractYouTubeId(exercise.youtubeUrl)}`}
              title={exercise.name}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ borderRadius: 12, background: '#000', marginTop: 16 }}
            />
          ) : (
            <div style={{ 
              color: '#888', 
              fontSize: 15, 
              marginTop: 16,
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              💡 Watch the GIF above to see proper form and technique
            </div>
          )}
        </div>
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>{exercise.name}</div>
        <div style={{ color: theme.accent, fontSize: 15, marginBottom: 18 }}>{exercise.muscle_group || exercise.bodyPart} | {exercise.equipment || (exercise.equipments && exercise.equipments.join(', '))}</div>
        <div style={{ color: '#ccc', fontSize: 16, marginBottom: 12 }}>
          {exercise.description || (exercise.instructions && Array.isArray(exercise.instructions) ? exercise.instructions.join(' ') : exercise.instructions)}
        </div>
      </div>
    </div>
  );
}

// Helper to extract YouTube video ID from ExerciseDB link
function extractYouTubeId(url: string): string {
  if (!url) return '';
  const match = url.match(/(?:v=|\/embed\/|youtu\.be\/|\/v\/|\/watch\?v=|\/watch\?.+&v=)([\w-]{11})/);
  if (match && match[1]) return match[1];
  // fallback for full YouTube URLs
  const idMatch = url.match(/([\w-]{11})$/);
  return idMatch ? idMatch[1] : '';
}

export default ExerciseDetail;
