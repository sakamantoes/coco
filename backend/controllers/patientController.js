const { CSPatientRecord, PreopInvestigation, LifestyleFactor, SurgicalOutcome } = require('../models');
const axios = require('axios');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');

class PatientController {
  // Create new patient record
  static async createPatient(req, res) {
    let transaction;
    
    try {
      console.log('Received patient data:', JSON.stringify(req.body, null, 2));
      
      transaction = await sequelize.transaction();
      
      // Extract ONLY the fields that belong to the patient table
      // DO NOT include patient_id - let the database auto-increment
      const patientData = {
        age: req.body.patient?.age,
        marital_status: req.body.patient?.marital_status,
        educational_status: req.body.patient?.educational_status,
        tribe: req.body.patient?.tribe || null,
        occupation: req.body.patient?.occupation,
        number_of_fetuses: req.body.patient?.number_of_fetuses || 1
      };
      
      console.log('Creating patient with data (no ID):', patientData);
      
      // Create patient record - explicitly exclude patient_id
      const patient = await CSPatientRecord.create(patientData, { 
        transaction,
        fields: ['age', 'marital_status', 'educational_status', 'tribe', 'occupation', 'number_of_fetuses']
      });
      
      console.log('Patient created successfully with auto ID:', patient.patient_id);
      
      // Create investigation record
      if (req.body.investigation) {
        const investigationData = {
          patient_id: patient.patient_id,
          hemoglobin: req.body.investigation.hemoglobin || null,
          wbc_count: req.body.investigation.wbc_count || null,
          platelet_count: req.body.investigation.platelet_count || null,
          creatinine_level: req.body.investigation.creatinine_level || null,
          hiv_status: req.body.investigation.hiv_status || 'Unknown',
          hepatitis_b_status: req.body.investigation.hepatitis_b_status || 'Unknown',
          has_diabetes: req.body.investigation.has_diabetes || false,
          has_hypertension: req.body.investigation.has_hypertension || false,
          has_asthma: req.body.investigation.has_asthma || false,
          has_sickle_cell: req.body.investigation.has_sickle_cell || false
        };
        
        console.log('Creating investigation with patient_id:', patient.patient_id);
        await PreopInvestigation.create(investigationData, { transaction });
      }
      
      // Create lifestyle record
      if (req.body.lifestyle) {
        const lifestyleData = {
          patient_id: patient.patient_id,
          smoking_habit: req.body.lifestyle.smoking_habit || 'None',
          alcohol_intake: req.body.lifestyle.alcohol_intake || 'None',
          exercise_level: req.body.lifestyle.exercise_level || 'Sedentary',
          diet_type: req.body.lifestyle.diet_type || 'Balanced',
          labor_type: req.body.lifestyle.labor_type || 'Sedentary'
        };
        
        console.log('Creating lifestyle with patient_id:', patient.patient_id);
        await LifestyleFactor.create(lifestyleData, { transaction });
      }
      
      // Get prediction (simplified for now)
      const prediction = PatientController.getFallbackPrediction(req.body);
      console.log('Generated prediction:', prediction);
      
      // Create outcome prediction record
      const outcomeData = {
        patient_id: patient.patient_id,
        length_of_stay: prediction.length_of_stay || 3,
        ssi_status: prediction.ssi_risk > 0.3 ? 'Yes' : 'No',
        pph_risk_score: Math.round(prediction.pph_risk * 100)
      };
      
      console.log('Creating outcome with patient_id:', patient.patient_id);
      await SurgicalOutcome.create(outcomeData, { transaction });
      
      await transaction.commit();
      
      // Return success response
      res.status(201).json({
        success: true,
        data: {
          patient: {
            patient_id: patient.patient_id,
            ...patientData
          },
          prediction: prediction
        }
      });
      
    } catch (error) {
      if (transaction) await transaction.rollback();
      console.error('Error creating patient:', error);
      console.error('Error details:', error.name, error.message);
      
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({
          success: false,
          error: 'Database ID conflict. Please try again.',
          details: 'Duplicate primary key detected'
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to create patient record',
        details: error.message
      });
    }
  }
  
