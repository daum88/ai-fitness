const jwt = require('jsonwebtoken');
const admin = require('firebase-admin');

// Initialize Firebase Admin (if not already initialized)
if (!admin.apps.length) {
  try {
    // Try to initialize with service account if available
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT ? 
      JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null;
    
    if (serviceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      console.log('🔥 Firebase Admin initialized with service account');
    } else {
      // Initialize without credentials for development (will work with Firebase emulator)
      console.log('⚠️  Firebase Admin: No service account found, using default initialization');
      console.log('ℹ️  For production, set FIREBASE_SERVICE_ACCOUNT environment variable');
    }
  } catch (error) {
    console.log('⚠️  Firebase Admin initialization skipped:', error.message);
  }
}

// JWT secret (in production, this should be in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || 'ai-fitness-secret-key-2025-secure';
const JWT_EXPIRES_IN = '7d'; // Token expires in 7 days

// Generate JWT token
const generateToken = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name
  };
  
  return jwt.sign(payload, JWT_SECRET, { 
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'ai-fitness-app'
  });
};

// Verify Firebase token
const verifyFirebaseToken = async (token) => {
  try {
    if (!admin.apps.length) {
      throw new Error('Firebase Admin not initialized');
    }
    const decodedToken = await admin.auth().verifyIdToken(token);
    return {
      id: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || decodedToken.email?.split('@')[0] || 'User',
      firebase_uid: decodedToken.uid,
      email_verified: decodedToken.email_verified || false
    };
  } catch (error) {
    throw new Error(`Firebase token verification failed: ${error.message}`);
  }
};

// Verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

// Middleware to authenticate requests (supports both Firebase and JWT tokens)
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  try {
    // First try Firebase token verification
    try {
      const firebaseUser = await verifyFirebaseToken(token);
      console.log('✅ Firebase token verified for user:', firebaseUser.email);
      req.user = firebaseUser;
      return next();
    } catch (firebaseError) {
      console.log('🔄 Firebase verification failed, trying JWT:', firebaseError.message);
      
      // If Firebase fails, try JWT verification
      try {
        const jwtUser = verifyToken(token);
        console.log('✅ JWT token verified for user:', jwtUser.email);
        req.user = jwtUser;
        return next();
      } catch (jwtError) {
        console.log('🚫 Both Firebase and JWT verification failed');
        throw new Error('Invalid token format');
      }
    }
  } catch (error) {
    console.log('🚫 Authentication failed:', error.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  
  if (token) {
    try {
      // Try Firebase first, then JWT
      try {
        const firebaseUser = await verifyFirebaseToken(token);
        req.user = firebaseUser;
      } catch (firebaseError) {
        try {
          const jwtUser = verifyToken(token);
          req.user = jwtUser;
        } catch (jwtError) {
          console.log('⚠️  Invalid token provided, continuing without auth');
        }
      }
    } catch (error) {
      console.log('⚠️  Token verification failed, continuing without auth:', error.message);
    }
  }
  
  next();
};

module.exports = {
  generateToken,
  verifyToken,
  verifyFirebaseToken,
  authenticateToken,
  optionalAuth
};
