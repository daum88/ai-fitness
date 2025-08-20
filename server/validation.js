const { body, validationResult } = require('express-validator');

// Email validation
const validateEmail = body('email')
  .isEmail()
  .withMessage('Must be a valid email address')
  .normalizeEmail()
  .isLength({ max: 255 })
  .withMessage('Email must be less than 255 characters');

// Password validation
const validatePassword = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long')
  .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number');

// Name validation
const validateName = body('name')
  .trim()
  .isLength({ min: 1, max: 100 })
  .withMessage('Name must be between 1 and 100 characters')
  .matches(/^[a-zA-Z\s'-]+$/)
  .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes');

// Age validation
const validateAge = body('age')
  .optional()
  .isInt({ min: 13, max: 120 })
  .withMessage('Age must be between 13 and 120');

// Height validation (in cm)
const validateHeight = body('height')
  .optional()
  .isFloat({ min: 50, max: 300 })
  .withMessage('Height must be between 50 and 300 cm');

// Weight validation (in kg)
const validateWeight = body('weight')
  .optional()
  .isFloat({ min: 20, max: 500 })
  .withMessage('Weight must be between 20 and 500 kg');

// Fitness level validation
const validateFitnessLevel = body('fitness_level')
  .optional()
  .isIn(['beginner', 'intermediate', 'advanced', ''])
  .withMessage('Fitness level must be beginner, intermediate, advanced, or empty');

// Primary goal validation
const validatePrimaryGoal = body('primary_goal')
  .optional()
  .isLength({ max: 200 })
  .withMessage('Primary goal must be less than 200 characters');

// Registration validation rules
const validateRegistration = [
  validateEmail,
  validatePassword,
  validateName,
  validateAge,
  validateHeight,
  validateWeight,
  validateFitnessLevel,
  validatePrimaryGoal
];

// Login validation rules
const validateLogin = [
  validateEmail,
  body('password').notEmpty().withMessage('Password is required')
];

// Profile update validation rules
const validateProfileUpdate = [
  validateName,
  validateAge,
  validateHeight,
  validateWeight,
  validateFitnessLevel,
  validatePrimaryGoal
];

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    console.log('❌ Validation errors:', errors.array());
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  
  next();
};

// Rate limiting helper
const createRateLimit = (windowMs, max, message) => {
  const attempts = new Map();
  
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    
    // Clean old entries
    for (const [ip, data] of attempts.entries()) {
      if (now - data.windowStart > windowMs) {
        attempts.delete(ip);
      }
    }
    
    const userAttempts = attempts.get(key);
    
    if (!userAttempts) {
      attempts.set(key, { count: 1, windowStart: now });
      return next();
    }
    
    if (now - userAttempts.windowStart > windowMs) {
      attempts.set(key, { count: 1, windowStart: now });
      return next();
    }
    
    if (userAttempts.count >= max) {
      console.log(`🚫 Rate limit exceeded for IP: ${key}`);
      return res.status(429).json({
        error: message || 'Too many requests, please try again later'
      });
    }
    
    userAttempts.count++;
    next();
  };
};

// Specific rate limiters (relaxed for development)
const loginRateLimit = createRateLimit(15 * 60 * 1000, 50, 'Too many login attempts, please try again in 15 minutes');
const registrationRateLimit = createRateLimit(60 * 60 * 1000, 20, 'Too many registration attempts, please try again in 1 hour');

// Input sanitization
const sanitizeInput = (req, res, next) => {
  // Remove any potential HTML/script tags from string inputs
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
              .replace(/<[^>]*>/g, '')
              .trim();
  };
  
  // Recursively sanitize object properties
  const sanitizeObject = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = sanitizeString(obj[key]);
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeObject(obj[key]);
      }
    }
    return obj;
  };
  
  if (req.body) {
    req.body = sanitizeObject({ ...req.body });
  }
  
  next();
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
  handleValidationErrors,
  loginRateLimit,
  registrationRateLimit,
  sanitizeInput
};
