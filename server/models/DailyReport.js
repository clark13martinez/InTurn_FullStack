const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const Submission = require('./Submission');

const DailyReport = sequelize.define('DailyReport', {
  report_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  document_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    references: {
      model: Submission,
      key: 'document_id'
    }
  },
  report_title: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  accomplishments: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  tasks_completed: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  challenges: {
    type: DataTypes.TEXT,
    allowNull: false
  }
}, {
  tableName: 'daily_reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Submission.hasOne(DailyReport, { foreignKey: 'document_id' });
DailyReport.belongsTo(Submission, { foreignKey: 'document_id' });

module.exports = DailyReport;