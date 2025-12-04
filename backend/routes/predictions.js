const express = require('express');
const router = express.Router();
const PredictionController = require('../controllers/predictionController');
const { body, query, param, validationResult } = require('express-validator');

// Get prediction for single patient
router.post('/predict', 
  [
    body('patient.age').isInt({ min: 15, max: 50 }).withMessage('Age must be between 15 and 50'),
    body('patient.marital_status').optional().isIn(['Single', 'Married', 'Divorced', 'Widowed']),
    body('investigation.hemoglobin').optional().isFloat({ min: 3, max: 20 }),
    body('lifestyle.smoking_habit').optional().isIn(['None', 'Occasional', 'Regular', 'Heavy'])
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    PredictionController.getPrediction(req, res);
  }
);

// Get batch predictions
router.post('/batch-predict', (req, res) => {
  PredictionController.getBatchPredictions(req, res);
});

// Get prediction history for patient
router.get('/history/:patientId',
  (req, res) => {
    PredictionController.getPredictionHistory(req, res);
  }
);

// Update prediction with actual outcome
router.put('/outcome/:predictionId',
  (req, res) => {
    PredictionController.updateOutcome(req, res);
  }
);

// Get model performance statistics
router.get('/performance', (req, res) => {
  PredictionController.getModelPerformance(req, res);
});

// Retrain model with latest data
router.post('/retrain', (req, res) => {
  PredictionController.retrainModel(req, res);
});

// Get risk factor analysis
router.get('/risk-analysis',
  (req, res) => {
    PredictionController.getRiskAnalysis(req, res);
  }
);

// Export prediction data
router.get('/export',
  (req, res) => {
    PredictionController.exportPredictions(req, res);
  }
);

// Get system status
router.get('/status', (req, res) => {
  PredictionController.getSystemStatus(req, res);
});

module.exports = router;