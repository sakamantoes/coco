const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LifestyleFactor = sequelize.define('LifestyleFactor', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  patient_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  smoking_habit: {
    type: DataTypes.ENUM('None', 'Occasional', 'Regular', 'Heavy'),
    defaultValue: 'None'
  },
  alcohol_intake: {
    type: DataTypes.ENUM('None', 'Occasional', 'Regular', 'Heavy'),
    defaultValue: 'None'
  },
  exercise_level: {
    type: DataTypes.ENUM('Sedentary', 'Light', 'Moderate', 'Active'),
    defaultValue: 'Sedentary'
  },
  diet_type: {
    type: DataTypes.ENUM('Balanced', 'Vegetarian', 'High-Protein', 'Unbalanced'),
    defaultValue: 'Balanced'
  },
  labor_type: {
    type: DataTypes.ENUM('Sedentary', 'Light', 'Moderate', 'Heavy'),
    defaultValue: 'Sedentary'
  }
}, {
  tableName: 'lifestyle_factors',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = LifestyleFactor;