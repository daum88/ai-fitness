// Firebase Authentication Middleware for Express
// This middleware verifies Firebase tokens and adds user information to the request object

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase Admin with service account
// NOTE: You need to create a service account key in the Firebase console and save it to serviceAccountKey.json
try {
  // Check if service account exists
  const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
  
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require('./serviceAccountKey.json');
    
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: 'https://fitlog-4f025-default-rtdb.firebaseio.com/'
      });
    }
    
  console.log('✅ Firebase Admin initialized successfully');
  } else {
    console.warn('⚠️ Firebase service account key not found. Firebase token verification will not work.');
    console.warn('⚠️ Create a service account key in the Firebase console and save it to server/serviceAccountKey.json');
  }
} catch (error) {
  console.error('❌ Firebase Admin initialization failed:', error);
}

// ...existing code...

/**
 * Express middleware to verify Firebase tokens
 * This middleware:
 * 1. Extracts the Bearer token from the Authorization header
 * 2. Verifies the token with Firebase Admin
 * 3. If valid, adds the user info to req.user and calls next()
 * 4. If invalid, passes through to the next middleware (JWT verification)
 * 
 * Also supports legacy JWT tokens by passing through to the next middleware
 */
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // No token, pass to next middleware (may still use JWT verification)
    return next();
  }
  
  const token = authHeader.split('Bearer ')[1];
  
  // Skip Firebase verification if admin is not initialized (service account missing)
  if (!admin.apps.length) {
    console.warn('⚠️ Firebase Admin not initialized - authentication required');
    return res.status(503).json({
      error: 'Authentication service unavailable',
      message: 'Firebase Admin SDK not properly configured - no mock authentication provided'
    });
  }
  
  try {
    // Verify the token
    const decodedToken = await admin.auth().verifyIdToken(token);
    
    // Add the Firebase user info to the request
    req.firebaseUser = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || '',
      emailVerified: decodedToken.email_verified || false
    };
    
    // CRITICAL: Set the user property that the authenticateToken middleware uses
    req.user = {
      id: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || ''
    };
    
    console.log(`✅ Firebase token verified for user: ${decodedToken.email || decodedToken.uid}`);
    next();
  } catch (error) {
    // Reject invalid Firebase tokens - no fallback to JWT
    console.log('❌ Invalid Firebase token:', error.message);
    return res.status(401).json({
      error: 'Invalid authentication token',
      message: 'Real Firebase authentication required'
    });
  }
};

module.exports = { verifyFirebaseToken, admin };
