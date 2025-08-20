const { Pool } = require('pg');
const logger = require('../utils/logger');

let pool = null;

// Initialize PostgreSQL connection pool
function initializeDatabase() {
  try {
    const config = {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    };

    if (!process.env.DATABASE_URL) {
      logger.warn('DATABASE_URL not found in environment variables');
      return null;
    }

    pool = new Pool(config);

    // Handle pool errors
    pool.on('error', (err) => {
      logger.error('Unexpected error on idle client:', err);
    });

    logger.info('PostgreSQL connection pool initialized successfully');
    return pool;
  } catch (error) {
    logger.error(`Failed to initialize PostgreSQL: ${error.message}`);
    return null;
  }
}

// Test database connection
async function testConnection() {
  try {
    if (!pool) {
      pool = initializeDatabase();
    }

    if (!pool) {
      return false;
    }

    // Simple query to test connection
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();

    logger.info('Database connection test successful');
    return true;
  } catch (error) {
    logger.warn(`Database connection test failed: ${error.message}`);
    return false;
  }
}

// Get database pool
function getPool() {
  if (!pool) {
    pool = initializeDatabase();
  }
  return pool;
}

// Execute query with error handling
async function query(text, params) {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result;
  } catch (error) {
    logger.error('Database query error:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Close database connection
async function closeConnection() {
  if (pool) {
    await pool.end();
    logger.info('Database connection pool closed');
  }
}

module.exports = {
  getPool,
  testConnection,
  initializeDatabase,
  query,
  closeConnection
};