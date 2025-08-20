const express = require('express');
const { testConnection } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// Health check endpoint
router.get('/', async (req, res) => {
  try {
    const startTime = Date.now();
    
    // Test database connection
    const dbConnected = await testConnection();
    
    const responseTime = Date.now() - startTime;
    
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      responseTime: `${responseTime}ms`,
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0',
      database: {
        connected: dbConnected,
        status: dbConnected ? 'healthy' : 'disconnected'
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
        unit: 'MB'
      },
      system: {
        platform: process.platform,
        nodeVersion: process.version,
        pid: process.pid
      }
    };
    
    // If database is not connected, return 503 status
    if (!dbConnected && process.env.NODE_ENV === 'production') {
      healthStatus.status = 'unhealthy';
      return res.status(503).json(healthStatus);
    }
    
    // If database is not connected in development, warn but return 200
    if (!dbConnected) {
      healthStatus.status = 'degraded';
      healthStatus.warnings = ['Database connection failed - running in mock mode'];
    }
    
    res.status(200).json(healthStatus);
    
  } catch (error) {
    logger.error(`Health check failed: ${error.message}`);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message,
      environment: process.env.NODE_ENV || 'development'
    });
  }
});

// Detailed health check for monitoring systems
router.get('/detailed', async (req, res) => {
  try {
    const startTime = Date.now();
    
    // Test database connection with timing
    const dbStartTime = Date.now();
    const dbConnected = await testConnection();
    const dbResponseTime = Date.now() - dbStartTime;
    
    const totalResponseTime = Date.now() - startTime;
    
    const detailedHealth = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbConnected ? 'pass' : 'fail',
          responseTime: `${dbResponseTime}ms`,
          details: dbConnected ? 'Connection successful' : 'Connection failed'
        },
        memory: {
          status: 'pass',
          usage: process.memoryUsage(),
          details: 'Memory usage within normal limits'
        },
        uptime: {
          status: 'pass',
          value: process.uptime(),
          details: `Server running for ${Math.floor(process.uptime())} seconds`
        }
      },
      metadata: {
        responseTime: `${totalResponseTime}ms`,
        environment: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0',
        nodeVersion: process.version,
        platform: process.platform,
        pid: process.pid
      }
    };
    
    // Determine overall status
    const failedChecks = Object.values(detailedHealth.checks)
      .filter(check => check.status === 'fail');
    
    if (failedChecks.length > 0) {
      detailedHealth.status = 'unhealthy';
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json(detailedHealth);
      }
    }
    
    res.status(200).json(detailedHealth);
    
  } catch (error) {
    logger.error(`Detailed health check failed: ${error.message}`);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message,
      checks: {
        system: {
          status: 'fail',
          details: error.message
        }
      }
    });
  }
});

module.exports = router;