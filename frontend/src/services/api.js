import axios from 'axios';

// Create axios instance with base URL
const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Patient API endpoints
export const patientAPI = {
  // Create new patient
  createPatient: async (patientData) => {
    try {
      const response = await api.post('/patients', patientData);
      return response.data;
    } catch (error) {
      console.error('Error creating patient:', error);
      throw error;
    }
  },

  // Get all patients
  getAllPatients: async () => {
    try {
      const response = await api.get('/patients');
      return response.data;
    } catch (error) {
      console.error('Error fetching patients:', error);
      throw error;
    }
  },

  // Get patient by ID
  getPatientById: async (id) => {
    try {
      const response = await api.get(`/patients/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching patient:', error);
      throw error;
    }
  },

  // Update patient outcome
  updateOutcome: async (id, outcomeData) => {
    try {
      const response = await api.put(`/patients/${id}/outcome`, outcomeData);
      return response.data;
    } catch (error) {
      console.error('Error updating outcome:', error);
      throw error;
    }
  },

  // Get statistics
  getStatistics: async () => {
    try {
      const response = await api.get('/patients/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching statistics:', error);
      throw error;
    }
  },

    // Delete single patient
  deletePatient: async (id) => {
    try {
      const response = await api.delete(`/patients/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting patient:', error);
      throw error;
    }
  },

  // Delete multiple patients
  deleteMultiplePatients: async (patientIds) => {
    try {
      const response = await api.delete('/patients/batch/delete', { data: patientIds });
      return response.data;
    } catch (error) {
      console.error('Error deleting multiple patients:', error);
      throw error;
    }
  },

  // Delete all patients
  deleteAllPatients: async (confirmation) => {
    try {
      const response = await api.delete('/patients/all/delete', { data: confirmation });
      return response.data;
    } catch (error) {
      console.error('Error deleting all patients:', error);
      throw error;
    }
  },

  // Soft delete (archive) patient
  softDeletePatient: async (id, reason) => {
    try {
      const response = await api.patch(`/patients/${id}/soft-delete`, { reason });
      return response.data;
    } catch (error) {
      console.error('Error soft deleting patient:', error);
      throw error;
    }
  },

  // Restore soft-deleted patient
  restorePatient: async (id) => {
    try {
      const response = await api.patch(`/patients/${id}/restore`);
      return response.data;
    } catch (error) {
      console.error('Error restoring patient:', error);
      throw error;
    }
  },

  // Get deleted patients
  getDeletedPatients: async () => {
    try {
      const response = await api.get('/patients/deleted');
      return response.data;
    } catch (error) {
      console.error('Error fetching deleted patients:', error);
      throw error;
    }
  }
};

// Prediction API endpoints
export const predictionAPI = {
  // Get prediction
  getPrediction: async (patientData) => {
    try {
      const response = await api.post('/predictions/predict', patientData);
      return response.data;
    } catch (error) {
      console.error('Error getting prediction:', error);
      throw error;
    }
  },

  // Get batch predictions
  getBatchPredictions: async (patientsData) => {
    try {
      const response = await api.post('/predictions/batch-predict', patientsData);
      return response.data;
    } catch(error) {
      console.error('Error getting batch predictions:', error);
      throw error;
    }
  },

  // Get prediction history
  getPredictionHistory: async (patientId) => {
    try {
      const response = await api.get(`/predictions/history/${patientId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching prediction history:', error);
      throw error;
    }
  },

  // Get model performance
  getModelPerformance: async () => {
    try {
      const response = await api.get('/predictions/performance');
      return response.data;
    } catch (error) {
      console.error('Error fetching model performance:', error);
      throw error;
    }
  },

  // Get system status
  getSystemStatus: async () => {
    try {
      const response = await api.get('/predictions/status');
      return response.data;
    } catch (error) {
      console.error('Error fetching system status:', error);
      throw error;
    }
  },
};

// Health check
export const healthCheck = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('Health check failed:', error);
    throw error;
  }
};

export default api;