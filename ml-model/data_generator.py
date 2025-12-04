import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

class WHODataGenerator:
    def __init__(self, n_samples=1000):
        self.n_samples = n_samples
        self.data = None
        
    def generate_patient_data(self):
        """Generate synthetic patient data based on WHO standards"""
        
        data = {
            'patient_id': range(1, self.n_samples + 1),
            'age': np.random.randint(18, 45, self.n_samples),
            'marital_status': np.random.choice(['Single', 'Married', 'Divorced', 'Widowed'], 
                                              self.n_samples, p=[0.2, 0.7, 0.05, 0.05]),
            'educational_status': np.random.choice(['None', 'Primary', 'Secondary', 'Tertiary'],
                                                  self.n_samples, p=[0.1, 0.3, 0.4, 0.2]),
            'tribe': np.random.choice(['Tribe_A', 'Tribe_B', 'Tribe_C', 'Tribe_D'], 
                                     self.n_samples),
            'occupation': np.random.choice(['Farmer', 'Trader', 'Teacher', 'Healthcare', 'Unemployed'],
                                          self.n_samples, p=[0.3, 0.3, 0.15, 0.1, 0.15]),
            'number_of_fetuses': np.random.choice([1, 2, 3, 4], self.n_samples, p=[0.85, 0.12, 0.02, 0.01]),
            
            # Comorbidities
            'has_diabetes': np.random.binomial(1, 0.08, self.n_samples),
            'has_hypertension': np.random.binomial(1, 0.12, self.n_samples),
            'has_asthma': np.random.binomial(1, 0.05, self.n_samples),
            'has_sickle_cell': np.random.binomial(1, 0.03, self.n_samples),
            
            # Investigations
            'hemoglobin': np.random.normal(11.5, 1.5, self.n_samples).clip(5, 16),
            'wbc_count': np.random.normal(8.5, 2.5, self.n_samples).clip(3, 20),
            'platelet_count': np.random.normal(250, 50, self.n_samples).clip(100, 500),
            'creatinine_level': np.random.normal(0.8, 0.2, self.n_samples).clip(0.4, 2.0),
            'hiv_status': np.random.choice(['Positive', 'Negative', 'Unknown'], 
                                          self.n_samples, p=[0.03, 0.95, 0.02]),
            'hepatitis_b_status': np.random.choice(['Positive', 'Negative', 'Unknown'],
                                                   self.n_samples, p=[0.05, 0.93, 0.02]),
            
            # Lifestyle factors
            'smoking_habit': np.random.choice(['None', 'Occasional', 'Regular', 'Heavy'],
                                             self.n_samples, p=[0.85, 0.08, 0.05, 0.02]),
            'alcohol_intake': np.random.choice(['None', 'Occasional', 'Regular', 'Heavy'],
                                              self.n_samples, p=[0.9, 0.07, 0.02, 0.01]),
            'exercise_level': np.random.choice(['Sedentary', 'Light', 'Moderate', 'Active'],
                                              self.n_samples, p=[0.4, 0.3, 0.2, 0.1]),
            'diet_type': np.random.choice(['Balanced', 'Vegetarian', 'High-Protein', 'Unbalanced'],
                                         self.n_samples, p=[0.6, 0.1, 0.15, 0.15]),
            'labor_type': np.random.choice(['Sedentary', 'Light', 'Moderate', 'Heavy'],
                                          self.n_samples, p=[0.2, 0.3, 0.4, 0.1]),
            
            # Surgical details (will be used for outcome generation)
            'surgery_duration': np.random.normal(45, 15, self.n_samples).clip(20, 120),
            'emergency_surgery': np.random.binomial(1, 0.2, self.n_samples),
            'previous_cs': np.random.binomial(1, 0.3, self.n_samples)
        }
        
        self.data = pd.DataFrame(data)
        return self.data
    
    def generate_outcomes(self):
        """Generate surgical outcomes based on risk factors"""
        
        if self.data is None:
            self.generate_patient_data()
        
        # Calculate SSI risk score
        ssi_risk = np.zeros(self.n_samples)
        
        # Risk factors for SSI
        ssi_risk += self.data['age'].apply(lambda x: 0.1 if x > 35 else 0)
        ssi_risk += self.data['hemoglobin'].apply(lambda x: 0.2 if x < 10 else 0)
        ssi_risk += self.data['has_diabetes'] * 0.25
        ssi_risk += self.data['smoking_habit'].apply(lambda x: 0.15 if x in ['Regular', 'Heavy'] else 0)
        ssi_risk += self.data['hiv_status'].apply(lambda x: 0.3 if x == 'Positive' else 0)
        ssi_risk += self.data['emergency_surgery'] * 0.15
        ssi_risk += np.random.normal(0, 0.05, self.n_samples)  # Random noise
        
        # Cap risk
        ssi_risk = np.clip(ssi_risk, 0, 0.95)
        
        # Generate SSI outcomes (binary)
        ssi_outcome = (ssi_risk > np.random.uniform(0, 1, self.n_samples)).astype(int)
        
        # Calculate PPH risk score
        pph_risk = np.zeros(self.n_samples)
        
        # Risk factors for PPH
        pph_risk += self.data['age'].apply(lambda x: 0.15 if x > 40 else 0)
        pph_risk += self.data['hemoglobin'].apply(lambda x: 0.25 if x < 10 else 0)
        pph_risk += self.data['has_hypertension'] * 0.2
        pph_risk += self.data['number_of_fetuses'].apply(lambda x: 0.1 * (x - 1) if x > 1 else 0)
        pph_risk += self.data['previous_cs'] * 0.15
        pph_risk += np.random.normal(0, 0.05, self.n_samples)
        
        # Cap risk
        pph_risk = np.clip(pph_risk, 0, 0.95)
        
        # Generate PPH outcomes
        pph_outcome = (pph_risk > np.random.uniform(0, 1, self.n_samples)).astype(int)
        
        # Calculate Length of Stay
        base_los = np.random.normal(3, 1, self.n_samples).clip(1, 14)
        
        # Factors increasing LOS
        los_increase = np.zeros(self.n_samples)
        los_increase += ssi_outcome * 4
        los_increase += pph_outcome * 3
        los_increase += self.data['age'].apply(lambda x: 1 if x > 35 else 0)
        los_increase += self.data['has_diabetes'] * 2
        los_increase += self.data['hiv_status'].apply(lambda x: 3 if x == 'Positive' else 0)
        
        length_of_stay = np.round(base_los + los_increase).clip(1, 21)
        
        # Add outcomes to dataframe
        self.data['ssi_risk_score'] = ssi_risk
        self.data['actual_ssi'] = ssi_outcome
        self.data['pph_risk_score'] = pph_risk
        self.data['actual_pph'] = pph_outcome
        self.data['length_of_stay'] = length_of_stay
        
        return self.data
    
    def save_to_csv(self, filename='who_surgical_data.csv'):
        """Save generated data to CSV file"""
        if self.data is None:
            self.generate_outcomes()
        
        self.data.to_csv(filename, index=False)
        print(f"Data saved to {filename}")
        return self.data
    
    def get_training_features(self):
        """Prepare features for ML training"""
        if self.data is None:
            self.generate_outcomes()
        
        # Select features for training
        feature_cols = [
            'age', 'educational_status', 'occupation', 'number_of_fetuses',
            'has_diabetes', 'has_hypertension', 'has_asthma', 'has_sickle_cell',
            'hemoglobin', 'wbc_count', 'platelet_count', 'creatinine_level',
            'hiv_status', 'hepatitis_b_status',
            'smoking_habit', 'alcohol_intake', 'exercise_level', 
            'diet_type', 'labor_type',
            'surgery_duration', 'emergency_surgery', 'previous_cs'
        ]
        
        X = self.data[feature_cols].copy()
        
        # Encode categorical variables
        categorical_cols = ['educational_status', 'occupation', 'hiv_status', 
                           'hepatitis_b_status', 'smoking_habit', 'alcohol_intake',
                           'exercise_level', 'diet_type', 'labor_type']
        
        for col in categorical_cols:
            X[col] = pd.Categorical(X[col]).codes
        
        # Target variables
        y_ssi = self.data['actual_ssi']
        y_pph = self.data['actual_pph']
        y_los = self.data['length_of_stay']
        
        return X, y_ssi, y_pph, y_los

if __name__ == "__main__":
    generator = WHODataGenerator(n_samples=2000)
    data = generator.save_to_csv()
    print("Data generation complete!")
    print(f"Generated {len(data)} records")
    print("\nSample data:")
    print(data[['age', 'hemoglobin', 'actual_ssi', 'actual_pph', 'length_of_stay']].head())