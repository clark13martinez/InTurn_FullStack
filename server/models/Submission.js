const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const Intern = require('./InternProfile');

const Submission = sequelize.define('Submission', {
  document_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  intern_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    references: {
      model: Intern,
      key: 'intern_id'
    }
  },
  type: {
    type: DataTypes.ENUM('Daily Report', 'Document', 'Other'),
    allowNull: false
  },
  file_name: DataTypes.STRING(255),
  file_path: DataTypes.STRING(500),
  date_submitted: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  description: DataTypes.STRING(500),
  status: {
    type: DataTypes.ENUM('Pending', 'Verified', 'Rejected'),
    defaultValue: 'Pending'
  },
  admin_remarks: DataTypes.TEXT
}, {
  tableName: 'submissions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Intern.hasMany(Submission, { foreignKey: 'intern_id' });
Submission.belongsTo(Intern, { foreignKey: 'intern_id' });

module.exports = Submission;