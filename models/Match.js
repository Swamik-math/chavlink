const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Match = sequelize.define('Match', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  requestId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'requests',
      key: 'id'
    }
  },
  volunteerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  status: {
    type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  acceptedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  completedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  distance: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Distance in km between volunteer and request location'
  }
}, {
  tableName: 'matches',
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['requestId', 'volunteerId']
    }
  ]
});

module.exports = Match;

