const express = require('express');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// Mock risk assessment data
const mockRiskAssessments = [
  {
    id: '1',
    application_id: '1',
    risk_score: 0.25,
    risk_level: 'low',
    factors: {
      credit_score: { value: 720, weight: 0.3, score: 0.9 },
      income_stability: { value: 'stable', weight: 0.25, score: 0.8 },
      debt_to_income: { value: 0.3, weight: 0.2, score: 0.7 },
      employment_history: { value: '5_years', weight: 0.15, score: 0.9 },
      loan_to_value: { value: 0.8, weight: 0.1, score: 0.6 }
    },
    recommendations: [
      'Approve loan with standard terms',
      'Consider offering premium rate due to excellent credit score'
    ],
    assessed_at: new Date().toISOString(),
    assessed_by: 'system'
  },
  {
    id: '2',
    application_id: '2',
    risk_score: 0.45,
    risk_level: 'medium',
    factors: {
      credit_score: { value: 680, weight: 0.3, score: 0.6 },
      income_stability: { value: 'variable', weight: 0.25, score: 0.5 },
      debt_to_income: { value: 0.45, weight: 0.2, score: 0.4 },
      employment_history: { value: '2_years', weight: 0.15, score: 0.6 },
      loan_to_value: { value: 0.75, weight: 0.1, score: 0.7 }
    },
    recommendations: [
      'Approve with higher interest rate',
      'Require additional documentation',
      'Consider shorter loan term'
    ],
    assessed_at: new Date(Date.now() - 86400000).toISOString(),
    assessed_by: 'system'
  }
];

// Calculate risk score based on application data
function calculateRiskScore(applicationData) {
  const factors = {
    credit_score: {
      weight: 0.3,
      score: Math.min(applicationData.credit_score / 850, 1) // Normalize to 0-1
    },
    income_stability: {
      weight: 0.25,
      score: applicationData.employment_status === 'employed' ? 0.8 : 
             applicationData.employment_status === 'self-employed' ? 0.6 : 0.3
    },
    debt_to_income: {
      weight: 0.2,
      score: Math.max(0, 1 - (applicationData.debt_to_income || 0.3))
    },
    loan_amount: {
      weight: 0.15,
      score: Math.max(0, 1 - (applicationData.loan_amount / applicationData.annual_income))
    },
    employment_history: {
      weight: 0.1,
      score: 0.7 // Default score
    }
  };
  
  // Calculate weighted risk score (lower is better)
  let riskScore = 0;
  Object.values(factors).forEach(factor => {
    riskScore += (1 - factor.score) * factor.weight;
  });
  
  // Determine risk level
  let riskLevel = 'low';
  if (riskScore > 0.6) riskLevel = 'high';
  else if (riskScore > 0.3) riskLevel = 'medium';
  
  return {
    risk_score: Math.round(riskScore * 100) / 100,
    risk_level: riskLevel,
    factors
  };
}

// Generate recommendations based on risk assessment
function generateRecommendations(riskAssessment, applicationData) {
  const recommendations = [];
  
  if (riskAssessment.risk_level === 'low') {
    recommendations.push('Approve loan with standard terms');
    if (riskAssessment.factors.credit_score?.score > 0.8) {
      recommendations.push('Consider offering premium rate due to excellent credit score');
    }
  } else if (riskAssessment.risk_level === 'medium') {
    recommendations.push('Approve with higher interest rate');
    recommendations.push('Require additional documentation');
    if (applicationData.loan_amount > 30000) {
      recommendations.push('Consider shorter loan term');
    }
  } else {
    recommendations.push('Reject application due to high risk');
    recommendations.push('Suggest financial counseling');
    recommendations.push('Consider reapplication after 6 months');
  }
  
  return recommendations;
}

