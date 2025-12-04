import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Save, Upload, Activity } from 'lucide-react';
import PatientForm from '../components/PatientForm';
import PredictionResult from '../components/PredictionResult';
import { patientAPI, predictionAPI } from '../services/api';

const Assessment = () => {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);

  const handleFormSubmit = async (formData) => {
    console.log('Form submitted with data:', formData);
    setLoading(true);
    setFormSubmitted(true);
    setSubmissionError(null);
    
    try {
      // First, create the patient record
      console.log('Creating patient record...');
      const patientResponse = await patientAPI.createPatient(formData);
      console.log('Patient API response:', patientResponse);
      
      let predictionData = null;
      
      // Get the prediction from the response
      if (patientResponse.data && patientResponse.data.prediction) {
        predictionData = patientResponse.data.prediction;
        console.log('Prediction from patient API:', predictionData);
      } else {
        // If prediction not in response, get it separately
        console.log('Getting prediction separately...');
        const predictionPayload = {
          patient: formData.patient,
          investigation: formData.investigation,
          lifestyle: formData.lifestyle
        };
        
        const predictionResponse = await predictionAPI.getPrediction(predictionPayload);
        console.log('Prediction API response:', predictionResponse);
        
        if (predictionResponse.data && predictionResponse.data.prediction) {
          predictionData = predictionResponse.data.prediction;
        }
      }
      
      // Ensure prediction has the expected structure
      if (predictionData) {
        const formattedPrediction = {
          ssi_risk: predictionData.ssi_risk || predictionData.ssi_probability / 100 || 0.15,
          pph_risk: predictionData.pph_risk || predictionData.pph_probability / 100 || 0.10,
          length_of_stay: predictionData.length_of_stay || 3,
          risk_factors: predictionData.risk_factors || generateRiskFactors(formData),
          recommendations: predictionData.recommendations || generateRecommendations(formData),
          timestamp: predictionData.timestamp || new Date().toISOString()
        };
        
        console.log('Formatted prediction:', formattedPrediction);
        setPrediction(formattedPrediction);
      } else {
        // Generate fallback prediction
        console.log('Generating fallback prediction...');
        setPrediction(generateFallbackPrediction(formData));
      }
      
    } catch (error) {
      console.error('Error submitting form:', error);
      setSubmissionError(error.message || 'Failed to submit form');
      
      // Generate fallback prediction on error
      setPrediction(generateFallbackPrediction(formData));
      
    } finally {
      setLoading(false);
    }
  };

  // Helper function to generate risk factors based on form data
  const generateRiskFactors = (formData) => {
    const riskFactors = [];
    const { patient, investigation, lifestyle } = formData;
    
    if (patient.age > 35) {
      riskFactors.push({
        factor: 'Advanced Maternal Age',
        details: `Age ${patient.age} years (>35 years)`,
        impact: 'Increases SSI and PPH risk'
      });
    }
    
    if (investigation.hemoglobin < 10) {
      riskFactors.push({
        factor: 'Anemia',
        details: `Hemoglobin: ${investigation.hemoglobin} g/dL (<10 g/dL)`,
        impact: 'Significantly increases SSI and PPH risk'
      });
    } else if (investigation.hemoglobin < 11) {
      riskFactors.push({
        factor: 'Mild Anemia',
        details: `Hemoglobin: ${investigation.hemoglobin} g/dL (10-11 g/dL)`,
        impact: 'Moderate risk increase'
      });
    }
    
    if (investigation.hiv_status === 'Positive') {
      riskFactors.push({
        factor: 'HIV Positive',
        details: 'Immunocompromised status',
        impact: 'Increases infection risk and length of stay'
      });
    }
    
    if (lifestyle.smoking_habit !== 'None') {
      riskFactors.push({
        factor: 'Smoking',
        details: `Smoking habit: ${lifestyle.smoking_habit}`,
        impact: 'Delays wound healing, increases infection risk'
      });
    }
    
    if (patient.number_of_fetuses > 1) {
      riskFactors.push({
        factor: 'Multiple Pregnancy',
        details: `${patient.number_of_fetuses} fetuses`,
        impact: 'Increases PPH risk and surgical complexity'
      });
    }
    
    return riskFactors.slice(0, 5); // Return top 5 factors
  };

  // Helper function to generate recommendations
  const generateRecommendations = (formData) => {
    const recommendations = [];
    const { investigation } = formData;
    
    // Always add monitoring recommendation
    recommendations.push({
      type: 'Monitoring',
      action: 'Close post-operative monitoring',
      priority: 'Standard',
      timing: 'Post-operative'
    });
    
    // Add specific recommendations based on risk factors
    if (investigation.hemoglobin < 10) {
      recommendations.push({
        type: 'Therapeutic',
        action: 'Consider iron supplementation',
        priority: 'Medium',
        timing: 'Pre-operative optimization'
      });
    }
    
    if (investigation.hiv_status === 'Positive') {
      recommendations.push({
        type: 'Preventive',
        action: 'Administer prophylactic antibiotics',
        priority: 'High',
        timing: 'Pre-operative'
      });
    }
    
    return recommendations;
  };

  // Generate fallback prediction when API fails
  const generateFallbackPrediction = (formData) => {
    console.log('Generating fallback prediction with formData:', formData);
    
    const { patient, investigation } = formData;
    
    // Calculate basic risk scores
    let ssiRisk = 0.15;
    let pphRisk = 0.10;
    let lengthOfStay = 3;
    
    if (patient.age > 35) ssiRisk += 0.10;
    if (patient.age > 40) ssiRisk += 0.05;
    if (investigation.hemoglobin < 10) {
      ssiRisk += 0.15;
      pphRisk += 0.12;
      lengthOfStay += 1;
    }
    if (investigation.hiv_status === 'Positive') {
      ssiRisk += 0.20;
      lengthOfStay += 2;
    }
    if (patient.number_of_fetuses > 1) {
      pphRisk += 0.15 * (patient.number_of_fetuses - 1);
      lengthOfStay += (patient.number_of_fetuses - 1);
    }
    
    // Cap risks
    ssiRisk = Math.min(ssiRisk, 0.95);
    pphRisk = Math.min(pphRisk, 0.95);
    lengthOfStay = Math.max(Math.round(lengthOfStay), 1);
    
    return {
      ssi_risk: parseFloat(ssiRisk.toFixed(3)),
      pph_risk: parseFloat(pphRisk.toFixed(3)),
      length_of_stay: lengthOfStay,
      risk_factors: generateRiskFactors(formData),
      recommendations: generateRecommendations(formData),
      timestamp: new Date().toISOString(),
      using_fallback: true
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">New Patient Assessment</h1>
          <p className="text-gray-600 mt-2">Enter patient details to generate surgical outcome predictions</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
            <Upload size={20} />
            Import Data
          </button>
          <button className="px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2">
            <Save size={20} />
            Save Template
          </button>
        </div>
      </div>

      {/* Debug Info - Remove in production */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-yellow-800">Debug Info</span>
          <span className="text-xs text-yellow-600">
            Prediction: {prediction ? 'Loaded' : 'Not loaded'} | 
            Loading: {loading ? 'Yes' : 'No'} | 
            Submitted: {formSubmitted ? 'Yes' : 'No'}
          </span>
        </div>
        {prediction && (
          <div className="mt-2 text-xs text-yellow-700">
            <div>SSI Risk: {(prediction.ssi_risk * 100).toFixed(1)}%</div>
            <div>PPH Risk: {(prediction.pph_risk * 100).toFixed(1)}%</div>
            <div>Length of Stay: {prediction.length_of_stay} days</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2"
        >
          <PatientForm 
            onSubmit={handleFormSubmit} 
            loading={loading} 
          />
        </motion.div>

        {/* Prediction Section */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-1"
        >
          <PredictionResult 
            prediction={prediction} 
            loading={loading} 
          />
        </motion.div>
      </div>

      {/* Status Indicators */}
      {submissionError && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 rounded-xl p-4"
        >
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-red-600" />
            <div>
              <p className="font-medium text-red-800">Submission Error</p>
              <p className="text-sm text-red-600">{submissionError}</p>
              <p className="text-xs text-red-500 mt-1">Using fallback prediction</p>
            </div>
          </div>
        </motion.div>
      )}

      {formSubmitted && !submissionError && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3"
        >
          <Activity className="h-6 w-6 text-green-600 animate-pulse" />
          <div>
            <p className="font-medium text-green-800">Assessment Complete</p>
            <p className="text-sm text-green-600">
              {prediction?.using_fallback 
                ? 'Using fallback prediction (API unavailable)' 
                : 'Prediction generated successfully'}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Assessment;