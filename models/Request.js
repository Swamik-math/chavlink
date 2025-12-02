const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Request = sequelize.define('Request', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  requesterId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  category: {
    type: DataTypes.ENUM(
      'errands',
      'home_help',
      'tutoring',
      'companionship',
      'transport',
      'emergency',
      'other'
    ),
    allowNull: false
  },
  urgency: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium'
  },
  status: {
    type: DataTypes.ENUM('open', 'matched', 'in_progress', 'completed', 'cancelled'),
    defaultValue: 'open'
  },
  // Location
  address: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: false
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: false
  },
  // Timing
  preferredDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  preferredTimeStart: {
    type: DataTypes.TIME,
    allowNull: true
  },
  preferredTimeEnd: {
    type: DataTypes.TIME,
    allowNull: true
  },
  // Requirements
  requiredSkills: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '[]',
    get() {
      const value = this.getDataValue('requiredSkills');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('requiredSkills', JSON.stringify(value || []));
    }
  },
  specialInstructions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Matching
  matchedVolunteerId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  matchedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  completedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'requests',
  timestamps: true
});

module.exports = Request;

