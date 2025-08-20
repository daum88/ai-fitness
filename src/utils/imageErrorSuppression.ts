// Image error suppression utility
// This helps reduce console noise from failed image loads

class ImageErrorSuppressor {
  private suppressedErrors = new Set<string>();
  private originalConsoleError = console.error;

  constructor() {
    this.initializeSuppression();
  }

  private initializeSuppression() {
    console.error = (...args: any[]) => {
      const message = args.join(' ');
      
      // Suppress common image loading errors
      if (this.shouldSuppressError(message)) {
        return; // Don't log the error
      }
      
      // Log other errors normally
      this.originalConsoleError.apply(console, args);
    };
  }

  private shouldSuppressError(message: string): boolean {
    const suppressPatterns = [
      'Failed to load resource: the server responded with a status of 404',
      'Failed to load resource: the server responded with a status of 522',
      'Failed to load resource: the server responded with a status of 403',
      'Failed to load resource: the server responded with a status of 500',
      'Failed to load resource: net::ERR_NAME_NOT_RESOLVED',
      'Failed to load resource: net::ERR_INTERNET_DISCONNECTED',
      '.jpg',
      '.gif',
      '.png',
      'bodybuilding.com',
      'jefit.com',
      'fitnessprogramer.com'
    ];

    return suppressPatterns.some(pattern => 
      message.toLowerCase().includes(pattern.toLowerCase())
    );
  }

  public restore() {
    console.error = this.originalConsoleError;
  }
}

// Create a global instance
export const imageErrorSuppressor = new ImageErrorSuppressor();

// Utility function to safely load images with fallback
export const safeImageLoad = (src: string, fallbackSrc?: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    
    img.onload = () => resolve(src);
    img.onerror = () => {
      if (fallbackSrc) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => resolve(fallbackSrc);
        fallbackImg.onerror = () => resolve('/fallback.svg');
        fallbackImg.src = fallbackSrc;
      } else {
        resolve('/fallback.svg');
      }
    };
    
    img.src = src;
  });
};
