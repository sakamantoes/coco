const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PreopInvestigation = sequelize.define('PreopInvestigation', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  patient_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  hemoglobin: {
    type: DataTypes.DECIMAL(5, 2),
    validate: {
      min: 3.0,
      max: 20.0
    }
  },
  wbc_count: {
    type: DataTypes.DECIMAL(5, 2),
    comment: 'White Blood Cell count x10^9/L'
  },
  platelet_count: {
    type: DataTypes.INTEGER,
    comment: 'Platelet count x10^9/L'
  },
  creatinine_level: {
    type: DataTypes.DECIMAL(5, 2),
    comment: 'Creatinine level in mg/dL'
  },
  hiv_status: {
    type: DataTypes.ENUM('Positive', 'Negative', 'Unknown'),
    defaultValue: 'Unknown'
  },
  hepatitis_b_status: {
    type: DataTypes.ENUM('Positive', 'Negative', 'Unknown'),
    defaultValue: 'Unknown'
  }
}, {
  tableName: 'preop_investigations',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = PreopInvestigation;