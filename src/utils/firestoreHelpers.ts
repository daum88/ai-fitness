import { FirebaseError } from 'firebase/app';
import { 
  DocumentData,
  QuerySnapshot,
  Timestamp, 
  serverTimestamp,
  FieldValue
} from 'firebase/firestore';

// Define missing convertTimestamps function
export function convertTimestamps<T>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  
  const result = { ...obj } as any;
  
  for (const key in result) {
    if (result[key] instanceof Timestamp) {
      // Convert Firestore Timestamps to Date objects for easier use
      result[key] = (result[key] as Timestamp).toDate();
    } else if (result[key] && typeof result[key] === 'object') {
      // Recursively process nested objects
      result[key] = convertTimestamps(result[key]);
    }
  }
  
  return result as T;
}

/**
 * Formats a Firebase error with helpful user messages and suggestions
 */
export function handleFirebaseError(error: unknown, operation: string = 'operation'): {
  message: string;
  code: string;
  originalError: unknown;
  indexLink?: string;
} {
  // Default error response
  let result: {
    message: string;
    code: string;
    originalError: unknown;
    indexLink?: string;
  } = {
    message: `Failed to ${operation}. Please try again.`,
    code: 'unknown-error',
    originalError: error
  };
  
  // Handle Firebase specific errors
  if (error instanceof FirebaseError) {
    const firebaseError = error as FirebaseError;
    
    // Add the error code
    result.code = firebaseError.code;
    
    // Handle specific Firebase error codes
    switch (firebaseError.code) {
      case 'permission-denied':
        result.message = `You don't have permission to ${operation}. Please sign in again.`;
        break;
        
      case 'not-found':
        result.message = `The requested data was not found.`;
        break;
        
      case 'failed-precondition':
        if (firebaseError.message.includes('index')) {
          const indexLink = extractIndexCreationLink(firebaseError.message);
          result.message = `Database index required. This is a temporary issue that will be resolved soon.`;
          if (indexLink) {
            result.message += ` Developer info: create index at: ${indexLink}`;
            result = { ...result, indexLink };
          }
        } else {
          result.message = `Failed to ${operation}. The system is not in the correct state.`;
        }
        break;
        
      case 'unauthenticated':
        result.message = `Your login session has expired. Please sign in again.`;
        break;
        
      case 'resource-exhausted':
        result.message = `You've reached the usage limit. Please try again later.`;
        break;
        
      case 'cancelled':
        result.message = `Operation was cancelled. Please try again.`;
        break;
        
      case 'unavailable':
        result.message = `Service is temporarily unavailable. Please check your internet connection and try again.`;
        break;
        
      default:
        result.message = `Failed to ${operation}: ${firebaseError.message}`;
    }
  } else if (error instanceof Error) {
    result.message = `Error during ${operation}: ${error.message}`;
  }
  
  return result;
}

/**
 * Extracts an index creation link from Firebase error messages
 */
function extractIndexCreationLink(errorMessage: string): string | null {
  // Extract URL from Firebase error messages about missing indexes
  const urlRegex = /https:\/\/console\.firebase\.google\.com\/[^\s"]*/;
  const match = errorMessage.match(urlRegex);
  return match ? match[0] : null;
}

/**
 * Converts a Firestore timestamp to an ISO date string
 */
export function timestampToISOString(timestamp: Timestamp | Date | null): string | null {
  if (!timestamp) return null;
  
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate().toISOString();
  }
  
  if (timestamp instanceof Date) {
    return timestamp.toISOString();
  }
  
  return null;
}

/**
 * Converts a JavaScript Date to a Firestore timestamp
 */
export function dateToTimestamp(date: Date | null): Timestamp | null {
  if (!date) return null;
  return Timestamp.fromDate(date);
}

/**
 * Gets the current server timestamp for Firestore
 */
export function getServerTimestamp() {
  return serverTimestamp();
}

/**
 * Processes a Firestore query snapshot and returns typed documents with IDs
 */
export function processQuerySnapshot<T>(snapshot: QuerySnapshot<DocumentData>): T[] {
  return snapshot.docs.map(doc => {
    const data = { id: doc.id, ...doc.data() } as T;
    return convertTimestamps(data);
  });
}

/**
 * Safely parse a date string or timestamp to a JavaScript Date object
 */
export function parseFirestoreDate(dateValue: string | Date | Timestamp | null): Date | null {
  if (!dateValue) return null;
  
  if (dateValue instanceof Date) {
    return dateValue;
  }
  
  if (dateValue instanceof Timestamp) {
    return dateValue.toDate();
  }
  
  // Try to parse a string date
  if (typeof dateValue === 'string') {
    try {
      return new Date(dateValue);
    } catch (e) {
      console.error('Error parsing date:', e);
      return null;
    }
  }
  
  return null;
}
