const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authRateLimiter } = require('../middleware/rateLimiter');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// Mock users for development/testing
const mockUsers = [
  {
    id: '1',
    email: 'admin@zinduka.com',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uO.G', // password123
    role: 'admin',
    name: 'Admin User',
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    email: 'analyst@zinduka.com',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uO.G', // password123
    role: 'analyst',
    name: 'Risk Analyst',
    created_at: new Date().toISOString()
  }
];

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role 
    },
    process.env.JWT_SECRET || 'fallback-secret-key',
    { 
      expiresIn: process.env.JWT_EXPIRES_IN || '24h' 
    }
  );
}

// Login endpoint
router.post('/login', authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }
    
    let user = null;
    
    // Try to get user from database first
    try {
      const result = await query(
        'SELECT * FROM users WHERE email = $1',
        [email]
      );
      
      if (result.rows.length > 0) {
        user = result.rows[0];
      }
    } catch (dbError) {
      logger.warn(`Database query failed, falling back to mock data: ${dbError.message}`);
    }
    
    // Fallback to mock users if database is not available
    if (!user) {
      user = mockUsers.find(u => u.email === email);
      if (user) {
        logger.info('Using mock user data for authentication');
      }
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Generate token
    const token = generateToken(user);
    
    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;
    
    logger.info(`User ${email} logged in successfully`);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });
    
  } catch (error) {
    logger.error(`Login error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Register endpoint (basic implementation)
router.post('/register', authRateLimiter, async (req, res) => {
  try {
    const { email, password, name, role = 'user' } = req.body;
    
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, and name are required'
      });
    }
    
    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    const newUser = {
      id: Date.now().toString(),
      email,
      password: hashedPassword,
      name,
      role,
      created_at: new Date().toISOString()
    };
    
    // Try to save to database
    try {
      const result = await query(
        'INSERT INTO users (email, password, name, role, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, name, role, created_at',
        [email, hashedPassword, name, role, new Date().toISOString()]
      );
      
      if (result.rows.length > 0) {
        const userData = result.rows[0];
        const token = generateToken(userData);
        const { password: _, ...userWithoutPassword } = userData;
        
        logger.info(`New user registered: ${email}`);
        
        return res.status(201).json({
          success: true,
          message: 'User registered successfully',
          data: {
            user: userWithoutPassword,
            token,
            expiresIn: process.env.JWT_EXPIRES_IN || '24h'
          }
        });
      }
      
    } catch (dbError) {
      logger.warn(`Database insert failed: ${dbError.message}`);
    }
    
    // Mock registration (for development)
    logger.info(`Mock user registration: ${email}`);
    
    const token = generateToken(newUser);
    const { password: _, ...userWithoutPassword } = newUser;
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully (mock mode)',
      data: {
        user: userWithoutPassword,
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });
    
  } catch (error) {
    logger.error(`Registration error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Token validation endpoint
router.get('/validate', (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');
    
    res.status(200).json({
      success: true,
      message: 'Token is valid',
      data: {
        user: decoded
      }
    });
    
  } catch (error) {
    logger.error(`Token validation error: ${error.message}`);
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

module.exports = router;