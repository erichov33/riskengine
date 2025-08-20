const app = require('./src/app');
const logger = require('./src/utils/logger');
const { testConnection } = require('./src/config/database');
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

async function startServer() {
  try {
    // Test database connection
    logger.info('Testing database connection...');
    const dbConnected = await testConnection();
    
    if (!dbConnected && NODE_ENV === 'production') {
      logger.error('Database connection failed in production mode');
      process.exit(1);
    }
    
    if (!dbConnected) {
      logger.warn('Database connection failed - running in mock mode');
    }
    
    // Start the server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Zinduka Risk Platform server started`);
      logger.info(`📍 Environment: ${NODE_ENV}`);
      logger.info(`🌐 Server running on port ${PORT}`);
      logger.info(`📊 Health check: http://localhost:${PORT}/health`);
      
      if (process.env.API_DOCS_ENABLED === 'true') {
        logger.info(`📚 API docs: http://localhost:${PORT}/api/docs`);
      }
      
      if (NODE_ENV === 'development') {
        logger.info(`🔧 Development mode - Mock APIs enabled`);
        logger.info(`🎯 Frontend should connect to: http://localhost:${PORT}`);
      }
    });
    
    // Handle server shutdown gracefully
    const gracefulShutdown = (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      server.close(() => {
        logger.info('Server closed. Process terminating...');
        process.exit(0);
      });
      
      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Rejection:', err);
  process.exit(1);
});

module.exports = app;