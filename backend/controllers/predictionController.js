const { CSPatientRecord, PreopInvestigation, LifestyleFactor, SurgicalOutcome } = require('../models');
const axios = require('axios');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize'); // ADD THIS IMPORT

class PredictionController {
  /**
   * Get prediction for a single patient
   */
  static async getPrediction(req, res) {
    try {
      const patientData = req.body;

      // Validate required fields
      if (!patientData.patient || !patientData.patient.age) {
        return res.status(400).json({
          success: false,
          error: 'Patient data with age is required'
        });
      }

      // Call ML API for prediction
      let prediction;
      try {
        const mlResponse = await axios.post(
          process.env.ML_API_URL || 'http://localhost:5000/predict',
          patientData,
          { timeout: 10000 } // 10 second timeout
        );
        prediction = mlResponse.data;
      } catch (mlError) {
        console.error('ML API error:', mlError.message);
        
        // Use fallback prediction logic if ML API fails
        prediction = PredictionController.getFallbackPrediction(patientData);
        
        console.log('Using fallback prediction:', prediction);
      }

      // Store prediction in database if patient_id is provided
      if (patientData.patient_id) {
        await SurgicalOutcome.create({
          patient_id: patientData.patient_id,
          length_of_stay: prediction.length_of_stay || 3,
          ssi_status: prediction.ssi_prediction === 'High' ? 'Yes' : 'No',
          pph_risk_score: Math.round((prediction.pph_risk || 0.1) * 100)
        });
      }

      res.json({
        success: true,
        data: {
          prediction: {
            ssi_risk: prediction.ssi_risk || 0.15,
            ssi_prediction: prediction.ssi_prediction || 'Low',
            ssi_probability: prediction.ssi_probability || 15,
            pph_risk: prediction.pph_risk || 0.10,
            pph_prediction: prediction.pph_prediction || 'Low',
            pph_probability: prediction.pph_probability || 10,
            length_of_stay: prediction.length_of_stay || 3,
            los_category: prediction.los_category || 'Short (<3 days)',
            risk_factors: prediction.risk_factors || [],
            recommendations: prediction.recommendations || [],
            timestamp: new Date().toISOString()
          }
        }
      });

    } catch (error) {
      console.error('Prediction error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate prediction'
      });
    }
  }

  /**
   * Get batch predictions for multiple patients
   */
  static async getBatchPredictions(req, res) {
    try {
      const patientsData = req.body;

      if (!Array.isArray(patientsData)) {
        return res.status(400).json({
          success: false,
          error: 'Expected an array of patient data'
        });
      }

      const predictions = [];
      const errors = [];

      // Process each patient sequentially
      for (let i = 0; i < patientsData.length; i++) {
        try {
          const patientData = patientsData[i];
          
          let prediction;
          try {
            const mlResponse = await axios.post(
              process.env.ML_API_URL || 'http://localhost:5000/predict',
              patientData,
              { timeout: 5000 }
            );
            prediction = mlResponse.data;
          } catch (mlError) {
            console.error(`ML API error for patient ${i}:`, mlError.message);
            prediction = PredictionController.getFallbackPrediction(patientData);
          }

          predictions.push({
            patient_index: i,
            patient_id: patientData.patient_id || `patient_${i}`,
            prediction: {
              ssi_risk: prediction.ssi_risk || 0.15,
              pph_risk: prediction.pph_risk || 0.10,
              length_of_stay: prediction.length_of_stay || 3,
              risk_factors: prediction.risk_factors || [],
              success: true
            }
          });

        } catch (error) {
          errors.push({
            patient_index: i,
            error: error.message
          });
        }
      }

      res.json({
        success: true,
        data: {
          total_patients: patientsData.length,
          successful_predictions: predictions.length,
          failed_predictions: errors.length,
          predictions: predictions,
          errors: errors.length > 0 ? errors : undefined
        }
      });

    } catch (error) {
      console.error('Batch prediction error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate batch predictions'
      });
    }
  }

  /**
   * Get prediction history for a specific patient
   */
  static async getPredictionHistory(req, res) {
    try {
      const { patientId } = req.params;
      const { limit = 10 } = req.query;

      // Check if patient exists
      const patient = await CSPatientRecord.findByPk(patientId);
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: 'Patient not found'
        });
      }

      // Get prediction history
      const history = await SurgicalOutcome.findAll({
        where: { patient_id: patientId },
        include: [{
          model: CSPatientRecord,
          attributes: ['age', 'occupation', 'number_of_fetuses']
        }],
        order: [['created_at', 'DESC']],
        limit: parseInt(limit)
      });

      // Calculate statistics
      const stats = {
        total_predictions: history.length,
        avg_length_of_stay: 0,
        ssi_rate: 0,
        pph_rate: 0
      };

      if (history.length > 0) {
        const totalStay = history.reduce((sum, record) => sum + (record.length_of_stay || 0), 0);
        const ssiCount = history.filter(record => record.ssi_status === 'Yes').length;
        const pphCount = history.filter(record => record.pph_risk_score > 50).length;

        stats.avg_length_of_stay = (totalStay / history.length).toFixed(1);
        stats.ssi_rate = ((ssiCount / history.length) * 100).toFixed(1);
        stats.pph_rate = ((pphCount / history.length) * 100).toFixed(1);
      }

      res.json({
        success: true,
        data: {
          patient: {
            id: patient.patient_id,
            age: patient.age,
            occupation: patient.occupation,
            fetuses: patient.number_of_fetuses
          },
          history: history.map(record => ({
            prediction_id: record.id,
            date: record.created_at,
            length_of_stay: record.length_of_stay,
            ssi_prediction: record.ssi_status,
            pph_risk_score: record.pph_risk_score,
            actual_ssi: record.actual_ssi,
            actual_pph: record.actual_pph
          })),
          statistics: stats
        }
      });

    } catch (error) {
      console.error('Prediction history error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch prediction history'
      });
    }
  }

  /**
   * Update prediction with actual outcome
   */
  static async updateOutcome(req, res) {
    try {
      const { predictionId } = req.params;
      const { actual_ssi, actual_pph, actual_length_of_stay } = req.body;

      // Find prediction record
      const prediction = await SurgicalOutcome.findByPk(predictionId);
      if (!prediction) {
        return res.status(404).json({
          success: false,
          error: 'Prediction not found'
        });
      }

      // Update with actual outcomes
      if (actual_ssi !== undefined) prediction.actual_ssi = actual_ssi;
      if (actual_pph !== undefined) prediction.actual_pph = actual_pph;
      if (actual_length_of_stay !== undefined) {
        prediction.length_of_stay = actual_length_of_stay;
      }

      await prediction.save();

      res.json({
        success: true,
        data: {
          message: 'Outcome updated successfully',
          prediction: {
            id: prediction.id,
            patient_id: prediction.patient_id,
            predicted_los: prediction.length_of_stay,
            actual_ssi: prediction.actual_ssi,
            actual_pph: prediction.actual_pph
          }
        }
      });

    } catch (error) {
      console.error('Update outcome error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update outcome'
      });
    }
  }

  /**
   * Get model performance statistics
   */
  static async getModelPerformance(req, res) {
    try {
      // Get all outcomes with actual data
      const outcomes = await SurgicalOutcome.findAll({
        where: {
          actual_ssi: { [Op.ne]: null }, // FIXED: Changed from Op.not to Op.ne
          actual_pph: { [Op.ne]: null }  // FIXED: Changed from Op.not to Op.ne
        }
      });

      let stats = {
        total_outcomes: outcomes.length,
        ssi_predictions: { correct: 0, incorrect: 0 },
        pph_predictions: { correct: 0, incorrect: 0 },
        los_predictions: { average_error: 0 }
      };

      if (outcomes.length > 0) {
        // Calculate SSI prediction accuracy
        outcomes.forEach(outcome => {
          const predictedSSI = outcome.ssi_status === 'Yes';
          const actualSSI = outcome.actual_ssi === 'Yes';
          
          if (predictedSSI === actualSSI) {
            stats.ssi_predictions.correct++;
          } else {
            stats.ssi_predictions.incorrect++;
          }
        });

        // Calculate PPH prediction accuracy
        outcomes.forEach(outcome => {
          const predictedHighPPH = outcome.pph_risk_score > 50;
          const actualHighPPH = outcome.actual_pph === 'Yes';
          
          if (predictedHighPPH === actualHighPPH) {
            stats.pph_predictions.correct++;
          } else {
            stats.pph_predictions.incorrect++;
          }
        });

        // Calculate LOS prediction accuracy
        const losErrors = outcomes
          .filter(o => o.length_of_stay && o.length_of_stay > 0)
          .map(o => Math.abs(o.length_of_stay - (o.length_of_stay || 0)));
        
        if (losErrors.length > 0) {
          stats.los_predictions.average_error = 
            (losErrors.reduce((a, b) => a + b, 0) / losErrors.length).toFixed(2);
        }

        // Calculate percentages
        stats.ssi_accuracy = outcomes.length > 0 ? 
          ((stats.ssi_predictions.correct / outcomes.length) * 100).toFixed(1) : '0.0';
        stats.pph_accuracy = outcomes.length > 0 ? 
          ((stats.pph_predictions.correct / outcomes.length) * 100).toFixed(1) : '0.0';
      }

      // Get ML API health
      let mlHealth = 'unknown';
      try {
        const healthResponse = await axios.get(
          `${process.env.ML_API_URL || 'http://localhost:5000'}/health`,
          { timeout: 3000 }
        );
        mlHealth = healthResponse.data.status || 'unknown';
      } catch (error) {
        mlHealth = 'unavailable';
      }

      stats.ml_api_status = mlHealth;
      stats.last_updated = new Date().toISOString();

      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      console.error('Model performance error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch model performance data'
      });
    }
  }

  /**
   * Retrain model with latest data
   */
  static async retrainModel(req, res) {
    try {
      // Get all patient data with outcomes
      const patients = await CSPatientRecord.findAll({
        include: [
          { model: PreopInvestigation },
          { model: LifestyleFactor },
          { model: SurgicalOutcome }
        ],
        where: {
          '$SurgicalOutcome.actual_ssi$': { [Op.ne]: null }, // FIXED
          '$SurgicalOutcome.actual_pph$': { [Op.ne]: null }  // FIXED
        },
        limit: 1000 // Limit for training
      });

      if (patients.length < 50) {
        return res.status(400).json({
          success: false,
          error: 'Insufficient data for retraining (minimum 50 records required)'
        });
      }

      // Prepare training data
      const trainingData = patients.map(patient => {
        const investigation = patient.PreopInvestigation || {};
        const lifestyle = patient.LifestyleFactor || {};
        const outcome = patient.SurgicalOutcome || {};

        return {
          patient: {
            age: patient.age,
            marital_status: patient.marital_status,
            educational_status: patient.educational_status,
            occupation: patient.occupation,
            number_of_fetuses: patient.number_of_fetuses
          },
          investigation: {
            hemoglobin: investigation.hemoglobin,
            wbc_count: investigation.wbc_count,
            platelet_count: investigation.platelet_count,
            creatinine_level: investigation.creatinine_level,
            hiv_status: investigation.hiv_status,
            hepatitis_b_status: investigation.hepatitis_b_status,
            has_diabetes: investigation.has_diabetes || false,
            has_hypertension: investigation.has_hypertension || false
          },
          lifestyle: {
            smoking_habit: lifestyle.smoking_habit,
            alcohol_intake: lifestyle.alcohol_intake,
            exercise_level: lifestyle.exercise_level,
            diet_type: lifestyle.diet_type,
            labor_type: lifestyle.labor_type
          },
          outcome: {
            actual_ssi: outcome.actual_ssi === 'Yes',
            actual_pph: outcome.actual_pph === 'Yes',
            actual_length_of_stay: outcome.length_of_stay
          }
        };
      });

      // Call ML API to retrain
      let retrainResponse;
      try {
        retrainResponse = await axios.post(
          `${process.env.ML_API_URL || 'http://localhost:5000'}/train`,
          { data: trainingData },
          { timeout: 60000 } // 1 minute timeout for training
        );
      } catch (mlError) {
        console.error('ML retraining error:', mlError.message);
        return res.status(500).json({
          success: false,
          error: 'ML service unavailable for retraining'
        });
      }

      res.json({
        success: true,
        data: {
          message: 'Model retraining initiated',
          records_used: trainingData.length,
          retraining_result: retrainResponse.data,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('Retrain model error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrain model'
      });
    }
  }

  /**
   * Get risk factor analysis for all patients
   */
  static async getRiskAnalysis(req, res) {
    try {
      const { days = 30 } = req.query;
      const dateThreshold = new Date();
      dateThreshold.setDate(dateThreshold.getDate() - days);

      // Get recent predictions
      const recentOutcomes = await SurgicalOutcome.findAll({
        where: {
          created_at: { [Op.gte]: dateThreshold } // FIXED
        },
        include: [{
          model: CSPatientRecord,
          include: [
            { model: PreopInvestigation },
            { model: LifestyleFactor }
          ]
        }]
      });

      // Analyze risk factors
      const riskFactors = {
        high_ssi_risk: [],
        high_pph_risk: [],
        common_factors: {}
      };

      recentOutcomes.forEach(outcome => {
        const patient = outcome.CSPatientRecord;
        const investigation = patient?.PreopInvestigation;
        const lifestyle = patient?.LifestyleFactor;

        if (outcome.ssi_status === 'Yes') {
          // Analyze factors for high SSI risk
          const factors = [];
          
          if (patient?.age > 35) factors.push('Age > 35');
          if (investigation?.hemoglobin < 10) factors.push('Anemia (Hb < 10)');
          if (investigation?.hiv_status === 'Positive') factors.push('HIV Positive');
          if (lifestyle?.smoking_habit !== 'None') factors.push('Smoking');
          
          riskFactors.high_ssi_risk.push({
            patient_id: patient?.patient_id,
            age: patient?.age,
            factors: factors
          });
        }

        if (outcome.pph_risk_score > 50) {
          // Analyze factors for high PPH risk
          const factors = [];
          
          if (patient?.age > 40) factors.push('Age > 40');
          if (investigation?.hemoglobin < 10) factors.push('Severe Anemia');
          if (patient?.number_of_fetuses > 1) factors.push('Multiple Pregnancy');
          
          riskFactors.high_pph_risk.push({
            patient_id: patient?.patient_id,
            age: patient?.age,
            pph_score: outcome.pph_risk_score,
            factors: factors
          });
        }

        // Count common factors
        const allFactors = [
          patient?.age > 35 ? 'Advanced Age' : null,
          investigation?.hemoglobin < 11 ? 'Mild Anemia' : null,
          investigation?.hemoglobin < 10 ? 'Severe Anemia' : null,
          lifestyle?.smoking_habit !== 'None' ? 'Smoking' : null,
          lifestyle?.alcohol_intake !== 'None' ? 'Alcohol' : null
        ].filter(f => f);

        allFactors.forEach(factor => {
          riskFactors.common_factors[factor] = (riskFactors.common_factors[factor] || 0) + 1;
        });
      });

      // Sort common factors
      const sortedFactors = Object.entries(riskFactors.common_factors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([factor, count]) => ({ factor, count }));

      res.json({
        success: true,
        data: {
          analysis_period: `${days} days`,
          total_predictions: recentOutcomes.length,
          high_ssi_cases: riskFactors.high_ssi_risk.length,
          high_pph_cases: riskFactors.high_pph_risk.length,
          top_risk_factors: sortedFactors,
          high_risk_patients: {
            ssi: riskFactors.high_ssi_risk.slice(0, 10),
            pph: riskFactors.high_pph_risk.slice(0, 10)
          },
          summary: {
            most_common_factor: sortedFactors[0]?.factor || 'None',
            high_risk_percentage: recentOutcomes.length > 0 ? 
              ((riskFactors.high_ssi_risk.length + riskFactors.high_pph_risk.length) / recentOutcomes.length * 100).toFixed(1) : '0.0'
          }
        }
      });

    } catch (error) {
      console.error('Risk analysis error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to perform risk analysis'
      });
    }
  }

  /**
   * Fallback prediction logic when ML API is unavailable
   */
  static getFallbackPrediction(patientData) {
    const patient = patientData.patient || {};
    const investigation = patientData.investigation || {};
    const lifestyle = patientData.lifestyle || {};

    // Base risks
    let ssiRisk = 0.15;
    let pphRisk = 0.10;
    let lengthOfStay = 3;
    const riskFactors = [];

    // Age factor
    if (patient.age > 35) {
      ssiRisk += 0.10;
      pphRisk += 0.08;
      lengthOfStay += 1;
      riskFactors.push('Advanced maternal age (>35)');
    }

    if (patient.age > 40) {
      ssiRisk += 0.05;
      pphRisk += 0.10;
      lengthOfStay += 1;
      riskFactors.push('Advanced maternal age (>40)');
    }

    // Anemia factor
    if (investigation.hemoglobin && investigation.hemoglobin < 10) {
      ssiRisk += 0.15;
      pphRisk += 0.12;
      lengthOfStay += 1;
      riskFactors.push(`Anemia (Hb: ${investigation.hemoglobin} g/dL)`);
    } else if (investigation.hemoglobin && investigation.hemoglobin < 11) {
      ssiRisk += 0.05;
      pphRisk += 0.05;
      riskFactors.push('Mild anemia');
    }

    // HIV factor
    if (investigation.hiv_status === 'Positive') {
      ssiRisk += 0.20;
      lengthOfStay += 2;
      riskFactors.push('HIV Positive status');
    }

    // Multiple fetuses
    if (patient.number_of_fetuses > 1) {
      pphRisk += 0.15 * (patient.number_of_fetuses - 1);
      lengthOfStay += (patient.number_of_fetuses - 1);
      riskFactors.push(`Multiple pregnancy (${patient.number_of_fetuses} fetuses)`);
    }

    // Smoking factor
    if (lifestyle.smoking_habit && lifestyle.smoking_habit !== 'None') {
      ssiRisk += lifestyle.smoking_habit === 'Heavy' ? 0.15 : 
                 lifestyle.smoking_habit === 'Regular' ? 0.10 : 0.05;
      riskFactors.push(`Smoking habit: ${lifestyle.smoking_habit}`);
    }

    // Alcohol factor
    if (lifestyle.alcohol_intake && lifestyle.alcohol_intake !== 'None') {
      ssiRisk += 0.05;
      riskFactors.push(`Alcohol intake: ${lifestyle.alcohol_intake}`);
    }

    // Diabetes factor
    if (investigation.has_diabetes) {
      ssiRisk += 0.25;
      pphRisk += 0.10;
      lengthOfStay += 2;
      riskFactors.push('Diabetes mellitus');
    }

    // Hypertension factor
    if (investigation.has_hypertension) {
      pphRisk += 0.20;
      riskFactors.push('Hypertension');
    }

    // Cap risks
    ssiRisk = Math.min(Math.max(ssiRisk, 0.01), 0.95);
    pphRisk = Math.min(Math.max(pphRisk, 0.01), 0.95);
    lengthOfStay = Math.max(Math.round(lengthOfStay), 1);

    // Determine categories
    const ssiPrediction = ssiRisk > 0.3 ? 'High' : ssiRisk > 0.15 ? 'Medium' : 'Low';
    const pphPrediction = pphRisk > 0.25 ? 'High' : pphRisk > 0.15 ? 'Medium' : 'Low';
    const losCategory = lengthOfStay <= 3 ? 'Short (<3 days)' : 
                       lengthOfStay <= 7 ? 'Medium (4-7 days)' : 'Long (>7 days)';

    // Generate recommendations
    const recommendations = [];
    if (ssiRisk > 0.3) {
      recommendations.push({
        type: 'Preventive',
        action: 'Administer prophylactic antibiotics',
        priority: 'High',
        timing: 'Pre-operative'
      });
    }

    if (pphRisk > 0.25) {
      recommendations.push({
        type: 'Preparation',
        action: 'Prepare blood products and oxytocics',
        priority: 'High',
        timing: 'Pre-operative preparation'
      });
    }

    if (lengthOfStay > 5) {
      recommendations.push({
        type: 'Resource Planning',
        action: `Plan for extended stay (${lengthOfStay} days)`,
        priority: 'Medium',
        timing: 'Admission planning'
      });
    }

    // Always add monitoring recommendation
    recommendations.push({
      type: 'Monitoring',
      action: 'Close post-operative monitoring',
      priority: 'Standard',
      timing: 'Post-operative'
    });

    return {
      ssi_risk: parseFloat(ssiRisk.toFixed(3)),
      ssi_prediction: ssiPrediction,
      ssi_probability: Math.round(ssiRisk * 100),
      pph_risk: parseFloat(pphRisk.toFixed(3)),
      pph_prediction: pphPrediction,
      pph_probability: Math.round(pphRisk * 100),
      length_of_stay: lengthOfStay,
      los_category: losCategory,
      risk_factors: riskFactors.slice(0, 5), // Top 5 factors
      recommendations: recommendations,
      using_fallback: true,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Export prediction data for research/analysis
   */
  static async exportPredictions(req, res) {
    try {
      const { startDate, endDate, format = 'json' } = req.query;
      
      let whereClause = {};
      if (startDate || endDate) {
        whereClause.created_at = {};
        if (startDate) whereClause.created_at[Op.gte] = new Date(startDate);
        if (endDate) whereClause.created_at[Op.lte] = new Date(endDate);
      }

      // Get predictions with full patient data
      const predictions = await SurgicalOutcome.findAll({
        where: whereClause,
        include: [{
          model: CSPatientRecord,
          include: [
            { model: PreopInvestigation },
            { model: LifestyleFactor }
          ]
        }],
        order: [['created_at', 'DESC']]
      });

      // Format data based on requested format
      let exportData;
      if (format === 'csv') {
        // Convert to CSV
        const csvRows = [];
        const headers = [
          'Prediction_ID', 'Patient_ID', 'Age', 'Hemoglobin', 'SSI_Prediction',
          'PPH_Risk_Score', 'Length_of_Stay', 'Date', 'Risk_Factors'
        ];
        csvRows.push(headers.join(','));

        predictions.forEach(pred => {
          const patient = pred.CSPatientRecord;
          const investigation = patient?.PreopInvestigation;
          
          const row = [
            pred.id,
            patient?.patient_id || '',
            patient?.age || '',
            investigation?.hemoglobin || '',
            pred.ssi_status || '',
            pred.pph_risk_score || '',
            pred.length_of_stay || '',
            pred.created_at || '',
            pred.actual_ssi ? 'Actual SSI: ' + pred.actual_ssi : ''
          ];
          csvRows.push(row.map(val => `"${val}"`).join(','));
        });

        exportData = csvRows.join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=predictions_export.csv');
      } else {
        // Default to JSON
        exportData = {
          success: true,
          count: predictions.length,
          data: predictions.map(pred => ({
            prediction_id: pred.id,
            patient_id: pred.patient_id,
            date: pred.created_at,
            predictions: {
              ssi: pred.ssi_status,
              pph_score: pred.pph_risk_score,
              length_of_stay: pred.length_of_stay
            },
            actual_outcomes: {
              ssi: pred.actual_ssi,
              pph: pred.actual_pph
            },
            patient_data: {
              age: pred.CSPatientRecord?.age,
              hemoglobin: pred.CSPatientRecord?.PreopInvestigation?.hemoglobin,
              smoking: pred.CSPatientRecord?.LifestyleFactor?.smoking_habit
            }
          }))
        };
        
        res.setHeader('Content-Type', 'application/json');
      }

      res.send(exportData);

    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export prediction data'
      });
    }
  }

  /**
   * Get system status and health check
   */
  static async getSystemStatus(req, res) {
    try {
      const status = {
        timestamp: new Date().toISOString(),
        backend: {
          status: 'running',
          database: 'checking',
          models: 'loaded'
        },
        ml_api: {
          status: 'checking',
          models: []
        },
        predictions: {
          total: 0,
          today: 0,
          accuracy: 0
        }
      };

      // Check database connection
      try {
        await sequelize.authenticate();
        status.backend.database = 'connected';
        
        // Get prediction counts
        const totalPredictions = await SurgicalOutcome.count();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayPredictions = await SurgicalOutcome.count({
          where: { created_at: { [Op.gte]: today } }
        });
        
        status.predictions.total = totalPredictions;
        status.predictions.today = todayPredictions;

      } catch (dbError) {
        status.backend.database = 'disconnected';
      }

      // Check ML API
      try {
        const mlResponse = await axios.get(
          `${process.env.ML_API_URL || 'http://localhost:5000'}/health`,
          { timeout: 3000 }
        );
        status.ml_api.status = mlResponse.data.status || 'unknown';
        status.ml_api.models = mlResponse.data.models_loaded || [];
      } catch (mlError) {
        status.ml_api.status = 'unavailable';
      }

      // Get model performance
      try {
        const outcomes = await SurgicalOutcome.findAll({
          where: {
            actual_ssi: { [Op.ne]: null } // FIXED
          },
          limit: 100
        });

        if (outcomes.length > 0) {
          const correct = outcomes.filter(o => {
            const predicted = o.ssi_status === 'Yes';
            const actual = o.actual_ssi === 'Yes';
            return predicted === actual;
          }).length;

          status.predictions.accuracy = Math.round((correct / outcomes.length) * 100);
        }
      } catch (perfError) {
        // Performance check is optional
      }

      res.json({
        success: true,
        data: status
      });

    } catch (error) {
      console.error('System status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get system status'
      });
    }
  }
}

module.exports = PredictionController;