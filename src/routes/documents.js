const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, images, and documents are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

// Mock documents data
const mockDocuments = [
  {
    id: '1',
    application_id: '1',
    filename: 'identity_document.pdf',
    original_name: 'ID_Document.pdf',
    file_type: 'application/pdf',
    file_size: 1024000,
    document_type: 'identity',
    upload_path: '/uploads/mock-id-document.pdf',
    uploaded_at: new Date().toISOString()
  },
  {
    id: '2',
    application_id: '1',
    filename: 'income_statement.pdf',
    original_name: 'Income_Statement.pdf',
    file_type: 'application/pdf',
    file_size: 2048000,
    document_type: 'income',
    upload_path: '/uploads/mock-income-statement.pdf',
    uploaded_at: new Date().toISOString()
  }
];

// Upload document
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    const { application_id, document_type = 'other' } = req.body;
    
    if (!application_id) {
      return res.status(400).json({
        success: false,
        message: 'Application ID is required'
      });
    }
    
    const documentData = {
      id: uuidv4(),
      application_id,
      filename: req.file.filename,
      original_name: req.file.originalname,
      file_type: req.file.mimetype,
      file_size: req.file.size,
      document_type,
      upload_path: `/uploads/${req.file.filename}`,
      uploaded_at: new Date().toISOString()
    };
    
    // Try to save to database
    try {
      const result = await query(
        'INSERT INTO documents (id, application_id, filename, original_name, file_type, file_size, document_type, upload_path, uploaded_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
        [
          documentData.id,
          documentData.application_id,
          documentData.filename,
          documentData.original_name,
          documentData.file_type,
          documentData.file_size,
          documentData.document_type,
          documentData.upload_path,
          documentData.uploaded_at
        ]
      );
      
      if (result.rows.length > 0) {
        const savedDocument = result.rows[0];
        logger.info(`Document uploaded: ${savedDocument.filename}`);
        return res.status(201).json({
          success: true,
          message: 'Document uploaded successfully',
          data: { document: savedDocument }
        });
      }
    } catch (dbError) {
      logger.warn(`Database insert failed: ${dbError.message}`);
    }
    
    // Mock upload
    logger.info(`Mock document uploaded: ${documentData.filename}`);
    
    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully (mock mode)',
      data: { document: documentData }
    });
    
  } catch (error) {
    logger.error(`Document upload error: ${error.message}`);
    
    // Clean up uploaded file if there was an error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get documents for an application
router.get('/application/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    
    let documents = [];
    
    // Try to get from database first
    try {
      const result = await query(
        'SELECT * FROM documents WHERE application_id = $1 ORDER BY uploaded_at DESC',
        [applicationId]
      );
      
      if (result.rows.length > 0) {
        documents = result.rows;
      }
    } catch (dbError) {
      logger.warn(`Database query failed, using mock data: ${dbError.message}`);
    }
    
    // Fallback to mock data
    if (documents.length === 0) {
      documents = mockDocuments.filter(doc => doc.application_id === applicationId);
      logger.info('Using mock documents data');
    }
    
    res.status(200).json({
      success: true,
      data: { documents }
    });
    
  } catch (error) {
    logger.error(`Get documents error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Download document
router.get('/download/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    let document = null;
    const supabase = getSupabaseClient();
    
    // Try to get from database first
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select('*')
          .eq('id', id)
          .single();
        
        if (!error && data) {
          document = data;
        }
      } catch (dbError) {
        logger.warn(`Database query failed: ${dbError.message}`);
      }
    }
    
    // Fallback to mock data
    if (!document) {
      document = mockDocuments.find(doc => doc.id === id);
    }
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check if file exists
    const filePath = path.join(__dirname, '../..', document.upload_path);
    
    if (!fs.existsSync(filePath)) {
      // For mock documents, return a placeholder response
      if (mockDocuments.find(doc => doc.id === id)) {
        return res.status(200).json({
          success: false,
          message: 'Mock document - file not available for download',
          data: { document }
        });
      }
      
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }
    
    // Set appropriate headers
    res.setHeader('Content-Type', document.file_type);
    res.setHeader('Content-Disposition', `attachment; filename="${document.original_name}"`);
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
    
    logger.info(`Document downloaded: ${document.filename}`);
    
  } catch (error) {
    logger.error(`Document download error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete document
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    let document = null;
    const supabase = getSupabaseClient();
    
    // Try to get document info first
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select('*')
          .eq('id', id)
          .single();
        
        if (!error && data) {
          document = data;
          
          // Delete from database
          const { error: deleteError } = await supabase
            .from('documents')
            .delete()
            .eq('id', id);
          
          if (!deleteError) {
            // Delete physical file
            const filePath = path.join(__dirname, '../..', document.upload_path);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
            
            logger.info(`Document deleted: ${document.filename}`);
            return res.status(200).json({
              success: true,
              message: 'Document deleted successfully'
            });
          }
        }
      } catch (dbError) {
        logger.warn(`Database operation failed: ${dbError.message}`);
      }
    }
    
    // Mock deletion
    logger.info(`Mock document deletion: ${id}`);
    
    res.status(200).json({
      success: true,
      message: 'Document deleted successfully (mock mode)'
    });
    
  } catch (error) {
    logger.error(`Document deletion error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;