// Get risk assessment for an application
router.get('/assessment/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    
    let riskAssessment = null;
    
    // Try to get from database first
    try {
      const result = await query(
        'SELECT * FROM risk_assessments WHERE application_id = $1',
        [applicationId]
      );
      
      if (result.rows.length > 0) {
        riskAssessment = result.rows[0];
      }
    } catch (dbError) {
      logger.warn(`Database query failed, using mock data: ${dbError.message}`);
    }
    
    // Fallback to mock data
    if (!riskAssessment) {
      riskAssessment = mockRiskAssessments.find(assessment => 
        assessment.application_id === applicationId
      );
    }
    
    if (!riskAssessment) {
      return res.status(404).json({
        success: false,
        message: 'Risk assessment not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: { risk_assessment: riskAssessment }
    });
    
  } catch (error) {
    logger.error(`Get risk assessment error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create/update risk assessment
router.post('/assessment', async (req, res) => {
  try {
    const { application_id, application_data } = req.body;
    
    if (!application_id || !application_data) {
      return res.status(400).json({
        success: false,
        message: 'Application ID and application data are required'
      });
    }
    
    // Calculate risk score
    const riskCalculation = calculateRiskScore(application_data);
    
    // Generate recommendations
    const recommendations = generateRecommendations(riskCalculation, application_data);
    
    const riskAssessmentData = {
      id: Date.now().toString(),
      application_id,
      ...riskCalculation,
      recommendations,
      assessed_at: new Date().toISOString(),
      assessed_by: 'system'
    };
    
    const supabase = getSupabaseClient();
    
    // Try to save to database
    try {
      // First try to update existing assessment
      const updateResult = await query(
        'UPDATE risk_assessments SET risk_score = $1, risk_level = $2, factors = $3, recommendations = $4, assessed_at = $5 WHERE application_id = $6 RETURNING *',
        [
          riskAssessmentData.risk_score,
          riskAssessmentData.risk_level,
          JSON.stringify(riskAssessmentData.factors),
          JSON.stringify(riskAssessmentData.recommendations),
          riskAssessmentData.assessed_at,
          riskAssessmentData.application_id
        ]
      );
      
      if (updateResult.rows.length > 0) {
        const savedAssessment = updateResult.rows[0];
        savedAssessment.factors = JSON.parse(savedAssessment.factors);
        savedAssessment.recommendations = JSON.parse(savedAssessment.recommendations);
        logger.info(`Risk assessment updated for application: ${application_id}`);
        return res.status(201).json({
          success: true,
          message: 'Risk assessment completed successfully',
          data: { risk_assessment: savedAssessment }
        });
      } else {
        // If no existing assessment, insert new one
        const insertResult = await query(
          'INSERT INTO risk_assessments (id, application_id, risk_score, risk_level, factors, recommendations, assessed_at, assessed_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
          [
            riskAssessmentData.id,
            riskAssessmentData.application_id,
            riskAssessmentData.risk_score,
            riskAssessmentData.risk_level,
            JSON.stringify(riskAssessmentData.factors),
            JSON.stringify(riskAssessmentData.recommendations),
            riskAssessmentData.assessed_at,
            riskAssessmentData.assessed_by
          ]
        );
        
        if (insertResult.rows.length > 0) {
          const savedAssessment = insertResult.rows[0];
          savedAssessment.factors = JSON.parse(savedAssessment.factors);
          savedAssessment.recommendations = JSON.parse(savedAssessment.recommendations);
          logger.info(`Risk assessment created for application: ${application_id}`);
          return res.status(201).json({
            success: true,
            message: 'Risk assessment completed successfully',
            data: { risk_assessment: savedAssessment }
          });
        }
      }
    } catch (dbError) {
      logger.warn(`Database operation failed: ${dbError.message}`);
    }
    
    // Mock assessment
    logger.info(`Mock risk assessment for application: ${application_id}`);
    
    res.status(201).json({
      success: true,
      message: 'Risk assessment completed successfully (mock mode)',
      data: { risk_assessment: riskAssessmentData }
    });
    
  } catch (error) {
    logger.error(`Risk assessment error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get risk statistics
router.get('/statistics', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let statistics = null;
    
    // Try to get from database first
    try {
      const result = await query(
        'SELECT risk_level, risk_score, assessed_at FROM risk_assessments'
      );
      
      if (result.rows.length > 0) {
        const data = result.rows;
        // Calculate statistics from real data
        const total = data.length;
        const lowRisk = data.filter(r => r.risk_level === 'low').length;
        const mediumRisk = data.filter(r => r.risk_level === 'medium').length;
        const highRisk = data.filter(r => r.risk_level === 'high').length;
        const avgRiskScore = data.reduce((sum, r) => sum + r.risk_score, 0) / total;
        
        statistics = {
          total_assessments: total,
          risk_distribution: {
            low: { count: lowRisk, percentage: Math.round((lowRisk / total) * 100) },
            medium: { count: mediumRisk, percentage: Math.round((mediumRisk / total) * 100) },
            high: { count: highRisk, percentage: Math.round((highRisk / total) * 100) }
          },
          average_risk_score: Math.round(avgRiskScore * 100) / 100,
          period
        };
      }
    } catch (dbError) {
      logger.warn(`Database query failed, using mock data: ${dbError.message}`);
    }
    
    // Fallback to mock statistics
    if (!statistics) {
      statistics = {
        total_assessments: 150,
        risk_distribution: {
          low: { count: 75, percentage: 50 },
          medium: { count: 60, percentage: 40 },
          high: { count: 15, percentage: 10 }
        },
        average_risk_score: 0.35,
        period,
        note: 'Mock data'
      };
      logger.info('Using mock risk statistics');
    }
    
    res.status(200).json({
      success: true,
      data: { statistics }
    });
    
  } catch (error) {
    logger.error(`Get risk statistics error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get risk factors configuration
router.get('/factors', (req, res) => {
  try {
    const riskFactors = {
      credit_score: {
        name: 'Credit Score',
        weight: 0.3,
        description: 'Applicant\'s credit score (300-850)',
        ranges: {
          excellent: { min: 750, max: 850, score: 0.9 },
          good: { min: 700, max: 749, score: 0.7 },
          fair: { min: 650, max: 699, score: 0.5 },
          poor: { min: 300, max: 649, score: 0.2 }
        }
      },
      income_stability: {
        name: 'Income Stability',
        weight: 0.25,
        description: 'Employment status and income consistency',
        categories: {
          employed: { score: 0.8, description: 'Full-time employment' },
          self_employed: { score: 0.6, description: 'Self-employed with stable income' },
          unemployed: { score: 0.2, description: 'Currently unemployed' }
        }
      },
      debt_to_income: {
        name: 'Debt-to-Income Ratio',
        weight: 0.2,
        description: 'Ratio of total debt to annual income',
        ranges: {
          excellent: { max: 0.2, score: 0.9 },
          good: { max: 0.3, score: 0.7 },
          fair: { max: 0.4, score: 0.5 },
          poor: { max: 1.0, score: 0.2 }
        }
      },
      loan_amount: {
        name: 'Loan Amount vs Income',
        weight: 0.15,
        description: 'Requested loan amount relative to annual income'
      },
      employment_history: {
        name: 'Employment History',
        weight: 0.1,
        description: 'Length and stability of employment history'
      }
    };
    
    res.status(200).json({
      success: true,
      data: { risk_factors: riskFactors }
    });
    
  } catch (error) {
    logger.error(`Get risk factors error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;