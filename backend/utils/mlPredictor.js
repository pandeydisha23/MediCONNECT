/**
 * ML Model Predictor Utility
 * Connects to Python ML service for symptom predictions
 */

const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

/**
 * Check if ML service is available
 */
async function isMLServiceAvailable() {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`, { timeout: 2000 });
    return response.data.model_loaded === true;
  } catch (error) {
    return false;
  }
}

/**
 * Predict diseases from symptoms using ML model
 * @param {string[]} symptoms - Array of symptom strings
 * @param {number} topK - Number of top predictions to return
 * @returns {Promise<Object>} Prediction results
 */
async function predictWithML(symptoms, topK = 5) {
  try {
    const response = await axios.post(
      `${ML_SERVICE_URL}/predict`,
      {
        symptoms: symptoms,
        top_k: topK
      },
      {
        timeout: 5000,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.success) {
      return {
        success: true,
        results: response.data.results
      };
    } else {
      throw new Error(response.data.error || 'ML prediction failed');
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      throw new Error('ML service unavailable. Please ensure the ML service is running.');
    }
    throw error;
  }
}

module.exports = {
  isMLServiceAvailable,
  predictWithML
};




