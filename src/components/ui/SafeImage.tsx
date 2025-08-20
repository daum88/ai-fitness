import React, { useState, useEffect } from 'react';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackSrc?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: () => void;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ 
  src, 
  alt, 
  fallbackSrc = '/fallback-exercise.svg',
  style,
  onLoad,
  onError,
  className
}) => {
  const [currentSrc, setCurrentSrc] = useState<string>('');
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Skip loading if no valid src
    if (!src || src === '' || src === 'undefined' || src === 'null') {
      setCurrentSrc(fallbackSrc);
      setHasError(true);
      return;
    }

    // Skip known broken URLs
    if (src.includes('v1.cdn.exercisedb.dev') || 
        src.includes('bodybuilding.com') || 
        src.includes('jefit.com') ||
        src.includes('fitnessprogramer.com')) {
      setCurrentSrc(fallbackSrc);
      setHasError(true);
      return;
    }

    setCurrentSrc(src);
    setHasError(false);
    setIsLoaded(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setHasError(true);
      onError?.();
    }
  };

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  if (!currentSrc) {
    return (
      <div 
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(255, 215, 0, 0.1)',
          border: '1px solid rgba(255, 215, 0, 0.3)',
          borderRadius: '8px'
        }}
        className={className}
      >
        <div style={{ color: '#FFD700', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>🏋️</div>
          <div style={{ fontSize: '12px' }}>Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      style={{
        ...style,
        opacity: isLoaded ? 1 : 0.5,
        transition: 'opacity 0.3s ease'
      }}
      className={className}
      onError={handleError}
      onLoad={handleLoad}
    />
  );
};