  // Fallback prediction method
  static getFallbackPrediction(patientData) {
    const patient = patientData.patient || {};
    const investigation = patientData.investigation || {};
    const lifestyle = patientData.lifestyle || {};
    
    // Simple risk calculation
    let ssiRisk = 0.15;
    let pphRisk = 0.10;
    let lengthOfStay = 3;
    const riskFactors = [];
    const recommendations = [];
    
    // Age factor
    if (patient.age > 35) {
      ssiRisk += 0.10;
      pphRisk += 0.08;
      lengthOfStay += 1;
      riskFactors.push({
        factor: 'Advanced Maternal Age',
        details: `Age ${patient.age} years (>35 years)`,
        impact: 'Increases SSI and PPH risk'
      });
    }
    
    if (patient.age > 40) {
      ssiRisk += 0.05;
      pphRisk += 0.10;
      riskFactors.push({
        factor: 'Advanced Maternal Age (>40)',
        details: `Age ${patient.age} years`,
        impact: 'Significantly increases risks'
      });
    }
    
    // Anemia factor
    if (investigation.hemoglobin && investigation.hemoglobin < 10) {
      ssiRisk += 0.15;
      pphRisk += 0.12;
      lengthOfStay += 1;
      riskFactors.push({
        factor: 'Anemia',
        details: `Hemoglobin: ${investigation.hemoglobin} g/dL (<10 g/dL)`,
        impact: 'Significantly increases SSI and PPH risk'
      });
      recommendations.push({
        type: 'Therapeutic',
        action: 'Consider iron supplementation',
        priority: 'Medium',
        timing: 'Pre-operative'
      });
    } else if (investigation.hemoglobin && investigation.hemoglobin < 11) {
      ssiRisk += 0.05;
      riskFactors.push({
        factor: 'Mild Anemia',
        details: `Hemoglobin: ${investigation.hemoglobin} g/dL (10-11 g/dL)`,
        impact: 'Moderate risk increase'
      });
    }
    
    // HIV factor
    if (investigation.hiv_status === 'Positive') {
      ssiRisk += 0.20;
      lengthOfStay += 2;
      riskFactors.push({
        factor: 'HIV Positive',
        details: 'Immunocompromised status',
        impact: 'Increases infection risk'
      });
      recommendations.push({
        type: 'Preventive',
        action: 'Administer prophylactic antibiotics',
        priority: 'High',
        timing: 'Pre-operative'
      });
    }
    
    // Multiple fetuses
    if (patient.number_of_fetuses > 1) {
      pphRisk += 0.15 * (patient.number_of_fetuses - 1);
      lengthOfStay += (patient.number_of_fetuses - 1);
      riskFactors.push({
        factor: 'Multiple Pregnancy',
        details: `${patient.number_of_fetuses} fetuses`,
        impact: 'Increases PPH risk'
      });
    }
    
    // Smoking factor
    if (lifestyle.smoking_habit && lifestyle.smoking_habit !== 'None') {
      ssiRisk += lifestyle.smoking_habit === 'Heavy' ? 0.15 : 
                 lifestyle.smoking_habit === 'Regular' ? 0.10 : 0.05;
      riskFactors.push({
        factor: 'Smoking',
        details: `Smoking habit: ${lifestyle.smoking_habit}`,
        impact: 'Delays wound healing'
      });
    }
    
    // Diabetes
    if (investigation.has_diabetes) {
      ssiRisk += 0.25;
      pphRisk += 0.10;
      lengthOfStay += 2;
      riskFactors.push({
        factor: 'Diabetes',
        details: 'Diabetes mellitus',
        impact: 'Increases infection and complication risks'
      });
    }
    
    // Hypertension
    if (investigation.has_hypertension) {
      pphRisk += 0.20;
      riskFactors.push({
        factor: 'Hypertension',
        details: 'High blood pressure',
        impact: 'Increases PPH risk'
      });
    }
    
    // Cap risks
    ssiRisk = Math.min(Math.max(ssiRisk, 0.05), 0.95);
    pphRisk = Math.min(Math.max(pphRisk, 0.05), 0.95);
    lengthOfStay = Math.max(Math.round(lengthOfStay), 1);
    
    // Always add monitoring recommendation
    recommendations.push({
      type: 'Monitoring',
      action: 'Close post-operative monitoring',
      priority: 'Standard',
      timing: 'Post-operative'
    });
    
    // Add extended stay recommendation if needed
    if (lengthOfStay > 5) {
      recommendations.push({
        type: 'Resource Planning',
        action: `Plan for extended stay (${lengthOfStay} days)`,
        priority: 'Medium',
        timing: 'Admission planning'
      });
    }
    
    return {
      ssi_risk: parseFloat(ssiRisk.toFixed(3)),
      pph_risk: parseFloat(pphRisk.toFixed(3)),
      length_of_stay: lengthOfStay,
      risk_factors: riskFactors.slice(0, 5),
      recommendations: recommendations,
      timestamp: new Date().toISOString()
    };
  }
  
