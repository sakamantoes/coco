const express = require('express');
const router = express.Router();
const PatientController = require('../controllers/patientController');
const { body, validationResult } = require('express-validator');

// Validation middleware
const validatePatient = [
  body('patient.age').isInt({ min: 15, max: 50 }).withMessage('Age must be between 15 and 50'),
  body('patient.marital_status').isIn(['Single', 'Married', 'Divorced', 'Widowed']),
  body('patient.educational_status').isIn(['None', 'Primary', 'Secondary', 'Tertiary']),
  body('patient.number_of_fetuses').optional().isInt({ min: 1, max: 4 }),
  body('investigation.hemoglobin').optional().isFloat({ min: 3, max: 20 }),
  body('investigation.creatinine_level').optional().isFloat({ min: 0.1, max: 10 }),
  body('lifestyle.smoking_habit').optional().isIn(['None', 'Occasional', 'Regular', 'Heavy']),
  body('lifestyle.alcohol_intake').optional().isIn(['None', 'Occasional', 'Regular', 'Heavy'])
];

// Create new patient route
router.post('/', validatePatient, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  PatientController.createPatient(req, res);
});

// Get all patients route
router.get('/', (req, res) => {
  PatientController.getAllPatients(req, res);
});

// Get statistics route
router.get('/stats', (req, res) => {
  PatientController.getStatistics(req, res);
});

// Get patient by ID route
router.get('/:id', (req, res) => {
  PatientController.getPatientById(req, res);
});

// Update patient outcome route
router.put('/:id/outcome', (req, res) => {
  PatientController.updateOutcome(req, res);
});

// Delete a single patient by ID
router.delete('/:id', (req, res) => {
  PatientController.deletePatient(req, res);
});

// Delete multiple patients
router.delete('/batch/delete', 
  body('patientIds').isArray().withMessage('patientIds must be an array'),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    PatientController.deleteMultiplePatients(req, res);
  }
);

// Delete all patients (requires confirmation)
router.delete('/all/delete',
  body('confirm').equals('YES_DELETE_ALL').withMessage('Confirmation required'),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    PatientController.deleteAllPatients(req, res);
  }
);

// Soft delete (archive) a patient
router.patch('/:id/soft-delete',
  body('reason').optional().isString(),
  (req, res) => {
    PatientController.softDeletePatient(req, res);
  }
);

// Restore soft-deleted patient
router.patch('/:id/restore', (req, res) => {
  PatientController.restorePatient(req, res);
});

// Get deleted patients
router.get('/deleted', (req, res) => {
  PatientController.getDeletedPatients(req, res);
});

// Add this line after your other routes
router.delete('/clear', (req, res)=>{PatientController.clearDatabase(req,res)});

module.exports = router;

