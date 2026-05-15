# Symptom Checker Training Guide

## Quick Start

### 1. Install Python Dependencies

```bash
cd backend/ml
pip install -r requirements.txt
```

### 2. Train the Model

```bash
# From backend directory
npm run ml:train

# Or directly
cd backend/ml
python train_model.py
```

### 3. Start ML Service

```bash
# From backend directory
npm run ml:service

# Or directly
cd backend/ml
python model_service.py
```

The ML service will run on `http://localhost:5001`

### 4. Test the Model

```bash
cd backend/ml
python predict.py "fever headache nausea"
```

## Using Real Datasets

### Option 1: Symptom2Disease Dataset (Recommended for Start)

1. **Download from Kaggle:**
   - Visit: https://www.kaggle.com/datasets/niyarrbarman/symptom2disease
   - Download the dataset
   - Extract to `backend/ml/data/symptom2disease/`

2. **Update `train_model.py`** to load the dataset:

```python
def load_symptom2disease_dataset():
    """Load Symptom2Disease dataset from CSV"""
    csv_path = DATA_DIR / 'symptom2disease' / 'dataset.csv'
    df = pd.read_csv(csv_path)
    
    # Assuming columns: 'label' (disease) and 'text' (symptoms)
    records = []
    for _, row in df.iterrows():
        records.append({
            'disease': row['label'],
            'symptoms': row['text'].lower(),
            'symptom_list': row['text'].lower().split()
        })
    
    return pd.DataFrame(records)
```

### Option 2: DDXPlus Dataset (Best for Production)

**DDXPlus** is a large-scale dataset with:
- 1.3 million patient records
- 49 pathologies
- 110 symptoms
- 113 antecedents

1. **Download DDXPlus:**
   ```bash
   git clone https://github.com/facebookresearch/DDXPlus.git
   cd DDXPlus
   # Follow their instructions to download the dataset
   ```

2. **Update `train_model.py`** to load DDXPlus format

3. **Train on the full dataset** (this will take longer but produce better results)

### Option 3: Custom Dataset

Create a CSV file with columns:
- `symptoms`: symptom text or comma-separated list
- `disease`: disease name
- `severity`, `description`, `recommendations`, `icdCode` (optional)

Then update `train_model.py` to load your custom format.

## Model Architecture

### Current Model: Random Forest Classifier

- **Features**: TF-IDF vectorization of symptom text
- **Algorithm**: Random Forest (200 trees, max depth 20)
- **Output**: Top 5 disease predictions with probabilities

### Model Performance Metrics

After training, check `backend/ml/models/symptom_checker_model_metrics.json`:

```json
{
  "accuracy": 0.873,
  "precision": 0.85,
  "recall": 0.87,
  "f1_score": 0.86,
  "cross_validation_mean": 0.87,
  "cross_validation_std": 0.02
}
```

## Improving Model Performance

### 1. Use Larger Datasets

- Start with Symptom2Disease (1,200 records)
- Upgrade to DDXPlus (1.3M records) for production

### 2. Feature Engineering

- Add age and gender features
- Use symptom embeddings (Word2Vec, BERT)
- Include symptom severity weights

### 3. Model Selection

Try different algorithms:
- **Random Forest** (current) - Good baseline
- **XGBoost** - Often better performance
- **Neural Networks** - Best for large datasets
- **Ensemble Methods** - Combine multiple models

### 4. Hyperparameter Tuning

Use GridSearchCV or RandomizedSearchCV to optimize:
- Number of trees
- Max depth
- Min samples split
- Feature selection

## Production Deployment

### 1. Train on Production Dataset

```bash
# Use real medical dataset
npm run ml:train
```

### 2. Deploy ML Service

**Option A: Same Server**
```bash
# Run as background process
npm run ml:service &
```

**Option B: Separate Service**
- Deploy `model_service.py` as a separate Flask service
- Update `ML_SERVICE_URL` in production `.env`

**Option C: Docker Container**
```dockerfile
FROM python:3.9
WORKDIR /app
COPY ml/requirements.txt .
RUN pip install -r requirements.txt
COPY ml/ .
CMD ["python", "model_service.py"]
```

### 3. Monitor Performance

- Track prediction accuracy
- Monitor response times
- Log errors and edge cases
- Retrain periodically with new data

## Troubleshooting

### Model Not Training

- Check Python version (3.8+)
- Verify all dependencies installed
- Ensure dataset file exists

### Low Accuracy

- Use larger, real dataset
- Increase training data multiplier
- Try different algorithms
- Add more features

### ML Service Not Starting

- Check if model files exist in `backend/ml/models/`
- Verify port 5001 is available
- Check Python dependencies

### Predictions Not Working

- Ensure ML service is running
- Check `ML_SERVICE_URL` in `.env`
- Verify model files are loaded correctly

## Next Steps

1. ✅ Train model on base dataset
2. ⬜ Download real medical dataset (Symptom2Disease or DDXPlus)
3. ⬜ Retrain on real dataset
4. ⬜ Evaluate performance metrics
5. ⬜ Deploy ML service to production
6. ⬜ Set up monitoring and retraining pipeline




