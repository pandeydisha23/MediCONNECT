const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const SymptomAnalysis = require('../models/SymptomAnalysis');
const { isMLServiceAvailable, predictWithML } = require('../utils/mlPredictor');

const router = express.Router();

// Constants
const DISCLAIMER = 'This tool provides informational outputs based on reported symptoms and is not a medical diagnosis. For concerns or severe symptoms, consult a qualified healthcare professional.';

// Utils
function loadDiseaseDataSync() {
  const dataPath = path.join(__dirname, '..', 'data', 'disease-symptoms.json');
  try {
    const raw = fs.readFileSync(dataPath, 'utf-8');
    const json = JSON.parse(raw);
    return json;
  } catch (err) {
    throw err;
  }
}

function normalizeSymptomList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(s => typeof s === 'string')
    .map(s => s.trim().toLowerCase())
    .filter(s => s.length > 0);
}

function jaccardSimilarity(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const intersectionSize = [...setA].filter(x => setB.has(x)).length;
  const unionSize = new Set([...setA, ...setB]).size || 1;
  return intersectionSize / unionSize;
}

function collectAllSymptoms(diseaseData) {
  const all = new Set();
  Object.values(diseaseData).forEach(entry => {
    if (entry && Array.isArray(entry.symptoms)) {
      entry.symptoms
        .filter(s => typeof s === 'string')
        .map(s => s.trim().toLowerCase())
        .forEach(s => all.add(s));
    }
  });
  return Array.from(all).sort();
}

// POST /api/symptom-checker/analyze
router.post('/analyze', async (req, res) => {
  try {
    const { symptoms, age, gender, userId } = req.body || {};

    // Basic input validation
    const normalizedSymptoms = normalizeSymptomList(symptoms);
    if (normalizedSymptoms.length === 0) {
      return res.status(400).json({ success: false, error: 'symptoms must be a non-empty array of strings', disclaimer: DISCLAIMER });
    }

    if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, error: 'Invalid userId', disclaimer: DISCLAIMER });
    }

    let results = [];

    // Try to use ML model first, fallback to Jaccard similarity
    const mlAvailable = await isMLServiceAvailable();
    
    if (mlAvailable) {
      try {
        // Use trained ML model
        const mlResult = await predictWithML(normalizedSymptoms, 5);
        if (mlResult.success) {
          results = mlResult.results;
        } else {
          throw new Error('ML prediction failed');
        }
      } catch (mlError) {
        // Fallback to Jaccard similarity
        const diseaseData = loadDiseaseDataSync();
        results = Object.entries(diseaseData).map(([diseaseName, info]) => {
          const diseaseSymptoms = normalizeSymptomList(info.symptoms || []);
          const sim = jaccardSimilarity(normalizedSymptoms, diseaseSymptoms);
          return {
            disease: diseaseName,
            probability: Number(sim.toFixed(4)),
            severity: info.severity || null,
            description: info.description || '',
            recommendations: info.recommendations || '',
            icdCode: info.icdCode || null
          };
        })
        .filter(r => r.probability > 0)
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 5);
      }
    } else {
      // ML service not available, use Jaccard similarity fallback
      const diseaseData = loadDiseaseDataSync();
      results = Object.entries(diseaseData).map(([diseaseName, info]) => {
        const diseaseSymptoms = normalizeSymptomList(info.symptoms || []);
        const sim = jaccardSimilarity(normalizedSymptoms, diseaseSymptoms);
        return {
          disease: diseaseName,
          probability: Number(sim.toFixed(4)),
          severity: info.severity || null,
          description: info.description || '',
          recommendations: info.recommendations || '',
          icdCode: info.icdCode || null
        };
      })
      .filter(r => r.probability > 0)
      .sort((a, b) => b.probability - a.probability)
      .slice(0, 5);
    }

    const payload = {
      userId: userId || undefined,
      symptoms: normalizedSymptoms,
      age: typeof age === 'number' ? age : undefined,
      gender: typeof gender === 'string' ? gender : undefined,
      predictions: results,
      timestamp: new Date()
    };

    // Save to MongoDB only if userId is provided and valid
    // Note: userId might be a User ID, but we need to find the corresponding Patient ID
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        // First, try to find if this is a Patient ID
        const Patient = mongoose.model('Patient');
        let patientId = userId;
        
        // Check if userId is actually a Patient ID
        const patientExists = await Patient.exists({ _id: userId });
        
        if (!patientExists) {
          // If not a Patient ID, try to find Patient by User ID
          // Check if there's a User with this ID and find associated Patient
          const User = mongoose.model('User');
          const user = await User.findById(userId);
          
          if (user && user.role === 'patient') {
            // Try to find Patient by email or other identifier
            const patient = await Patient.findOne({ 
              'contactInfo.email': user.email 
            });
            
            if (patient) {
              patientId = patient._id;
            } else {
              // No Patient record exists for this User, skip saving
              patientId = null;
            }
          } else {
            // Not a patient user, skip saving
            patientId = null;
          }
        }
        
        // Only save if we have a valid Patient ID
        if (patientId) {
          payload.userId = patientId;
          await SymptomAnalysis.create(payload);
        }
      } catch (saveErr) {
        // Proceed without failing the request for save errors
      }
    }

    const response = {
      success: true,
      results,
      disclaimer: DISCLAIMER,
      timestamp: new Date()
    };

    return res.status(200).json(response);
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error', disclaimer: DISCLAIMER });
  }
});

