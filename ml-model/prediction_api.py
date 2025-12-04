from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import pandas as pd
import numpy as np
import os
from datetime import datetime
import logging

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class PredictionAPI:
    def __init__(self, model_path='models/'):
        self.models = {}
        self.scalers = {}
        self.label_encoders = {}
        self.feature_columns = []
        
        try:
            self.load_models(model_path)
            logger.info("Models loaded successfully")
        except Exception as e:
            logger.error(f"Error loading models: {e}")
            raise
    
    def load_models(self, path):
        """Load trained models and preprocessing objects"""
        # Load models
        model_files = {
            'ssi': 'ssi_model.pkl',
            'pph': 'pph_model.pkl',
            'los': 'los_model.pkl'
        }
        
        for name, filename in model_files.items():
            model_path = os.path.join(path, filename)
            if os.path.exists(model_path):
                self.models[name] = joblib.load(model_path)
                logger.info(f"Loaded {name} model")
            else:
                logger.warning(f"Model file not found: {model_path}")
        
        # Load preprocessing objects
        scalers_path = os.path.join(path, 'scalers.pkl')
        encoders_path = os.path.join(path, 'label_encoders.pkl')
        features_path = os.path.join(path, 'feature_columns.pkl')
        
        if os.path.exists(scalers_path):
            self.scalers = joblib.load(scalers_path)
        if os.path.exists(encoders_path):
            self.label_encoders = joblib.load(encoders_path)
        if os.path.exists(features_path):
            self.feature_columns = joblib.load(features_path)
    
    def preprocess_input(self, patient_data):
        """Preprocess input data for prediction"""
        try:
            # Create DataFrame
            df = pd.DataFrame([patient_data])
            
            # Ensure all feature columns are present
            for col in self.feature_columns:
                if col not in df.columns:
                    df[col] = 0  # Default value
            
            # Encode categorical features
            for col, encoder in self.label_encoders.items():
                if col in df.columns:
                    # Handle unseen labels
                    df[col] = df[col].apply(
                        lambda x: str(x) if str(x) in encoder.classes_ else 'Unknown'
                    )
                    df[col] = encoder.transform(df[col].astype(str))
            
            # Scale numerical features
            numerical_features = [col for col in df.columns 
                                if col not in self.label_encoders]
            
            if 'feature_scaler' in self.scalers and numerical_features:
                df[numerical_features] = self.scalers['feature_scaler'].transform(
                    df[numerical_features]
                )
            
            return df[self.feature_columns]
        
        except Exception as e:
            logger.error(f"Error in preprocessing: {e}")
            raise
    
    def predict(self, patient_data):
        """Make predictions for all outcomes"""
        try:
            # Preprocess input
            X = self.preprocess_input(patient_data)
            
            predictions = {
                'timestamp': datetime.now().isoformat(),
                'patient_id': patient_data.get('patient_id', 'new_patient')
            }
            
            # SSI Prediction
            if 'ssi' in self.models:
                ssi_proba = self.models['ssi'].predict_proba(X)[0, 1]
                predictions['ssi_risk'] = float(ssi_proba)
                predictions['ssi_prediction'] = 'High' if ssi_proba > 0.3 else 'Low'
                predictions['ssi_probability'] = round(ssi_proba * 100, 2)
            
            # PPH Prediction
            if 'pph' in self.models:
                pph_proba = self.models['pph'].predict_proba(X)[0, 1]
                predictions['pph_risk'] = float(pph_proba)
                predictions['pph_prediction'] = 'High' if pph_proba > 0.25 else 'Low'
                predictions['pph_probability'] = round(pph_proba * 100, 2)
            
            # Length of Stay Prediction
            if 'los' in self.models:
                los_pred = self.models['los'].predict(X)[0]
                predictions['length_of_stay'] = int(max(1, round(los_pred)))
                predictions['los_category'] = self._categorize_los(los_pred)
            
            # Risk factors analysis
            predictions['risk_factors'] = self.analyze_risk_factors(patient_data)
            
            # Recommendations
            predictions['recommendations'] = self.generate_recommendations(predictions, patient_data)
            
            return predictions
        
        except Exception as e:
            logger.error(f"Error in prediction: {e}")
            raise
    
    def _categorize_los(self, los_days):
        """Categorize length of stay"""
        if los_days <= 3:
            return 'Short (<3 days)'
        elif los_days <= 7:
            return 'Medium (4-7 days)'
        else:
            return 'Long (>7 days)'
    
    def analyze_risk_factors(self, patient_data):
        """Analyze and identify key risk factors"""
        risk_factors = []
        
        # Age risk
        age = patient_data.get('age', 0)
        if age > 35:
            risk_factors.append({
                'factor': 'Advanced Maternal Age',
                'details': f'Age {age} years (>35 years)',
                'impact': 'Increases SSI and PPH risk'
            })
        
        # Anemia risk
        hemoglobin = patient_data.get('hemoglobin', 0)
        if hemoglobin < 10:
            risk_factors.append({
                'factor': 'Anemia',
                'details': f'Hemoglobin: {hemoglobin} g/dL (<10 g/dL)',
                'impact': 'Significantly increases SSI and PPH risk'
            })
        
        # HIV status
        hiv_status = patient_data.get('hiv_status', 'Unknown')
        if hiv_status == 'Positive':
            risk_factors.append({
                'factor': 'HIV Positive',
                'details': 'Immunocompromised status',
                'impact': 'Increases infection risk and length of stay'
            })
        
        # Smoking
        smoking = patient_data.get('smoking_habit', 'None')
        if smoking != 'None':
            risk_factors.append({
                'factor': 'Smoking',
                'details': f'Smoking habit: {smoking}',
                'impact': 'Delays wound healing, increases infection risk'
            })
        
        # Multiple fetuses
        num_fetuses = patient_data.get('number_of_fetuses', 1)
        if num_fetuses > 1:
            risk_factors.append({
                'factor': 'Multiple Pregnancy',
                'details': f'{num_fetuses} fetuses',
                'impact': 'Increases PPH risk and surgical complexity'
            })
        
        return risk_factors[:5]  # Return top 5 risk factors
    
    def generate_recommendations(self, predictions, patient_data):
        """Generate clinical recommendations based on predictions"""
        recommendations = []
        
        # SSI prevention recommendations
        if predictions.get('ssi_probability', 0) > 30:
            recommendations.append({
                'type': 'Preventive',
                'action': 'Administer prophylactic antibiotics',
                'priority': 'High',
                'timing': 'Pre-operative'
            })
            
            if patient_data.get('smoking_habit', 'None') != 'None':
                recommendations.append({
                    'type': 'Lifestyle',
                    'action': 'Smoking cessation counseling',
                    'priority': 'Medium',
                    'timing': 'Pre-operative counseling'
                })
        
        # PPH prevention recommendations
        if predictions.get('pph_probability', 0) > 25:
            recommendations.append({
                'type': 'Preparation',
                'action': 'Prepare blood products and oxytocics',
                'priority': 'High',
                'timing': 'Pre-operative preparation'
            })
            
            if patient_data.get('hemoglobin', 0) < 10:
                recommendations.append({
                    'type': 'Therapeutic',
                    'action': 'Consider iron supplementation',
                    'priority': 'Medium',
                    'timing': 'Pre-operative optimization'
                })
        
        # Length of stay planning
        los = predictions.get('length_of_stay', 0)
        if los > 5:
            recommendations.append({
                'type': 'Resource Planning',
                'action': f'Plan for extended stay ({los} days)',
                'priority': 'Medium',
                'timing': 'Admission planning'
            })
        
        # General recommendations
        recommendations.append({
            'type': 'Monitoring',
            'action': 'Close post-operative monitoring',
            'priority': 'Standard',
            'timing': 'Post-operative'
        })
        
        return recommendations

