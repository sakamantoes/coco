const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SurgicalOutcome = sequelize.define('SurgicalOutcome', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  patient_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  length_of_stay: {
    type: DataTypes.INTEGER,
    comment: 'Length of hospital stay in days'
  },
  ssi_status: {
    type: DataTypes.ENUM('Yes', 'No'),
    defaultValue: 'No'
  },
  pph_risk_score: {
    type: DataTypes.INTEGER,
    validate: {
      min: 0,
      max: 100
    }
  },
  actual_ssi: {
    type: DataTypes.ENUM('Yes', 'No'),
    allowNull: true
  },
  actual_pph: {
    type: DataTypes.ENUM('Yes', 'No'),
    allowNull: true
  }
}, {
  tableName: 'surgical_outcomes',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = SurgicalOutcome;