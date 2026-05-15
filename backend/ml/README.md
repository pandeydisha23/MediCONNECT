# Symptom Checker ML Training

This directory contains the machine learning infrastructure for training a production-ready symptom checker model.

## Overview

The symptom checker uses a **Random Forest Classifier** trained on symptom-disease mappings to predict the most likely diseases based on user-reported symptoms.

## Architecture

- **Training**: Python-based ML pipeline using scikit-learn
- **Prediction Service**: Flask-based Python service (runs on port 5001)
- **Integration**: Node.js backend calls Python service via HTTP API
- **Fallback**: Jaccard similarity algorithm if ML service unavailable

## Setup

### 1. Install Python Dependencies

**Windows (PowerShell):**
```powershell
cd backend/ml
python -m pip install --upgrade pip setuptools wheel
python -m pip install -r requirements.txt
```

**Or use the setup script:**
```powershell
cd backend/ml
.\setup.ps1
```

**Linux/Mac:**
```bash
cd backend/ml
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
```

**Or use the setup script:**
```bash
cd backend/ml
chmod +x setup.sh
./setup.sh
```

**Note:** If you're using Python 3.13, you may need to use more recent package versions. The requirements.txt now uses flexible version constraints for better compatibility.

### 2. Prepare Dataset

The training script will automatically use the base `disease-symptoms.json` file and generate synthetic training data. For production, download real datasets:

```bash
# Generate expanded dataset from base
python download_datasets.py

# For production, download real datasets:
# - Symptom2Disease from Kaggle: https://www.kaggle.com/datasets/niyarrbarman/symptom2disease
# - DDXPlus: https://github.com/facebookresearch/DDXPlus (1.3M records)
```

### 3. Train the Model

```bash
# From backend directory
npm run ml:train

# Or directly
cd backend/ml
python train_model.py
```

This will:
- Load and expand the disease-symptoms dataset
- Generate synthetic training examples (100x multiplier)
- Train a Random Forest classifier
- Evaluate with cross-validation
- Save model to `backend/ml/models/`

### 4. Start ML Prediction Service

```bash
# From backend directory
npm run ml:service

# Or directly
cd backend/ml
python model_service.py
```

The service runs on `http://localhost:5001`

### 5. Update Environment Variables

Add to `backend/.env`:

```env
ML_SERVICE_URL=http://localhost:5001
```

## Model Performance

After training, check `backend/ml/models/symptom_checker_model_metrics.json` for:
- Accuracy
- Precision
- Recall
- F1-Score
- Cross-validation scores

## Using Real Datasets

### Option 1: Symptom2Disease Dataset

1. Download from Kaggle: https://www.kaggle.com/datasets/niyarrbarman/symptom2disease
2. Extract to `backend/ml/data/symptom2disease/`
3. Update `train_model.py` to load this dataset

### Option 2: DDXPlus Dataset (Recommended for Production)

1. Clone DDXPlus repository: https://github.com/facebookresearch/DDXPlus
2. Extract dataset (1.3M patient records, 49 pathologies, 110 symptoms)
3. Update `train_model.py` to load DDXPlus format

### Option 3: Custom Dataset

Create a CSV/JSON file with columns:
- `symptoms`: symptom text or list
- `disease`: disease name
- `severity`, `description`, `recommendations`, `icdCode` (optional)

## Model Files

After training, the following files are created in `backend/ml/models/`:

- `symptom_checker_model.pkl` - Trained Random Forest model
- `symptom_checker_model_vectorizer.pkl` - TF-IDF vectorizer
- `symptom_checker_model_label_encoder.pkl` - Label encoder
- `symptom_checker_model_metadata.json` - Disease metadata
- `symptom_checker_model_metrics.json` - Performance metrics

## Testing Predictions

Test the model directly:

```bash
cd backend/ml
python predict.py "fever headache nausea"
```

## Production Deployment

1. **Train model on production dataset**
2. **Deploy ML service** as a separate service or container
3. **Update ML_SERVICE_URL** in production environment
4. **Monitor performance** and retrain periodically

## Model Retraining

Retrain the model when:
- New diseases are added
- Symptom mappings are updated
- Performance degrades
- New training data becomes available

Simply run `npm run ml:train` again to retrain with updated data.

## Troubleshooting

### ML Service Not Available

If the ML service is unavailable, the symptom checker automatically falls back to Jaccard similarity algorithm.

### Model Not Found

Ensure you've trained the model before starting the service:
```bash
npm run ml:train
```

### Port Already in Use

Change the port in `model_service.py`:
```python
app.run(host='0.0.0.0', port=5002, debug=False)
```

## Next Steps

1. Download real medical datasets (Symptom2Disease, DDXPlus)
2. Train model on larger, real dataset
3. Evaluate performance metrics
4. Deploy ML service in production
5. Set up monitoring and retraining pipeline