# Initialize the prediction API
try:
    predictor = PredictionAPI()
    logger.info("Prediction API initialized successfully")
except Exception as e:
    logger.error(f"Failed to initialize Prediction API: {e}")
    predictor = None

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy' if predictor else 'unhealthy',
        'service': 'Surgical Outcome Prediction API',
        'timestamp': datetime.now().isoformat(),
        'models_loaded': list(predictor.models.keys()) if predictor else []
    })

@app.route('/predict', methods=['POST'])
def predict():
    """Main prediction endpoint"""
    if not predictor:
        return jsonify({
            'error': 'Prediction service unavailable',
            'timestamp': datetime.now().isoformat()
        }), 503
    
    try:
        # Get request data
        data = request.json
        
        # Validate required fields
        required_fields = ['age', 'hemoglobin']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                'error': f'Missing required fields: {missing_fields}',
                'timestamp': datetime.now().isoformat()
            }), 400
        
        # Make prediction
        prediction = predictor.predict(data)
        
        logger.info(f"Prediction made for patient data: {data.get('patient_id', 'unknown')}")
        
        return jsonify({
            'success': True,
            'prediction': prediction,
            'timestamp': datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return jsonify({
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/batch-predict', methods=['POST'])
def batch_predict():
    """Batch prediction endpoint"""
    if not predictor:
        return jsonify({
            'error': 'Prediction service unavailable',
            'timestamp': datetime.now().isoformat()
        }), 503
    
    try:
        data = request.json
        
        if not isinstance(data, list):
            return jsonify({
                'error': 'Expected a list of patient records',
                'timestamp': datetime.now().isoformat()
            }), 400
        
        predictions = []
        for i, patient_data in enumerate(data):
            try:
                prediction = predictor.predict(patient_data)
                predictions.append(prediction)
            except Exception as e:
                predictions.append({
                    'error': str(e),
                    'patient_index': i,
                    'timestamp': datetime.now().isoformat()
                })
        
        logger.info(f"Batch prediction completed for {len(predictions)} patients")
        
        return jsonify({
            'success': True,
            'count': len(predictions),
            'predictions': predictions,
            'timestamp': datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error(f"Batch prediction error: {e}")
        return jsonify({
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/model-info', methods=['GET'])
def model_info():
    """Get information about loaded models"""
    if not predictor:
        return jsonify({
            'error': 'Prediction service unavailable',
            'timestamp': datetime.now().isoformat()
        }), 503
    
    info = {
        'models_loaded': list(predictor.models.keys()),
        'feature_count': len(predictor.feature_columns),
        'categorical_features': list(predictor.label_encoders.keys()),
        'timestamp': datetime.now().isoformat()
    }
    
    return jsonify(info)

if __name__ == '__main__':
    # Ensure models directory exists
    os.makedirs('models', exist_ok=True)
    
    # Run the Flask app
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)