const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const Intern = require('./InternProfile');

const Attendance = sequelize.define('Attendance', {
  attendance_id: {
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
  work_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'work_date'
  },
  time_in: {
    type: DataTypes.TIME,
    field: 'time_in'
  },
  time_out: {
    type: DataTypes.TIME,
    field: 'time_out'
  },
  status: {
    type: DataTypes.ENUM('Present', 'Late', 'Absent', 'Undertime'),
    allowNull: false,
    field: 'status'
  },
  total_hours: {
    type: DataTypes.DECIMAL(4, 2),
    field: 'total_hours'
  }
}, {
  tableName: 'attendance',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Intern.hasMany(Attendance, { foreignKey: 'intern_id' });
Attendance.belongsTo(Intern, { foreignKey: 'intern_id' });

module.exports = Attendance;