const express = require('express');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// Mock applications data
const mockApplications = [
  {
    id: '1',
    applicant_name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
    loan_amount: 50000,
    loan_purpose: 'Business expansion',
    employment_status: 'employed',
    annual_income: 75000,
    credit_score: 720,
    status: 'pending',
    risk_score: 0.25,
    risk_level: 'low',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: '2',
    applicant_name: 'Jane Smith',
    email: 'jane.smith@example.com',
    phone: '+1234567891',
    loan_amount: 25000,
    loan_purpose: 'Home improvement',
    employment_status: 'self-employed',
    annual_income: 45000,
    credit_score: 680,
    status: 'approved',
    risk_score: 0.45,
    risk_level: 'medium',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date().toISOString()
  }
];

// Get all applications
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, risk_level } = req.query;
    
    let applications = [];
    
    // Try to get from database first
    try {
      let queryStr = 'SELECT * FROM applications';
      let queryParams = [];
      let whereConditions = [];
      
      if (status) {
        whereConditions.push('status = $' + (queryParams.length + 1));
        queryParams.push(status);
      }
      
      if (risk_level) {
        whereConditions.push('risk_level = $' + (queryParams.length + 1));
        queryParams.push(risk_level);
      }
      
      if (whereConditions.length > 0) {
        queryStr += ' WHERE ' + whereConditions.join(' AND ');
      }
      
      queryStr += ' ORDER BY created_at DESC';
      queryStr += ' LIMIT $' + (queryParams.length + 1) + ' OFFSET $' + (queryParams.length + 2);
      queryParams.push(parseInt(limit));
      queryParams.push((parseInt(page) - 1) * parseInt(limit));
      
      const result = await query(queryStr, queryParams);
      
      if (result.rows.length > 0) {
        applications = result.rows;
      }
    } catch (dbError) {
      logger.warn(`Database query failed, using mock data: ${dbError.message}`);
    }
    
    // Fallback to mock data
    if (applications.length === 0) {
      applications = mockApplications.filter(app => {
        if (status && app.status !== status) return false;
        if (risk_level && app.risk_level !== risk_level) return false;
        return true;
      });
      logger.info('Using mock applications data');
    }
    
    res.status(200).json({
      success: true,
      data: {
        applications,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: applications.length
        }
      }
    });
    
  } catch (error) {
    logger.error(`Get applications error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single application
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    let application = null;
    
    // Try to get from database first
    try {
      const result = await query(
        'SELECT * FROM applications WHERE id = $1',
        [id]
      );
      
      if (result.rows.length > 0) {
        application = result.rows[0];
      }
    } catch (dbError) {
      logger.warn(`Database query failed, using mock data: ${dbError.message}`);
    }
    
    // Fallback to mock data
    if (!application) {
      application = mockApplications.find(app => app.id === id);
    }
    
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: { application }
    });
    
  } catch (error) {
    logger.error(`Get application error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new application
router.post('/', async (req, res) => {
  try {
    const applicationData = {
      id: Date.now().toString(),
      ...req.body,
      status: 'pending',
      risk_score: Math.random() * 0.8, // Mock risk calculation
      risk_level: Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // Try to save to database
    try {
      const result = await query(
        'INSERT INTO applications (id, applicant_name, email, phone, loan_amount, loan_purpose, employment_status, annual_income, credit_score, status, risk_score, risk_level, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *',
        [
          applicationData.id,
          applicationData.applicant_name,
          applicationData.email,
          applicationData.phone,
          applicationData.loan_amount,
          applicationData.loan_purpose,
          applicationData.employment_status,
          applicationData.annual_income,
          applicationData.credit_score,
          applicationData.status,
          applicationData.risk_score,
          applicationData.risk_level,
          applicationData.created_at,
          applicationData.updated_at
        ]
      );
      
      if (result.rows.length > 0) {
        logger.info(`New application created: ${result.rows[0].id}`);
        return res.status(201).json({
          success: true,
          message: 'Application created successfully',
          data: { application: result.rows[0] }
        });
      }
    } catch (dbError) {
      logger.warn(`Database insert failed: ${dbError.message}`);
    }
    
    // Mock creation
    logger.info(`Mock application created: ${applicationData.id}`);
    
    res.status(201).json({
      success: true,
      message: 'Application created successfully (mock mode)',
      data: { application: applicationData }
    });
    
  } catch (error) {
    logger.error(`Create application error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update application status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['pending', 'approved', 'rejected', 'under_review'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }
    
    // Try to update in database
    try {
      const result = await query(
        'UPDATE applications SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *',
        [status, new Date().toISOString(), id]
      );
      
      if (result.rows.length > 0) {
        logger.info(`Application ${id} status updated to ${status}`);
        return res.status(200).json({
          success: true,
          message: 'Application status updated successfully',
          data: { application: result.rows[0] }
        });
      }
    } catch (dbError) {
      logger.warn(`Database update failed: ${dbError.message}`);
    }
    
    // Mock update
    logger.info(`Mock application ${id} status updated to ${status}`);
    
    res.status(200).json({
      success: true,
      message: 'Application status updated successfully (mock mode)',
      data: {
        application: {
          id,
          status,
          updated_at: new Date().toISOString()
        }
      }
    });
    
  } catch (error) {
    logger.error(`Update application status error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;