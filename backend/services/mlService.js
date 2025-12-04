const axios = require('axios');

class MLService {
  constructor() {
    this.baseURL = process.env.ML_API_URL || 'http://localhost:5000';
  }
  
  async predictOutcome(patientData) {
    try {
      const response = await axios.post(`${this.baseURL}/predict`, patientData);
      return response.data;
    } catch (error) {
      console.error('Error calling ML API:', error.message);
      return this.getFallbackPrediction(patientData);
    }
  }
  
  getFallbackPrediction(patientData) {
    // Simple rule-based fallback prediction
    const { age, hemoglobin, smoking_habit, hiv_status } = patientData;
    
    let ssiRisk = 0.15;
    let pphRisk = 0.10;
    let lengthOfStay = 3;
    const riskFactors = [];
    
    // Age factor
    if (age > 35) {
      ssiRisk += 0.10;
      pphRisk += 0.08;
      lengthOfStay += 1;
      riskFactors.push('Advanced maternal age (>35)');
    }
    
    // Anemia factor
    if (hemoglobin && hemoglobin < 10) {
      ssiRisk += 0.15;
      pphRisk += 0.12;
      lengthOfStay += 1;
      riskFactors.push('Anemia (Hb < 10 g/dL)');
    }
    
    // Smoking factor
    if (smoking_habit && smoking_habit !== 'None') {
      ssiRisk += 0.12;
      riskFactors.push('Smoking habit');
    }
    
    // HIV factor
    if (hiv_status === 'Positive') {
      ssiRisk += 0.20;
      lengthOfStay += 2;
      riskFactors.push('HIV Positive');
    }
    
    // Cap risks at 0.95
    ssiRisk = Math.min(ssiRisk, 0.95);
    pphRisk = Math.min(pphRisk, 0.95);
    
    return {
      ssi_risk: parseFloat(ssiRisk.toFixed(2)),
      pph_risk: parseFloat(pphRisk.toFixed(2)),
      length_of_stay: Math.round(lengthOfStay),
      risk_factors: riskFactors
    };
  }
  
  async trainModel(data) {
    try {
      const response = await axios.post(`${this.baseURL}/train`, data);
      return response.data;
    } catch (error) {
      console.error('Error training model:', error.message);
      throw error;
    }
  }
}

module.exports = new MLService();