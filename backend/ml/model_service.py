"""
Python ML Model Service for Symptom Checker
Provides a simple HTTP API for predictions that Node.js can call
"""

import json
import sys
from pathlib import Path
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

MODEL_DIR = Path(__file__).parent / 'models'
model = None
vectorizer = None
label_encoder = None
metadata = None

def load_model(model_name='symptom_checker_model'):
    """Load trained model and components"""
    global model, vectorizer, label_encoder, metadata
    
    model_path = MODEL_DIR / f"{model_name}.pkl"
    vectorizer_path = MODEL_DIR / f"{model_name}_vectorizer.pkl"
    encoder_path = MODEL_DIR / f"{model_name}_label_encoder.pkl"
    metadata_path = MODEL_DIR / f"{model_name}_metadata.json"
    
    if not all([p.exists() for p in [model_path, vectorizer_path, encoder_path, metadata_path]]):
        return False
    
    model = joblib.load(model_path)
    vectorizer = joblib.load(vectorizer_path)
    label_encoder = joblib.load(encoder_path)
    
    with open(metadata_path, 'r', encoding='utf-8') as f:
        metadata = json.load(f)
    
    return True

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'model_loaded': model is not None
    })

@app.route('/predict', methods=['POST'])
def predict():
    """Predict diseases from symptoms"""
    if model is None:
        return jsonify({
            'success': False,
            'error': 'Model not loaded. Please train the model first.'
        }), 503
    
    try:
        data = request.get_json()
        symptoms = data.get('symptoms', [])
        top_k = data.get('top_k', 5)
        
        if not symptoms or not isinstance(symptoms, list):
            return jsonify({
                'success': False,
                'error': 'Symptoms must be a non-empty array'
            }), 400
        
        # Convert symptoms to text
        symptom_text = ' '.join(symptoms).lower()
        
        # Vectorize
        X = vectorizer.transform([symptom_text])
        
        # Predict probabilities
        probabilities = model.predict_proba(X)[0]
        
        # Get top predictions
        top_indices = probabilities.argsort()[-top_k:][::-1]
        
        results = []
        for idx in top_indices:
            disease = label_encoder.inverse_transform([idx])[0]
            probability = float(probabilities[idx])
            
            if disease in metadata:
                results.append({
                    'disease': disease,
                    'probability': round(probability, 4),
                    'severity': metadata[disease].get('severity'),
                    'description': metadata[disease].get('description', ''),
                    'recommendations': metadata[disease].get('recommendations', ''),
                    'icdCode': metadata[disease].get('icdCode')
                })
        
        return jsonify({
            'success': True,
            'results': results
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    print("Loading symptom checker model...")
    if load_model():
        print("Model loaded successfully!")
        print("Starting ML service on http://localhost:5001")
        app.run(host='0.0.0.0', port=5001, debug=False)
    else:
        print("ERROR: Model not found. Please train the model first:")
        print("  cd backend/ml && python train_model.py")
        sys.exit(1)




