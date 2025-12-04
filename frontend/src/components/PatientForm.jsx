import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Save, AlertCircle, CheckCircle } from 'lucide-react';
import { patientAPI } from '../services/api';

const PatientForm = ({ onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    patient: {
      age: '',
      marital_status: 'Married',
      educational_status: 'Secondary',
      tribe: '',
      occupation: '',
      number_of_fetuses: 1,
    },
    investigation: {
      hemoglobin: '',
      wbc_count: '',
      platelet_count: '',
      creatinine_level: '',
      hiv_status: 'Unknown',
      hepatitis_b_status: 'Unknown',
    },
    lifestyle: {
      smoking_habit: 'None',
      alcohol_intake: 'None',
      exercise_level: 'Sedentary',
      diet_type: 'Balanced',
      labor_type: 'Sedentary',
    },
  });

  const [comorbidities, setComorbidities] = useState({
    has_diabetes: false,
    has_hypertension: false,
    has_asthma: false,
    has_sickle_cell: false,
  });

  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

  const handleChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleComorbidityChange = (field, checked) => {
    setComorbidities(prev => ({
      ...prev,
      [field]: checked,
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.patient.age || formData.patient.age < 15 || formData.patient.age > 50) {
      newErrors.age = 'Age must be between 15 and 50';
    }
    
    if (!formData.patient.occupation) {
      newErrors.occupation = 'Occupation is required';
    }
    
    if (!formData.investigation.hemoglobin || formData.investigation.hemoglobin < 3 || formData.investigation.hemoglobin > 20) {
      newErrors.hemoglobin = 'Hemoglobin must be between 3 and 20 g/dL';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      // Combine all data
      const completeData = {
        ...formData,
        investigation: {
          ...formData.investigation,
          ...comorbidities,
        },
      };

      // Call the backend API
      const response = await patientAPI.createPatient(completeData);
      
      setSuccess(true);
      if (onSubmit) {
        onSubmit(response.data);
      }

      // Reset form after 2 seconds
      setTimeout(() => {
        setSuccess(false);
        setFormData({
          patient: {
            age: '',
            marital_status: 'Married',
            educational_status: 'Secondary',
            tribe: '',
            occupation: '',
            number_of_fetuses: 1,
          },
          investigation: {
            hemoglobin: '',
            wbc_count: '',
            platelet_count: '',
            creatinine_level: '',
            hiv_status: 'Unknown',
            hepatitis_b_status: 'Unknown',
          },
          lifestyle: {
            smoking_habit: 'None',
            alcohol_intake: 'None',
            exercise_level: 'Sedentary',
            diet_type: 'Balanced',
            labor_type: 'Sedentary',
          },
        });
        setComorbidities({
          has_diabetes: false,
          has_hypertension: false,
          has_asthma: false,
          has_sickle_cell: false,
        });
      }, 2000);

    } catch (error) {
      console.error('Error submitting form:', error);
      setErrors({ submit: 'Failed to submit form. Please try again.' });
    }
  };

  const inputClasses = (error) => 
    `w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
      error 
        ? 'border-red-300 bg-red-50' 
        : 'border-gray-300 hover:border-gray-400 focus:border-transparent'
    }`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden"
    >
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-4">
        <h2 className="text-xl font-bold text-white">Patient Assessment Form</h2>
        <p className="text-primary-100 text-sm">Complete all sections for accurate prediction</p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">Patient record created successfully!</p>
              <p className="text-sm text-green-600">Prediction generated and saved to database.</p>
            </div>
          </div>
        )}

        {errors.submit && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <p className="text-red-800">{errors.submit}</p>
          </div>
        )}

        {/* Bio Data Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <span className="text-primary-700 font-semibold">1</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Bio Data & Demographics</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Age *
              </label>
              <input
                type="number"
                min="15"
                max="50"
                value={formData.patient.age}
                onChange={(e) => handleChange('patient', 'age', e.target.value)}
                className={inputClasses(errors.age)}
                required
              />
              {errors.age && (
                <p className="mt-1 text-sm text-red-600">{errors.age}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Marital Status
              </label>
              <select
                value={formData.patient.marital_status}
                onChange={(e) => handleChange('patient', 'marital_status', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Educational Status
              </label>
              <select
                value={formData.patient.educational_status}
                onChange={(e) => handleChange('patient', 'educational_status', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="None">None</option>
                <option value="Primary">Primary</option>
                <option value="Secondary">Secondary</option>
                <option value="Tertiary">Tertiary</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Occupation *
              </label>
              <input
                type="text"
                value={formData.patient.occupation}
                onChange={(e) => handleChange('patient', 'occupation', e.target.value)}
                className={inputClasses(errors.occupation)}
                required
              />
              {errors.occupation && (
                <p className="mt-1 text-sm text-red-600">{errors.occupation}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tribe
              </label>
              <input
                type="text"
                value={formData.patient.tribe}
                onChange={(e) => handleChange('patient', 'tribe', e.target.value)}
                className={inputClasses(false)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Fetuses
              </label>
              <select
                value={formData.patient.number_of_fetuses}
                onChange={(e) => handleChange('patient', 'number_of_fetuses', parseInt(e.target.value))}
                className={inputClasses(false)}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
            </div>
          </div>
        </section>

        {/* Comorbidities Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-8 w-8 bg-yellow-100 rounded-lg flex items-center justify-center">
              <span className="text-yellow-700 font-semibold">2</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Comorbidities</h3>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { id: 'has_diabetes', label: 'Diabetes' },
              { id: 'has_hypertension', label: 'Hypertension' },
              { id: 'has_asthma', label: 'Asthma' },
              { id: 'has_sickle_cell', label: 'Sickle Cell' },
            ].map((condition) => (
              <label key={condition.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={comorbidities[condition.id]}
                  onChange={(e) => handleComorbidityChange(condition.id, e.target.checked)}
                  className="h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-gray-700">{condition.label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Preoperative Investigations */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-blue-700 font-semibold">3</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Preoperative Investigations</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hemoglobin (g/dL) *
              </label>
              <input
                type="number"
                step="0.1"
                min="3"
                max="20"
                value={formData.investigation.hemoglobin}
                onChange={(e) => handleChange('investigation', 'hemoglobin', parseFloat(e.target.value))}
                className={inputClasses(errors.hemoglobin)}
                required
              />
              {errors.hemoglobin && (
                <p className="mt-1 text-sm text-red-600">{errors.hemoglobin}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">Normal range: 11.5-15.5 g/dL</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WBC Count (x10⁹/L)
              </label>
              <input
                type="number"
                step="0.1"
                min="3"
                max="20"
                value={formData.investigation.wbc_count}
                onChange={(e) => handleChange('investigation', 'wbc_count', parseFloat(e.target.value))}
                className={inputClasses(false)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Platelet Count (x10⁹/L)
              </label>
              <input
                type="number"
                min="100"
                max="500"
                value={formData.investigation.platelet_count}
                onChange={(e) => handleChange('investigation', 'platelet_count', parseInt(e.target.value))}
                className={inputClasses(false)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Creatinine Level (mg/dL)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.4"
                max="2.0"
                value={formData.investigation.creatinine_level}
                onChange={(e) => handleChange('investigation', 'creatinine_level', parseFloat(e.target.value))}
                className={inputClasses(false)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                HIV Status
              </label>
              <select
                value={formData.investigation.hiv_status}
                onChange={(e) => handleChange('investigation', 'hiv_status', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Unknown">Unknown</option>
                <option value="Positive">Positive</option>
                <option value="Negative">Negative</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hepatitis B Status
              </label>
              <select
                value={formData.investigation.hepatitis_b_status}
                onChange={(e) => handleChange('investigation', 'hepatitis_b_status', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Unknown">Unknown</option>
                <option value="Positive">Positive</option>
                <option value="Negative">Negative</option>
              </select>
            </div>
          </div>
        </section>

        {/* Lifestyle Factors */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-8 w-8 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-green-700 font-semibold">4</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Lifestyle Factors</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Smoking Habit
              </label>
              <select
                value={formData.lifestyle.smoking_habit}
                onChange={(e) => handleChange('lifestyle', 'smoking_habit', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="None">None</option>
                <option value="Occasional">Occasional</option>
                <option value="Regular">Regular</option>
                <option value="Heavy">Heavy</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alcohol Intake
              </label>
              <select
                value={formData.lifestyle.alcohol_intake}
                onChange={(e) => handleChange('lifestyle', 'alcohol_intake', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="None">None</option>
                <option value="Occasional">Occasional</option>
                <option value="Regular">Regular</option>
                <option value="Heavy">Heavy</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exercise Level
              </label>
              <select
                value={formData.lifestyle.exercise_level}
                onChange={(e) => handleChange('lifestyle', 'exercise_level', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Sedentary">Sedentary</option>
                <option value="Light">Light</option>
                <option value="Moderate">Moderate</option>
                <option value="Active">Active</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Diet Type
              </label>
              <select
                value={formData.lifestyle.diet_type}
                onChange={(e) => handleChange('lifestyle', 'diet_type', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Balanced">Balanced</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="High-Protein">High-Protein</option>
                <option value="Unbalanced">Unbalanced</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Labor Type
              </label>
              <select
                value={formData.lifestyle.labor_type}
                onChange={(e) => handleChange('lifestyle', 'labor_type', e.target.value)}
                className={inputClasses(false)}
              >
                <option value="Sedentary">Sedentary</option>
                <option value="Light">Light</option>
                <option value="Moderate">Moderate</option>
                <option value="Heavy">Heavy</option>
              </select>
            </div>
          </div>
        </section>

        {/* Submit Button */}
        <div className="pt-6 border-t border-gray-200">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="spinner"></div>
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                <span>Submit & Generate Prediction</span>
              </>
            )}
          </button>
          <p className="mt-3 text-sm text-gray-600 text-center">
            By submitting, you agree to generate AI-powered surgical outcome predictions
          </p>
        </div>
      </form>
    </motion.div>
  );
};

export default PatientForm;