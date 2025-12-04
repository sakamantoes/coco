const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CSPatientRecord = sequelize.define('CSPatientRecord', {
  patient_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  age: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 15,
      max: 50
    }
  },
  marital_status: {
    type: DataTypes.ENUM('Single', 'Married', 'Divorced', 'Widowed'),
    allowNull: false
  },
  educational_status: {
    type: DataTypes.ENUM('None', 'Primary', 'Secondary', 'Tertiary'),
    allowNull: false
  },
  tribe: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  occupation: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  number_of_fetuses: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    validate: {
      min: 1,
      max: 4
    }
  },
  is_deleted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  delete_reason: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
},{
  tableName: 'cs_patient_records',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = CSPatientRecord;