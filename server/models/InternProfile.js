const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const User = require('./User');

const Intern = sequelize.define('Intern', {
  intern_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    references: {
      model: User,
      key: 'user_id'
    }
  },
  admin_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: true
  },
  university: DataTypes.STRING(50),
  department: DataTypes.STRING(50),
  supervisor: DataTypes.STRING(50),
  start_date: DataTypes.DATEONLY,
  phone_number: DataTypes.STRING(20),
  emergency_contact: DataTypes.STRING(20),
  emergency_contact_name: DataTypes.STRING(50),
  address: DataTypes.STRING(100),
  required_hours: {
    type: DataTypes.INTEGER,
    defaultValue: 480 // Default to 480 hours if not specified
  },
  status: {
    type: DataTypes.ENUM('Pending', 'Active', 'Inactive', 'Complete', 'Cancelled'),
    defaultValue: 'Pending'
  }
}, {
  tableName: 'interns',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

User.hasOne(Intern, { foreignKey: 'user_id' });
Intern.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Intern;