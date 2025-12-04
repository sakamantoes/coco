const CSPatientRecord = require('./patient');
const PreopInvestigation = require('./investigation');
const LifestyleFactor = require('./lifestyle');
const SurgicalOutcome = require('./outcome');
const { sequelize } = require('../config/database');

// Define relationships
CSPatientRecord.hasOne(PreopInvestigation, { foreignKey: 'patient_id' });
PreopInvestigation.belongsTo(CSPatientRecord, { foreignKey: 'patient_id' });

CSPatientRecord.hasOne(LifestyleFactor, { foreignKey: 'patient_id' });
LifestyleFactor.belongsTo(CSPatientRecord, { foreignKey: 'patient_id' });

CSPatientRecord.hasOne(SurgicalOutcome, { foreignKey: 'patient_id' });
SurgicalOutcome.belongsTo(CSPatientRecord, { foreignKey: 'patient_id' });

module.exports = {
  CSPatientRecord,
  PreopInvestigation,
  LifestyleFactor,
  SurgicalOutcome,
  sequelize
};