  // Get all patients
  static async getAllPatients(req, res) {
    try {
      const patients = await CSPatientRecord.findAll({
        include: [
          { model: PreopInvestigation },
          { model: LifestyleFactor },
          { model: SurgicalOutcome }
        ],
        order: [['created_at', 'DESC']]
      });
      
      res.json({
        success: true,
        count: patients.length,
        data: patients
      });
    } catch (error) {
      console.error('Error fetching patients:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch patients'
      });
    }
  }
  
  // Get patient by ID
  static async getPatientById(req, res) {
    try {
      const patient = await CSPatientRecord.findByPk(req.params.id, {
        include: [
          { model: PreopInvestigation },
          { model: LifestyleFactor },
          { model: SurgicalOutcome }
        ]
      });
      
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: 'Patient not found'
        });
      }
      
      res.json({
        success: true,
        data: patient
      });
    } catch (error) {
      console.error('Error fetching patient:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch patient'
      });
    }
  }
  
  // Update patient outcome with actual data
  static async updateOutcome(req, res) {
    try {
      const { actual_ssi, actual_pph, length_of_stay } = req.body;
      
      const outcome = await SurgicalOutcome.findOne({
        where: { patient_id: req.params.id }
      });
      
      if (!outcome) {
        return res.status(404).json({
          success: false,
          error: 'Outcome record not found'
        });
      }
      
      outcome.actual_ssi = actual_ssi || outcome.actual_ssi;
      outcome.actual_pph = actual_pph || outcome.actual_pph;
      outcome.length_of_stay = length_of_stay || outcome.length_of_stay;
      
      await outcome.save();
      
      res.json({
        success: true,
        data: outcome
      });
    } catch (error) {
      console.error('Error updating outcome:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update outcome'
      });
    }
  }
  
  // Get statistics
  static async getStatistics(req, res) {
    try {
      const totalPatients = await CSPatientRecord.count();
      const totalOutcomes = await SurgicalOutcome.count();
      
      const ssiStats = await SurgicalOutcome.findAll({
        attributes: [
          'ssi_status',
          [sequelize.fn('COUNT', sequelize.col('ssi_status')), 'count']
        ],
        group: ['ssi_status']
      });
      
      const avgStay = await SurgicalOutcome.findOne({
        attributes: [
          [sequelize.fn('AVG', sequelize.col('length_of_stay')), 'avg_stay']
        ]
      });
      
      res.json({
        success: true,
        data: {
          totalPatients,
          totalOutcomes,
          ssiStats,
          avgStay: avgStay?.dataValues?.avg_stay || 0
        }
      });
    } catch (error) {
      console.error('Error fetching statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch statistics'
      });
    }
  }

    // Delete a single patient by ID
  static async deletePatient(req, res) {
    let transaction;
    
    try {
      const patientId = req.params.id;
      console.log('Attempting to delete patient ID:', patientId);
      
      transaction = await sequelize.transaction();
      
      // First check if patient exists
      const patient = await CSPatientRecord.findByPk(patientId, { transaction });
      
      if (!patient) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          error: 'Patient not found'
        });
      }
      
      console.log('Found patient. Deleting related records...');
      
      // Delete related records (cascade should handle this, but we'll do it manually for safety)
      await SurgicalOutcome.destroy({
        where: { patient_id: patientId },
        transaction
      });
      
      await PreopInvestigation.destroy({
        where: { patient_id: patientId },
        transaction
      });
      
      await LifestyleFactor.destroy({
        where: { patient_id: patientId },
        transaction
      });
      
      // Finally delete the patient
      await patient.destroy({ transaction });
      
      await transaction.commit();
      
      console.log('Patient deleted successfully:', patientId);
      
      res.json({
        success: true,
        message: 'Patient record deleted successfully',
        deleted_patient_id: patientId
      });
      
    } catch (error) {
      if (transaction) await transaction.rollback();
      console.error('Error deleting patient:', error);
      
      res.status(500).json({
        success: false,
        error: 'Failed to delete patient record',
        details: error.message
      });
    }
  }

  // Delete multiple patients by IDs
  static async deleteMultiplePatients(req, res) {
    let transaction;
    
    try {
      const { patientIds } = req.body;
      
      if (!patientIds || !Array.isArray(patientIds) || patientIds.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Please provide an array of patient IDs to delete'
        });
      }
      
      console.log('Attempting to delete patient IDs:', patientIds);
      
      transaction = await sequelize.transaction();
      
      // Check if all patients exist
      const patients = await CSPatientRecord.findAll({
        where: { patient_id: { [Op.in]: patientIds } },
        transaction
      });
      
      const foundIds = patients.map(p => p.patient_id);
      const missingIds = patientIds.filter(id => !foundIds.includes(id));
      
      if (missingIds.length > 0) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          error: 'Some patients not found',
          missing_ids: missingIds
        });
      }
      
      // Delete related records
      await SurgicalOutcome.destroy({
        where: { patient_id: { [Op.in]: patientIds } },
        transaction
      });
      
      await PreopInvestigation.destroy({
        where: { patient_id: { [Op.in]: patientIds } },
        transaction
      });
      
      await LifestyleFactor.destroy({
        where: { patient_id: { [Op.in]: patientIds } },
        transaction
      });
      
      // Delete patients
      await CSPatientRecord.destroy({
        where: { patient_id: { [Op.in]: patientIds } },
        transaction
      });
      
      await transaction.commit();
      
      console.log('Patients deleted successfully:', patientIds);
      
      res.json({
        success: true,
        message: `${patientIds.length} patient(s) deleted successfully`,
        deleted_patient_ids: patientIds
      });
      
    } catch (error) {
      if (transaction) await transaction.rollback();
      console.error('Error deleting multiple patients:', error);
      
      res.status(500).json({
        success: false,
        error: 'Failed to delete patients',
        details: error.message
      });
    }
  }

  // Delete all patients (with confirmation)
  static async deleteAllPatients(req, res) {
    let transaction;
    
    try {
      const { confirm } = req.body;
      
      if (!confirm || confirm !== 'YES_DELETE_ALL') {
        return res.status(400).json({
          success: false,
          error: 'Confirmation required. Send confirm: "YES_DELETE_ALL" in request body'
        });
      }
      
      console.log('Attempting to delete ALL patients...');
      
      transaction = await sequelize.transaction();
      
      // Get count before deletion
      const patientCount = await CSPatientRecord.count({ transaction });
      
      if (patientCount === 0) {
        await transaction.rollback();
        return res.json({
          success: true,
          message: 'No patients to delete',
          deleted_count: 0
        });
      }
      
      // Delete all related records first
      await SurgicalOutcome.destroy({
        where: {},
        truncate: false,
        transaction
      });
      
      await PreopInvestigation.destroy({
        where: {},
        truncate: false,
        transaction
      });
      
      await LifestyleFactor.destroy({
        where: {},
        truncate: false,
        transaction
      });
      
      // Delete all patients
      await CSPatientRecord.destroy({
        where: {},
        truncate: false,
        transaction
      });
      
      await transaction.commit();
      
      console.log(`All patients (${patientCount}) deleted successfully`);
      
      // Reset auto-increment counters
      try {
        await sequelize.query('ALTER TABLE cs_patient_records AUTO_INCREMENT = 1');
        await sequelize.query('ALTER TABLE preop_investigations AUTO_INCREMENT = 1');
        await sequelize.query('ALTER TABLE lifestyle_factors AUTO_INCREMENT = 1');
        await sequelize.query('ALTER TABLE surgical_outcomes AUTO_INCREMENT = 1');
        console.log('Auto-increment counters reset');
      } catch (resetError) {
        console.warn('Could not reset auto-increment counters:', resetError.message);
      }
      
      res.json({
        success: true,
        message: `All ${patientCount} patient(s) deleted successfully`,
        deleted_count: patientCount
      });
      
    } catch (error) {
      if (transaction) await transaction.rollback();
      console.error('Error deleting all patients:', error);
      
      res.status(500).json({
        success: false,
        error: 'Failed to delete all patients',
        details: error.message
      });
    }
  }

  // Soft delete (archive) a patient
  static async softDeletePatient(req, res) {
    try {
      const patientId = req.params.id;
      const { reason } = req.body;
      
      console.log('Soft deleting patient ID:', patientId, 'Reason:', reason);
      
      const patient = await CSPatientRecord.findByPk(patientId);
      
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: 'Patient not found'
        });
      }
      
      // Add deleted flag and metadata
      await patient.update({
        is_deleted: true,
        deleted_at: new Date(),
        delete_reason: reason || 'User requested deletion'
      });
      
      console.log('Patient soft deleted:', patientId);
      
      res.json({
        success: true,
        message: 'Patient archived successfully',
        archived_patient_id: patientId,
        deleted_at: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('Error soft deleting patient:', error);
      
      res.status(500).json({
        success: false,
        error: 'Failed to archive patient',
        details: error.message
      });
    }
  }

  // Restore soft-deleted patient
  static async restorePatient(req, res) {
    try {
      const patientId = req.params.id;
      
      console.log('Restoring patient ID:', patientId);
      
      const patient = await CSPatientRecord.findByPk(patientId);
      
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: 'Patient not found'
        });
      }
      
      if (!patient.is_deleted) {
        return res.json({
          success: true,
          message: 'Patient is not deleted',
          patient_id: patientId
        });
      }
      
      await patient.update({
        is_deleted: false,
        deleted_at: null,
        delete_reason: null
      });
      
      console.log('Patient restored:', patientId);
      
      res.json({
        success: true,
        message: 'Patient restored successfully',
        restored_patient_id: patientId
      });
      
    } catch (error) {
      console.error('Error restoring patient:', error);
      
      res.status(500).json({
        success: false,
        error: 'Failed to restore patient',
        details: error.message
      });
    }
  }

  // Get deleted patients
  static async getDeletedPatients(req, res) {
    try {
      const patients = await CSPatientRecord.findAll({
        where: { is_deleted: true },
        include: [
          { model: PreopInvestigation },
          { model: LifestyleFactor },
          { model: SurgicalOutcome }
        ],
        order: [['deleted_at', 'DESC']]
      });
      
      res.json({
        success: true,
        count: patients.length,
        data: patients
      });
      
    } catch (error) {
      console.error('Error fetching deleted patients:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch deleted patients'
      });
    }
  }

  // Add this method to the PatientController class
static async clearDatabase(req, res) {
  let transaction;
  
  try {
    console.log('Clearing all database data...');
    
    transaction = await sequelize.transaction();
    
    // Delete in reverse order due to foreign key constraints
    await SurgicalOutcome.destroy({
      where: {},
      truncate: false,
      transaction
    });
    
    await PreopInvestigation.destroy({
      where: {},
      truncate: false,
      transaction
    });
    
    await LifestyleFactor.destroy({
      where: {},
      truncate: false,
      transaction
    });
    
    await CSPatientRecord.destroy({
      where: {},
      truncate: false,
      transaction
    });
    
    await transaction.commit();
    
    // Reset auto-increment counters
    await sequelize.query('ALTER TABLE cs_patient_records AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE preop_investigations AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE lifestyle_factors AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE surgical_outcomes AUTO_INCREMENT = 1');
    
    console.log('Database cleared and auto-increment reset');
    
    res.json({
      success: true,
      message: 'Database cleared successfully. Auto-increment counters reset.'
    });
    
  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error('Error clearing database:', error);
    
    res.status(500).json({
      success: false,
      error: 'Failed to clear database',
      details: error.message
    });
  }
}
}

module.exports = PatientController;