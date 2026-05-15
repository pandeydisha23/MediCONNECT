"""
Symptom Checker ML Model Training Script
Trains a machine learning model on symptom-disease datasets
"""

import json
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report
from sklearn.preprocessing import LabelEncoder
import joblib
from pathlib import Path

# Configuration
MODEL_DIR = Path(__file__).parent / 'models'
DATA_DIR = Path(__file__).parent / 'data'
MODEL_DIR.mkdir(exist_ok=True)
DATA_DIR.mkdir(exist_ok=True)

def load_disease_symptoms_json(json_path):
    """Load disease-symptoms mapping from JSON file"""
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    records = []
    for disease, info in data.items():
        symptoms = info.get('symptoms', [])
        # Create multiple training examples by combining symptoms
        symptom_text = ' '.join(symptoms).lower()
        records.append({
            'disease': disease,
            'symptoms': symptom_text,
            'symptom_list': symptoms,
            'severity': info.get('severity', 'moderate'),
            'description': info.get('description', ''),
            'recommendations': info.get('recommendations', ''),
            'icdCode': info.get('icdCode', '')
        })
    
    return pd.DataFrame(records)

def generate_synthetic_training_data(base_df, multiplier=50):
    """Generate synthetic training data by creating variations"""
    synthetic_records = []
    
    for _, row in base_df.iterrows():
        symptoms = row['symptom_list']
        disease = row['disease']
        
        # Create variations by:
        # 1. Using subsets of symptoms (simulating incomplete symptom reporting)
        # 2. Adding slight variations
        for _ in range(multiplier):
            # Randomly select 60-100% of symptoms
            num_symptoms = max(1, int(len(symptoms) * np.random.uniform(0.6, 1.0)))
            selected_symptoms = np.random.choice(symptoms, size=num_symptoms, replace=False)
            symptom_text = ' '.join(selected_symptoms).lower()
            
            synthetic_records.append({
                'disease': disease,
                'symptoms': symptom_text,
                'symptom_list': list(selected_symptoms),
                'severity': row['severity'],
                'description': row['description'],
                'recommendations': row['recommendations'],
                'icdCode': row['icdCode']
            })
    
    return pd.DataFrame(synthetic_records)

def create_symptom2disease_dataset():
    """Create a comprehensive dataset based on Symptom2Disease format"""
    # This creates a dataset with symptom descriptions mapped to diseases
    # We'll use the existing disease-symptoms.json as base and expand it
    
    base_path = Path(__file__).parent.parent / 'data' / 'disease-symptoms.json'
    if not base_path.exists():
        raise FileNotFoundError(f"Base dataset not found: {base_path}")
    
    base_df = load_disease_symptoms_json(base_path)
    
    # Generate synthetic training data
    synthetic_df = generate_synthetic_training_data(base_df, multiplier=100)
    
    # Combine base and synthetic
    full_df = pd.concat([base_df, synthetic_df], ignore_index=True)
    
    return full_df

def train_model(df, model_type='random_forest'):
    """Train ML model on symptom-disease data"""
    
    # Prepare features and labels
    X = df['symptoms'].values
    y = df['disease'].values
    
    # Encode labels
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)
    
    # Feature extraction using TF-IDF
    vectorizer = TfidfVectorizer(
        max_features=5000,
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.95,
        stop_words='english'
    )
    
    X_vectorized = vectorizer.fit_transform(X)
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X_vectorized, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    
    # Train model
    if model_type == 'random_forest':
        model = RandomForestClassifier(
            n_estimators=200,
            max_depth=20,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1
        )
    elif model_type == 'logistic_regression':
        model = LogisticRegression(
            max_iter=1000,
            random_state=42,
            n_jobs=-1,
            C=1.0
        )
    else:
        raise ValueError(f"Unknown model type: {model_type}")
    
    print(f"Training {model_type} model...")
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred, average='weighted')
    recall = recall_score(y_test, y_pred, average='weighted')
    f1 = f1_score(y_test, y_pred, average='weighted')
    
    print(f"\nModel Performance:")
    print(f"Accuracy: {accuracy:.4f} ({accuracy*100:.2f}%)")
    print(f"Precision: {precision:.4f}")
    print(f"Recall: {recall:.4f}")
    print(f"F1-Score: {f1:.4f}")
    
    # Cross-validation
    cv_scores = cross_val_score(model, X_train, y_train, cv=5, scoring='accuracy')
    print(f"\nCross-Validation Accuracy: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")
    
    # Classification report
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=label_encoder.classes_))
    
    # Get disease metadata
    disease_metadata = {}
    for disease in df['disease'].unique():
        disease_row = df[df['disease'] == disease].iloc[0]
        disease_metadata[disease] = {
            'severity': disease_row['severity'],
            'description': disease_row['description'],
            'recommendations': disease_row['recommendations'],
            'icdCode': disease_row['icdCode']
        }
    
    return {
        'model': model,
        'vectorizer': vectorizer,
        'label_encoder': label_encoder,
        'disease_metadata': disease_metadata,
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'cv_mean': cv_scores.mean(),
        'cv_std': cv_scores.std()
    }

def save_model(model_data, model_name='symptom_checker_model'):
    """Save trained model and associated data"""
    model_path = MODEL_DIR / f"{model_name}.pkl"
    vectorizer_path = MODEL_DIR / f"{model_name}_vectorizer.pkl"
    encoder_path = MODEL_DIR / f"{model_name}_label_encoder.pkl"
    metadata_path = MODEL_DIR / f"{model_name}_metadata.json"
    metrics_path = MODEL_DIR / f"{model_name}_metrics.json"
    
    # Save model components
    joblib.dump(model_data['model'], model_path)
    joblib.dump(model_data['vectorizer'], vectorizer_path)
    joblib.dump(model_data['label_encoder'], encoder_path)
    
    # Save metadata
    with open(metadata_path, 'w', encoding='utf-8') as f:
        json.dump(model_data['disease_metadata'], f, indent=2, ensure_ascii=False)
    
    # Save metrics
    metrics = {
        'accuracy': model_data['accuracy'],
        'precision': model_data['precision'],
        'recall': model_data['recall'],
        'f1_score': model_data['f1'],
        'cross_validation_mean': model_data['cv_mean'],
        'cross_validation_std': model_data['cv_std'],
        'model_type': 'random_forest',
        'training_date': pd.Timestamp.now().isoformat()
    }
    
    with open(metrics_path, 'w', encoding='utf-8') as f:
        json.dump(metrics, f, indent=2)
    
    print(f"\nModel saved to: {MODEL_DIR}")
    print(f"  - Model: {model_path}")
    print(f"  - Vectorizer: {vectorizer_path}")
    print(f"  - Label Encoder: {encoder_path}")
    print(f"  - Metadata: {metadata_path}")
    print(f"  - Metrics: {metrics_path}")

def main():
    """Main training function"""
    print("=" * 60)
    print("Symptom Checker ML Model Training")
    print("=" * 60)
    
    # Create dataset
    print("\n1. Loading and preparing dataset...")
    df = create_symptom2disease_dataset()
    print(f"   Dataset size: {len(df)} records")
    print(f"   Number of diseases: {df['disease'].nunique()}")
    print(f"   Diseases: {', '.join(df['disease'].unique())}")
    
    # Train model
    print("\n2. Training model...")
    model_data = train_model(df, model_type='random_forest')
    
    # Save model
    print("\n3. Saving model...")
    save_model(model_data)
    
    print("\n" + "=" * 60)
    print("Training completed successfully!")
    print("=" * 60)

if __name__ == '__main__':
    main()