// POST /api/symptom-checker/symptoms/search
router.post('/symptoms/search', (req, res) => {
  try {
    const { query } = req.body || {};
    const q = (query || '').toString().trim().toLowerCase();
    if (!q) {
      return res.status(400).json({ success: false, suggestions: [], disclaimer: DISCLAIMER, timestamp: new Date() });
    }

    const diseaseData = loadDiseaseDataSync();
    const allSymptoms = collectAllSymptoms(diseaseData);
    const suggestions = allSymptoms.filter(s => s.includes(q)).slice(0, 20);

    return res.status(200).json({ success: true, suggestions, disclaimer: DISCLAIMER, timestamp: new Date() });
  } catch (err) {
    return res.status(500).json({ success: false, suggestions: [], disclaimer: DISCLAIMER, timestamp: new Date() });
  }
});

// GET /api/symptom-checker/history/:userId
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, error: 'Invalid userId' });
    }

    // userId might be a User ID, so we need to find the corresponding Patient ID
    const Patient = mongoose.model('Patient');
    let patientId = userId;
    
    // Check if userId is actually a Patient ID
    const patientExists = await Patient.exists({ _id: userId });
    
    if (!patientExists) {
      // If not a Patient ID, try to find Patient by User ID
      const User = mongoose.model('User');
      const user = await User.findById(userId);
      
      if (user && user.role === 'patient') {
        // Try to find Patient by email
        const patient = await Patient.findOne({ 
          'contactInfo.email': user.email 
        });
        
        if (patient) {
          patientId = patient._id;
        } else {
          // No Patient record exists, return empty history
          return res.status(200).json([]);
        }
      } else {
        // Not a patient user, return empty history
        return res.status(200).json([]);
      }
    }

    const history = await SymptomAnalysis.find({ userId: patientId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return res.status(200).json(history);
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// GET /api/symptom-checker/all-symptoms
router.get('/all-symptoms', (req, res) => {
  try {
    const diseaseData = loadDiseaseDataSync();
    const symptoms = collectAllSymptoms(diseaseData);
    return res.status(200).json({ success: true, symptoms, count: symptoms.length, disclaimer: DISCLAIMER, timestamp: new Date() });
  } catch (err) {
    return res.status(500).json({ success: false, symptoms: [], count: 0, disclaimer: DISCLAIMER, timestamp: new Date() });
  }
});

module.exports = router;
