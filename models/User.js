const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../database/connection');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.STRING,
    defaultValue: () => require('crypto').randomUUID(),
    primaryKey: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM('requester', 'volunteer', 'admin'),
    allowNull: false,
    defaultValue: 'requester'
  },
  // Location data
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: true
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: true
  },
  // Requester-specific fields
  needs: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Description of needs for requesters'
  },
  specialInstructions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Volunteer-specific fields
  skills: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '[]',
    get() {
      const value = this.getDataValue('skills');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('skills', JSON.stringify(value || []));
    },
    comment: 'Array of skills: grocery, tutoring, transport, companionship, repairs, etc.'
  },
  availability: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '{}',
    get() {
      const value = this.getDataValue('availability');
      return value ? JSON.parse(value) : {};
    },
    set(value) {
      this.setDataValue('availability', JSON.stringify(value || {}));
    },
    comment: 'Availability schedule: {monday: {start: "09:00", end: "17:00"}, ...}'
  },
  preferredTasks: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '[]',
    get() {
      const value = this.getDataValue('preferredTasks');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('preferredTasks', JSON.stringify(value || []));
    }
  },
  maxDistance: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 10,
    comment: 'Maximum distance in km volunteer is willing to travel'
  },
  // Verification
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  verificationDocuments: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '{}',
    get() {
      const value = this.getDataValue('verificationDocuments');
      return value ? JSON.parse(value) : {};
    },
    set(value) {
      this.setDataValue('verificationDocuments', JSON.stringify(value || {}));
    }
  },
  // Reputation
  reputationScore: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 0.00,
    comment: 'Average rating (0-5)'
  },
  totalRatings: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  // Profile
  bio: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  profilePicture: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    }
  }
});

User.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

User.prototype.toJSON = function() {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

module.exports = User;

