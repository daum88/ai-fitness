import React, { useState, useEffect } from 'react';
import { Play, Eye, Image } from 'lucide-react';

interface ExerciseGifProps {
  exercise: {
    name: string;
    id?: string;
    exerciseId?: string;
    gifUrl?: string;
    bodyPart?: string;
    target?: string;
  };
  width?: string | number;
  height?: string | number;
  showOnHover?: boolean;
  showControls?: boolean;
  autoPlay?: boolean;
}

const ExerciseGif: React.FC<ExerciseGifProps> = ({
  exercise,
  width = '100%',
  height = '200px',
  showOnHover = false,
  showControls = true,
  autoPlay = false
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Build the full GIF URL
  const getGifUrl = () => {
    if (!exercise.gifUrl) return null;
    
    // If it's already a full URL (from ExerciseDB CDN), use it as is
    if (exercise.gifUrl.startsWith('http')) {
      return exercise.gifUrl;
    }
    
    // If it's a relative URL, handle based on environment
    if (process.env.NODE_ENV === 'development') {
      // Use relative URLs in development - they'll be proxied to localhost:3001
      return exercise.gifUrl.startsWith('/') ? exercise.gifUrl : `/${exercise.gifUrl}`;
    }
    
    // In production, use full URLs
    return `${window.location.origin}${exercise.gifUrl}`;
  };

  const gifUrl = getGifUrl();

  // Debug logging
  useEffect(() => {
    if (gifUrl) {
      console.log(`🎬 ExerciseGif: Loading GIF for ${exercise.name}: ${gifUrl}`);
    }
  }, [gifUrl, exercise.name]);

  // Fallback images when GIF is not available
  const fallbackImages = [
    `https://api.dicebear.com/7.x/shapes/svg?seed=${exercise.name}&backgroundColor=FFD700`,
    `https://ui-avatars.com/api/?name=${encodeURIComponent(exercise.name)}&background=FFD700&color=000&size=200`
  ];

  const handleImageLoad = () => {
    console.log(`✅ ExerciseGif: Successfully loaded image for ${exercise.name}`);
    setIsLoaded(true);
    setIsError(false);
  };

    const handleImageError = () => {
    console.log('🚨 ExerciseGif: Image failed to load for', exercise.name, 'URL:', getGifUrl());
    console.log('🔄 ExerciseGif: Falling back to local placeholder');
    
    // If external URL failed, try local placeholder  
    if (gifUrl && gifUrl.startsWith('http')) {
      const exerciseId = exercise.id || exercise.exerciseId || 'unknown';
      const fallbackUrl = process.env.NODE_ENV === 'development' 
        ? `/images/exercise-${exerciseId}.gif`
        : `${window.location.origin}/images/exercise-${exerciseId}.gif`;
      
      // Force reload with local placeholder URL
      setCurrentImageIndex(prev => prev + 1);
    } else {
      setIsError(true);
    }
  };

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying(!isPlaying);
  };

  const shouldShowGif = showOnHover ? isHovered : isPlaying;

  useEffect(() => {
    if (autoPlay) {
      setIsPlaying(true);
    }
  }, [autoPlay]);

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        backgroundColor: 'rgba(255, 215, 0, 0.1)',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: showOnHover ? 'pointer' : 'default',
        transition: 'all 0.3s ease'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Loading State */}
      {!isLoaded && !isError && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: '#FFD700',
          fontSize: '14px',
          animation: 'pulse 2s infinite'
        }}>
          Loading...
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div style={{
          color: '#FFD700',
          textAlign: 'center',
          padding: '20px',
          fontSize: '14px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%'
        }}>
          <Image size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>{exercise.name}</div>
          <div style={{ fontSize: '12px', color: '#bbb' }}>
            {exercise.bodyPart} • {exercise.target}
          </div>
        </div>
      )}

      {/* GIF Image */}
      {gifUrl && !isError && (
        <img
          src={shouldShowGif ? gifUrl : fallbackImages[currentImageIndex]}
          alt={`${exercise.name} demonstration`}
          onLoad={handleImageLoad}
          onError={handleImageError}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: isLoaded ? 1 : 0,
            transition: 'opacity 0.3s ease'
          }}
        />
      )}

      {/* Controls Overlay */}
      {showControls && gifUrl && !isError && (
        <>
          {/* Play/Pause Button */}
          {!showOnHover && (
            <button
              onClick={togglePlay}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: 'rgba(0, 0, 0, 0.7)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFD700',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                opacity: isHovered || isPlaying ? 1 : 0.7
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.9)';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.7)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {isPlaying ? '⏸️' : <Play size={16} />}
            </button>
          )}

          {/* Hover Indicator for hover mode */}
          {showOnHover && !isHovered && isLoaded && (
            <div style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              color: '#FFD700',
              fontSize: '16px',
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              padding: '4px',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Eye size={16} />
            </div>
          )}

          {/* Playing Indicator */}
          {shouldShowGif && isLoaded && (
            <div style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              backgroundColor: 'rgba(0, 200, 81, 0.9)',
              color: 'white',
              padding: '4px 8px',
              borderRadius: '12px',
              fontSize: '10px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <div style={{
                width: '6px',
                height: '6px',
                backgroundColor: 'white',
                borderRadius: '50%',
                animation: 'pulse 1s infinite'
              }} />
              DEMO
            </div>
          )}
        </>
      )}

      {/* CSS for animations is handled via inline animation property */}
    </div>
  );
};

export default ExerciseGif;
