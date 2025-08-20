import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, WifiOff, Download } from 'lucide-react';
import { theme } from '../../config/theme';
import useOffline from '../../hooks/useOffline';
import ExerciseGif from '../../components/ui/ExerciseGif';

const ExerciseLibrary: React.FC = () => {
  const [exercises, setExercises] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageErrors, setImageErrors] = useState<Set<string | number>>(new Set());
  const [loadedFromCache, setLoadedFromCache] = useState(false);
  
  // Offline functionality
  const { 
    isOnline, 
    cacheExercises, 
    getCachedExercises 
  } = useOffline();

  // Load exercises with offline support
  useEffect(() => {
    const loadExercises = async () => {
      setLoading(true);
      
      try {
        let exerciseData: any[] = [];
        
        if (isOnline) {
          // Try to load from network first
          console.log('📡 ExerciseLibrary: Loading exercises from network...');
          const baseUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : '';
          const response = await fetch(`${baseUrl}/api/exercises`);
          if (response.ok) {
            const data = await response.json();
            exerciseData = data.exercises || [];
            
            // Cache the exercises for offline use
            if (exerciseData.length > 0) {
              await cacheExercises(exerciseData);
              console.log('💾 ExerciseLibrary: Exercises cached for offline use');
            }
          } else {
            throw new Error('Network request failed');
          }
        } else {
          console.log('📱 ExerciseLibrary: Loading exercises from cache (offline mode)...');
        }
        
        // If network failed or we're offline, try cache
        if (exerciseData.length === 0) {
          exerciseData = await getCachedExercises({}) as any[];
          if (exerciseData.length > 0) {
            setLoadedFromCache(true);
            console.log(`💾 ExerciseLibrary: Loaded ${exerciseData.length} exercises from cache`);
          }
        }
        
        setExercises(exerciseData);
      } catch (error) {
        console.error('❌ ExerciseLibrary: Failed to load exercises:', error);
        
        // Fallback to cached data
        try {
          const cachedData = await getCachedExercises({}) as any[];
          if (cachedData.length > 0) {
            setExercises(cachedData);
            setLoadedFromCache(true);
            console.log('💾 ExerciseLibrary: Using cached exercises as fallback');
          }
        } catch (cacheError) {
          console.error('❌ ExerciseLibrary: Cache fallback failed:', cacheError);
        }
      } finally {
        setLoading(false);
      }
    };
    
    loadExercises();
  }, [isOnline, cacheExercises, getCachedExercises]);

  const filtered = exercises.filter(ex =>
    ex.name.toLowerCase().includes(search.toLowerCase()) ||
    (ex.bodyPart && ex.bodyPart.toLowerCase().includes(search.toLowerCase())) ||
    (ex.equipment && ex.equipment.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ background: theme.bg, minHeight: '100vh' }}>
      {/* Add CSS for animations */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0% { opacity: 0.8; }
          50% { opacity: 1; }
          100% { opacity: 0.8; }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .exercise-card {
          animation: fadeIn 0.5s ease-out;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .exercise-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(255, 215, 0, 0.15) !important;
        }
      `}</style>
      
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '20px',
        borderBottom: theme.inputBorder,
        background: theme.bg
      }}>
        <Link
          to="/dashboard"
          style={{
            background: 'none',
            border: 'none',
            padding: '4px',
            textDecoration: 'none'
          }}>
          <ArrowLeft size={24} />
        </Link>
        <h1 style={{
          fontSize: '24px',
          fontWeight: 600,
          color: theme.accent,
          margin: 0
        }}>Exercise Library</h1>
      </div>
      <div style={{ padding: '20px' }}>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={20}
              style={{ color: theme.accent }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search exercises..."
              style={{
                width: '100%',
                padding: '12px 36px 12px 36px',
                background: theme.inputBg,
                border: theme.inputBorder,
                borderRadius: theme.inputRadius,
                color: '#fff',
                fontSize: 18,
                fontWeight: 600,
                boxShadow: theme.shadowAccent
              }}
            />
          </div>
        </div>
        <div style={{ background: '#1a1a1a', border: '1px solid #333333', borderRadius: '12px', padding: '24px', color: '#fff' }}>
          <h2 style={{ marginBottom: '16px' }}>📚 Exercise Library</h2>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{ 
                width: '40px', 
                height: '40px', 
                border: '4px solid #333', 
                borderTop: '4px solid #FFD700', 
                borderRadius: '50%', 
                animation: 'spin 1s linear infinite',
                margin: '0 auto 16px'
              }}></div>
              <p style={{ color: '#888' }}>Loading exercises...</p>
            </div>
          ) : filtered.length === 0 ? (
            <p style={{ color: '#888' }}>No exercises found.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center' }}>
              {filtered.map(ex => (
                <Link
                  key={ex.id || ex.exerciseId}
                  to={`/exercise/${ex.id || ex.exerciseId}`}
                  style={{ textDecoration: 'none' }}
                >
                  <div
                    className="exercise-card"
                    style={{
                      background: hoveredId === (ex.id || ex.exerciseId) ? '#333' : '#222',
                      borderRadius: 12,
                      padding: 16,
                      width: 220,
                      boxShadow: '0 2px 8px #0008',
                      position: 'relative',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                    onMouseEnter={() => setHoveredId(ex.id || ex.exerciseId)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <ExerciseGif 
                      exercise={ex} 
                      showOnHover={true}
                      height="200px"
                    />
                    <div style={{ fontWeight: 600, fontSize: 17, marginTop: 10 }}>{ex.name}</div>
                    <div style={{ color: '#FFD700', fontSize: 14 }}>{ex.bodyPart || ex.muscle_group} | {ex.equipment || (ex.equipments && ex.equipments.join(', '))}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExerciseLibrary;
